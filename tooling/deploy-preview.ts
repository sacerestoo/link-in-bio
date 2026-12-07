import { createHmac } from "node:crypto";
import { appendFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as v from "valibot";
import { migratePreview, previewConnection } from "./migrate-database";
import { deployPreviewWorker } from "./preview-worker-build";

const serverWorker = "foundly-server-staging";
const webWorker = "foundly-staging";
const existingNeonProject = "curly-mountain-64463700";

function required(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === "")
    throw new Error(`Missing preview setting: ${name}`);
  return value;
}

const pr = required("RELEASE_PR_NUMBER");
if (!/^[1-9][0-9]*$/u.test(pr)) throw new Error("Expected a numeric PR number");
const name = `pr-${pr}`;
const resourceName = `foundly-preview-${pr}`;
const account = required("CLOUDFLARE_ACCOUNT_ID");
const cfToken = required("CLOUDFLARE_API_TOKEN");

async function jsonApi(
  url: string,
  token: string,
  method = "GET",
  body?: object,
): Promise<unknown> {
  const response = await globalThis.fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok)
    throw new Error(`Provider API rejected ${method} (${response.status})`);
  return response.status === 204 ? undefined : response.json();
}

const hyperdriveRecord = v.object({
  id: v.string(),
  name: v.string(),
  origin: v.optional(
    v.object({ host: v.optional(v.string()), user: v.optional(v.string()) }),
  ),
});
type Hyperdrive = v.InferOutput<typeof hyperdriveRecord>;
const neonBranch = v.object({
  id: v.string(),
  name: v.string(),
  parent_id: v.optional(v.string()),
  default: v.boolean(),
});
const hyperdriveUrl = `https://api.cloudflare.com/client/v4/accounts/${account}/hyperdrive/configs`;

async function hyperdrive(method: string, suffix = "", body?: object) {
  const result = v.parse(
    v.object({ success: v.boolean(), result: v.optional(v.unknown()) }),
    await jsonApi(hyperdriveUrl + suffix, cfToken, method, body),
  );
  if (!result.success)
    throw new Error("Cloudflare rejected Hyperdrive operation");
  return result.result;
}

async function existingHyperdrive(): Promise<Hyperdrive | undefined> {
  const result = v.parse(v.array(hyperdriveRecord), await hyperdrive("GET"));
  const matches = result.filter((entry) => entry.name === resourceName);
  if (matches.length > 1)
    throw new Error("Multiple Hyperdrive configs match this PR");
  return matches[0];
}

async function createHyperdrive(connection: URL): Promise<string> {
  const existing = await existingHyperdrive();
  if (existing) {
    if (
      existing.origin?.host !== connection.hostname ||
      existing.origin.user !== decodeURIComponent(connection.username)
    ) {
      throw new Error(
        "The existing Hyperdrive does not point at this PR's Neon branch",
      );
    }
    return existing.id;
  }
  const result = v.parse(
    hyperdriveRecord,
    await hyperdrive("POST", "", {
      name: resourceName,
      origin: {
        database: "neondb",
        host: connection.hostname,
        port: Number(connection.port || "5432"),
        scheme: "postgresql",
        user: decodeURIComponent(connection.username),
        password: decodeURIComponent(connection.password),
      },
      caching: { disabled: true },
    }),
  );
  if (!result.id) throw new Error("Hyperdrive was not created");
  return result.id;
}

async function previewDatabase() {
  const project = required("NEON_PREVIEW_PROJECT_ID");
  const parent = required("NEON_PREVIEW_PARENT_ID");
  const branch = required("NEON_PREVIEW_BRANCH_ID");
  const neonToken = required("NEON_PREVIEW_API_KEY");
  if (
    project === existingNeonProject ||
    branch === parent ||
    !/^br-[a-z0-9-]+$/u.test(branch) ||
    !/^br-[a-z0-9-]+$/u.test(parent)
  ) {
    throw new Error(
      "Preview requires a dedicated non-production Neon project and child branch",
    );
  }

  const context = `https://console.neon.tech/api/v2/projects/${encodeURIComponent(project)}/branches/${branch}`;
  const { branch: record } = v.parse(
    v.object({ branch: neonBranch }),
    await jsonApi(context, neonToken),
  );
  if (record.name !== name || record.parent_id !== parent || record.default) {
    throw new Error("Neon branch is not the expected isolated PR child");
  }
  const { endpoints } = v.parse(
    v.object({
      endpoints: v.array(v.object({ host: v.string(), type: v.string() })),
    }),
    await jsonApi(`${context}/endpoints`, neonToken),
  );
  const host = endpoints.find(
    (endpoint) => endpoint.type === "read_write",
  )?.host;
  const connection = previewConnection(
    required("NEON_PREVIEW_DATABASE_URL"),
    host,
  );
  if (host === undefined) throw new Error("Missing Preview database endpoint");
  return { host, connection };
}

async function provision() {
  const { host, connection } = await previewDatabase();
  const credentials = {
    CLOUDFLARE_ACCOUNT_ID: account,
    CLOUDFLARE_API_TOKEN: cfToken,
  };
  const accessDomain = required("PREVIEW_ACCESS_DOMAIN");
  const audience = required("PREVIEW_ACCESS_AUD");
  const seed = required("PREVIEW_SEED_KEY");
  if (
    seed.length < 32 ||
    !/^[a-z0-9-]+\.cloudflareaccess\.com$/u.test(accessDomain)
  ) {
    throw new Error("Invalid Preview requirements");
  }
  const credential = (kind: string) =>
    createHmac("sha256", seed).update(`${kind}:${name}`).digest("hex");
  const proxy = credential("proxy");
  const origin = `https://${name}.preview.foundly.cc`;

  await migratePreview(connection, host);
  const id = await createHyperdrive(new URL(connection));
  const temp = mkdtempSync(join(tmpdir(), "foundly-preview-"));
  try {
    const apiUrls = deployPreviewWorker(
      "server",
      serverWorker,
      {
        hyperdrive: [{ binding: "HYPERDRIVE", id }],
        vars: { BETTER_AUTH_URL: origin, SENTRY_ENVIRONMENT: "preview" },
      },
      {
        BETTER_AUTH_SECRET: credential("auth"),
        PREVIEW_PROXY_TOKEN: proxy,
        PREVIEW_TEST_PASSWORD: credential("test"),
      },
      temp,
      name,
      credentials,
    );
    const api = apiUrls.find((raw) => {
      const url = new URL(raw);
      return (
        url.protocol === "https:" &&
        url.hostname.startsWith(`${name}-${serverWorker}.`) &&
        url.hostname.endsWith(".workers.dev")
      );
    });
    if (api === undefined)
      throw new Error("The PR API Preview has no matching workers.dev URL");
    const webUrls = deployPreviewWorker(
      "web",
      webWorker,
      {
        images: { binding: "IMAGES" },
        version_metadata: { binding: "CF_VERSION_METADATA" },
        vars: {
          PREVIEW_API_URL: api,
          PREVIEW_WEB_ORIGIN: origin,
          PREVIEW_ACCESS_DOMAIN: accessDomain,
          PREVIEW_ACCESS_AUD: audience,
          SENTRY_ENVIRONMENT: "preview",
        },
      },
      { PREVIEW_PROXY_TOKEN: proxy },
      temp,
      name,
      credentials,
    );
    if (!webUrls.some((url) => new URL(url).origin === origin)) {
      throw new Error(
        "The required preview.foundly.cc custom domain is not configured",
      );
    }
    process.stdout.write(
      `Published ${origin} with its isolated API and Neon branch.\n`,
    );
    if (process.env.GITHUB_OUTPUT !== undefined)
      appendFileSync(process.env.GITHUB_OUTPUT, `url=${origin}\n`);
  } finally {
    rmSync(temp, { force: true, recursive: true });
  }
}

async function cleanup() {
  for (const worker of [webWorker, serverWorker]) {
    const base = `https://api.cloudflare.com/client/v4/accounts/${account}/workers/workers/${worker}/previews`;
    const response = await globalThis.fetch(`${base}/${name}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${cfToken}` },
    });
    if (!response.ok && response.status !== 404) {
      throw new Error(
        `Preview cleanup failed on ${worker} (${response.status})`,
      );
    }
  }
  const existing = await existingHyperdrive();
  if (existing) await hyperdrive("DELETE", `/${existing.id}`);

  const project = required("NEON_PREVIEW_PROJECT_ID");
  const parent = required("NEON_PREVIEW_PARENT_ID");
  if (project === existingNeonProject)
    throw new Error("Cannot clean up production Neon");
  const neonToken = required("NEON_PREVIEW_API_KEY");
  const base = `https://console.neon.tech/api/v2/projects/${encodeURIComponent(project)}/branches`;
  const { branches } = v.parse(
    v.object({ branches: v.array(neonBranch) }),
    await jsonApi(`${base}?search=${name}`, neonToken),
  );
  for (const branch of branches.filter((item) => item.name === name)) {
    if (
      branch.default ||
      branch.parent_id !== parent ||
      !/^br-[a-z0-9-]+$/u.test(branch.id)
    ) {
      throw new Error("Refusing to delete a Neon branch outside this PR");
    }
    await jsonApi(`${base}/${branch.id}`, neonToken, "DELETE");
  }
}

if (process.argv[2] === "delete") await cleanup();
else await provision();
