export function localWorkerVars(
  env: Readonly<Record<string, string | undefined>>,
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
