import { spawn, spawnSync, type ChildProcess } from "node:child_process";

const apps = {
  web: "WEB",
  server: "SERVER",
  "token-manager": "TOKEN_MANAGER",
  cron: "CRON",
  scrapper: "SCRAPPER",
  "live-visitors": "LIVE_VISITORS",
  root: "ROOT",
} as const;

const hostNames = new Set([
  "PATH",
  "HOME",
  "USER",
  "LOGNAME",
  "SHELL",
  "TMPDIR",
  "TEMP",
  "TMP",
  "SystemRoot",
  "TERM",
  "COLORTERM",
  "LANG",
  "LC_ALL",
  "TZ",
  "CI",
  "XDG_CACHE_HOME",
  "XDG_CONFIG_HOME",
  "XDG_DATA_HOME",
]);

export function appSettings(
  env: NodeJS.ProcessEnv,
  scope: string,
): Record<string, string> {
  const prefix = `${scope}__`;
  return Object.fromEntries(
    Object.entries(env).flatMap(([key, value]) =>
      key.startsWith(prefix) && value !== undefined
        ? [[key.slice(prefix.length), value]]
        : [],
    ),
  );
}

export function localWorkerVars(
  env: NodeJS.ProcessEnv,
  command: string,
  mode: string,
): Record<string, string> | undefined {
  if (command !== "serve" || mode !== "development") return undefined;
  const keys = env["FOUNDLY_DOPPLER_WORKER_KEYS"];
  if (keys === undefined) return undefined;
  return Object.fromEntries(
    keys.split(",").flatMap((key) => {
      const value = env[key];
      return /^[A-Z_][A-Z0-9_]*$/u.test(key) && value !== undefined
        ? [[key, value]]
        : [];
    }),
  );
}

export function asDotenv(values: Record<string, string>): string {
  return Object.entries(values)
    .map(([key, value]) => {
      if (!/^[A-Z_][A-Z0-9_]*$/u.test(key) || /[\r\n\0]/u.test(value)) {
        throw new Error(`Cannot encode setting ${key} as deploy dotenv.`);
      }
      let quote = '"';
      if (value.includes(quote)) quote = "'";
      if (value.includes(quote)) {
        throw new Error(`Cannot encode setting ${key} as deploy dotenv.`);
      }
      return `${key}=${quote}${value}${quote}`;
    })
    .join("\n");
}

function hostEnv(): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(process.env).filter(([key]) => hostNames.has(key)),
  );
}

function forApp(scope: string): NodeJS.ProcessEnv {
  const worker = [
    "WEB",
    "SERVER",
    "TOKEN_MANAGER",
    "CRON",
    "LIVE_VISITORS",
  ].includes(scope);
  const settings = appSettings(process.env, scope);
  return {
    ...hostEnv(),
    ...settings,
    ...(worker
      ? {
          FOUNDLY_DOPPLER_WORKER_KEYS: Object.keys(settings).join(","),
          CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false",
        }
      : {}),
  };
}

function maskInGitHub(...scopes: Record<string, string>[]): void {
  if (process.env.GITHUB_ACTIONS !== "true") return;
  for (const scope of scopes) {
    for (const value of Object.values(scope)) {
      if (value.length < 5) continue;
      process.stdout.write(
        `::add-mask::${value.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A")}\n`,
      );
    }
  }
}

function run(command: string, args: string[], env: NodeJS.ProcessEnv): void {
  const result = spawnSync(command, args, { env, stdio: "inherit" });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}

function runParallelDev(): void {
  const children: ChildProcess[] = [];
  const stop = () => {
    for (const child of children) child.kill();
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  for (const name of [
    "web",
    "server",
    "token-manager",
    "live-visitors",
  ] as const) {
    const child = spawn("bun", ["--no-env-file", "run", "vp", "dev"], {
      cwd: `apps/${name}`,
      env: forApp(apps[name]),
      stdio: "inherit",
    });
    children.push(child);
    child.once("error", (error) => {
      console.error(error.message);
      process.exitCode = 1;
      stop();
    });
    child.once("exit", (code) => {
      if (code !== null && code !== 0) {
        process.exitCode = code;
        stop();
      }
    });
  }
}

function isApp(target: string): target is keyof typeof apps {
  return Object.hasOwn(apps, target);
}

function main(): void {
  const [target, command, ...args] = process.argv.slice(2);
  if (target === "production" && command) {
    if (
      process.env.DOPPLER_PROJECT !== "foundly" ||
      process.env.DOPPLER_CONFIG !== "prd"
    ) {
      throw new Error("Production requires the foundly/prd Doppler config.");
    }
    const web = appSettings(process.env, apps.web);
    const server = {
      ...appSettings(process.env, apps.server),
      ...appSettings(process.env, apps["token-manager"]),
    };
    const cron = appSettings(process.env, apps.cron);
    maskInGitHub(web, server, cron);
    run(command, args, {
      ...hostEnv(),
      GITHUB_SHA: process.env.GITHUB_SHA,
      SENTRY_SERVER_PROJECT: process.env.SENTRY__SERVER_PROJECT,
      SENTRY_CRON_PROJECT: process.env.SENTRY__CRON_PROJECT,
      CLOUDFLARE_API_TOKEN: process.env.CLOUDFLARE_API_TOKEN,
      CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID,
      WEB_ENV_PRODUCTION: asDotenv(web),
      SERVER_ENV_PRODUCTION: asDotenv(server),
      CRON_ENV_PRODUCTION: asDotenv(cron),
    });
    return;
  }
  if (
    process.env.DOPPLER_PROJECT !== "foundly" ||
    process.env.DOPPLER_CONFIG !== "dev"
  ) {
    throw new Error("Local commands require the foundly/dev Doppler config.");
  }
  if (target === "dev" && !command) {
    runParallelDev();
    return;
  }
  if (target === "scrapper-live" && command) {
    const tokenManager = appSettings(process.env, apps["token-manager"]);
    run(command, args, {
      ...forApp(apps.scrapper),
      TWITCH_CLIENT_ID: tokenManager["TWITCH_CLIENT_ID"],
      TWITCH_CLIENT_SECRET: tokenManager["TWITCH_CLIENT_SECRET"],
    });
    return;
  }
  if (target && isApp(target) && command) {
    run(command, args, forApp(apps[target]));
    return;
  }
  throw new Error(
    "Pass dev, or an app name or scrapper-live followed by a command.",
  );
}

if (import.meta.main) main();
