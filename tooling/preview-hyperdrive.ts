import * as v from "valibot";

const originSchema = v.object({
  host: v.string(),
  database: v.string(),
  user: v.string(),
});
const configSchema = v.object({
  id: v.pipe(v.string(), v.regex(/^[a-f0-9]{32}$/u)),
  name: v.string(),
  origin: originSchema,
});

export async function previewHyperdrive(
  base: string,
  name: string,
  onApi: (url: string, method?: string, body?: object) => Promise<unknown>,
) {
  const existing = v
    .parse(
      v.object({ result: v.array(configSchema) }),
      await onApi(`${base}?per_page=100`),
    )
    .result.find((config) => config.name === name);
  const assertOrigin = (
    config: v.InferOutput<typeof configSchema>,
    connection: URL,
  ) => {
    if (
      config.name !== name ||
      config.origin.host !== connection.hostname ||
      config.origin.database !== "foundly_preview" ||
      config.origin.user !== "foundly_preview_owner"
    )
      throw new Error("Hyperdrive does not point at the verified PR branch");
    return config.id;
  };
  return {
    existing,
    verify: (connection: URL) => {
      if (!existing) throw new Error("Missing PR Hyperdrive");
      return assertOrigin(existing, connection);
    },
    create: async (connection: URL) => {
      const { result } = v.parse(
        v.object({ result: configSchema }),
        await onApi(base, "POST", {
          name,
          caching: { disabled: true },
          origin: {
            host: connection.hostname,
            port: 5432,
            database: "foundly_preview",
            user: "foundly_preview_owner",
            password: decodeURIComponent(connection.password),
            scheme: "postgresql",
          },
          mtls: { sslmode: "require" },
        }),
      );
      return assertOrigin(result, connection);
    },
  };
}
