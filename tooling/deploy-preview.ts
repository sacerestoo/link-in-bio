import { createHmac } from "node:crypto";
import { appendFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as v from "valibot";
import { migratePreview, previewConnection } from "./migrate-database";
import { bootstrapPreviewPilot, previewAppConfig } from "./preview-app-config";
import { previewHyperdrive } from "./preview-hyperdrive";
import { waitForApiPreview } from "./preview-smoke";
import { deployPreviewWorker } from "./preview-worker-build";

const serverWorker = "foundly-server-staging";
const webWorker = "foundly-staging";
const neonProject = "curly-mountain-64463700";
const previewParent = "br-round-dream-aoz9v0vi";
const previewDatabaseName = "foundly_preview";
const previewRole = "foundly_preview_owner";

function required(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === "")
    throw new Error(`Missing preview setting: ${name}`);
  return value;
}

const pr = required("RELEASE_PR_NUMBER");
if (!/^[1-9][0-9]*$/u.test(pr)) throw new Error("Expected a numeric PR number");
const name = `pr-${pr}`;
const account = required("CLOUDFLARE_ACCOUNT_ID");
const cfToken = required("CLOUDFLARE_API_TOKEN");

if (!/^[a-f0-9]{32}$/u.test(account))
  throw new Error("Invalid Cloudflare account ID");
const cfBase = `https://api.cloudflare.com/client/v4/accounts/${account}`;
const neonBase = `https://console.neon.tech/api/v2/projects/${neonProject}/branches`;
const hyperdriveName = `foundly-preview-${name}`;
const hyperdriveApi = (url: string, method?: string, body?: object) =>
  jsonApi(url, required("CLOUDFLARE_HYPERDRIVE_TOKEN"), method, body);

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

const neonBranch = v.object({
  id: v.string(),
  name: v.string(),
  parent_id: v.optional(v.string()),
  default: v.boolean(),
});
async function previewDatabase() {
  const branch = required("NEON_PREVIEW_BRANCH_ID");
  const neonToken = required("NEON_PREVIEW_API_KEY");
  if (branch === previewParent || !/^br-[a-z0-9-]+$/u.test(branch)) {
    throw new Error("Preview requires a dedicated non-production child branch");
  }

  const context = `${neonBase}/${branch}`;
  const { branch: record } = v.parse(
    v.object({ branch: neonBranch }),
    await jsonApi(context, neonToken),
  );
  if (
    record.name !== name ||
    record.parent_id !== previewParent ||
    record.default
  ) {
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
    previewDatabaseName,
  );
  if (host === undefined) throw new Error("Missing Preview database endpoint");
  const url = new URL(connection);
  if (url.username !== previewRole)
    throw new Error("Preview requires its own database role");
  return { host, url, context, neonToken };
}

async function provisionDatabase() {
  const { host, url, context, neonToken } = await previewDatabase();
  const hyperdrive = await previewHyperdrive(
    `${cfBase}/hyperdrive/configs`,
    hyperdriveName,
    hyperdriveApi,
  );
  if (hyperdrive.existing)
    return { host, url, hyperdriveId: hyperdrive.verify(url) };

  // A child can inherit the parent's login. Rotate it before the first public deployment.
  const { role } = v.parse(
    v.object({
      role: v.object({ password: v.pipe(v.string(), v.minLength(1)) }),
    }),
    await jsonApi(
      `${context}/roles/${previewRole}/reset_password`,
      neonToken,
      "POST",
    ),
  );
  url.password = encodeURIComponent(role.password);
  return { host, url, hyperdriveId: await hyperdrive.create(url) };
}

async function provision(bootstrap: boolean) {
  const artifact = required("PREVIEW_ARTIFACT_ROOT");
  const credentials = {
    CLOUDFLARE_ACCOUNT_ID: account,
    CLOUDFLARE_API_TOKEN: cfToken,
  };
  const seed = required("PREVIEW_SEED_KEY");
  if (seed.length < 32) throw new Error("Invalid Preview seed key");
  const credential = (kind: string) =>
    createHmac("sha256", seed).update(`${kind}:${name}`).digest("hex");
  const proxy = credential("proxy");
  const password = credential("test");
  const origin = `https://${name}.preview.foundly.cc`;
  const appConfig = previewAppConfig(process.env);
  const {
    host,
    url: connection,
    hyperdriveId,
  } = bootstrap
    ? await bootstrapPreviewPilot(
        pr,
        required("PREVIEW_PILOT_DATABASE_URL"),
        password,
      )
    : await provisionDatabase();
  await migratePreview(
    connection.toString(),
    host,
    previewDatabaseName,
    join(artifact, "migrations"),
  );
  const temp = mkdtempSync(join(tmpdir(), "foundly-preview-"));
  try {
    const apiUrls = deployPreviewWorker(
      "server",
      serverWorker,
      {
        vars: {
          BETTER_AUTH_URL: origin,
          SENTRY_ENVIRONMENT: "preview",
          ...appConfig.apiVars,
        },
        hyperdrive: [{ binding: "HYPERDRIVE", id: hyperdriveId }],
      },
      {
        BETTER_AUTH_SECRET: credential("auth"),
        PREVIEW_PROXY_TOKEN: proxy,
        PREVIEW_TEST_PASSWORD: password,
        ...appConfig.apiSecrets,
      },
      temp,
      name,
      credentials,
      artifact,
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
    await waitForApiPreview(api, origin, proxy);
    const webUrls = deployPreviewWorker(
      "web",
      webWorker,
      {
        images: { binding: "IMAGES" },
        version_metadata: { binding: "CF_VERSION_METADATA" },
        vars: {
          PREVIEW_API_URL: api,
          PREVIEW_WEB_ORIGIN: origin,
          ...appConfig.webVars,
          SENTRY_ENVIRONMENT: "preview",
        },
      },
      { PREVIEW_PROXY_TOKEN: proxy },
      temp,
      name,
      credentials,
      artifact,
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

  const neonToken = required("NEON_PREVIEW_API_KEY");
  const base = neonBase;
  const hyperdrive = await previewHyperdrive(
    `${cfBase}/hyperdrive/configs`,
    hyperdriveName,
    hyperdriveApi,
  );
  if (hyperdrive.existing) {
    const { id, origin } = hyperdrive.existing;
    if (origin.database !== previewDatabaseName || origin.user !== previewRole)
      throw new Error("Refusing to delete a non-Preview Hyperdrive");
    await hyperdriveApi(`${cfBase}/hyperdrive/configs/${id}`, "DELETE");
  }
  const { branches } = v.parse(
    v.object({ branches: v.array(neonBranch) }),
    await jsonApi(`${base}?search=${name}`, neonToken),
  );
  for (const branch of branches.filter((item) => item.name === name)) {
    if (
      branch.default ||
      branch.parent_id !== previewParent ||
      !/^br-[a-z0-9-]+$/u.test(branch.id)
    ) {
      throw new Error("Refusing to delete a Neon branch outside this PR");
    }
    await jsonApi(`${base}/${branch.id}`, neonToken, "DELETE");
  }
}

if (process.argv[2] === "delete") await cleanup();
else await provision(process.argv[2] === "bootstrap-181");
