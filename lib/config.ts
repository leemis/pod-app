// The only reader of process.env (rules/nextjs.md rule 8).
// Settings and when each is required: docs/spec.md, "Configuration and secrets".

type Env = Record<string, string | undefined>;

export type Config = {
  outsideServices: "real" | "fake";
  anthropicApiKey: string | undefined;
  elevenlabsApiKey: string | undefined;
  databaseUrl: string;
  databaseUrlUnpooled: string | undefined;
  blobStoreId: string | undefined;
  cronSecret: string | undefined;
  /** The deployed commit, or "local" off Vercel. */
  commit: string;
};

function value(env: Env, name: string): string | undefined {
  const v = env[name]?.trim();
  return v ? v : undefined;
}

/** True on any Vercel deployment, where local-only tools refuse to run. */
export function isOnVercel(env: Env = process.env): boolean {
  return value(env, "VERCEL") !== undefined || value(env, "VERCEL_ENV") !== undefined;
}

export function readConfig(env: Env): Config {
  const missing: string[] = [];
  const need = (name: string): string | undefined => {
    const v = value(env, name);
    if (v === undefined) missing.push(name);
    return v;
  };

  const vercelEnv = value(env, "VERCEL_ENV");
  const outside = value(env, "OUTSIDE_SERVICES");
  if (outside !== undefined && outside !== "fake") {
    throw new Error(`OUTSIDE_SERVICES must be "fake" or unset, not "${outside}"`);
  }
  if (outside === "fake" && vercelEnv === "production") {
    throw new Error("OUTSIDE_SERVICES=fake is refused in production (VERCEL_ENV is production)");
  }
  const fake = outside === "fake";

  const anthropicApiKey = fake ? value(env, "ANTHROPIC_API_KEY") : need("ANTHROPIC_API_KEY");
  const elevenlabsApiKey = fake ? value(env, "ELEVENLABS_API_KEY") : need("ELEVENLABS_API_KEY");
  const databaseUrl = need("DATABASE_URL");
  const blobStoreId = isOnVercel(env) ? need("BLOB_STORE_ID") : value(env, "BLOB_STORE_ID");
  const cronSecret = vercelEnv === "production" ? need("CRON_SECRET") : value(env, "CRON_SECRET");

  if (missing.length > 0) {
    throw new Error(`Missing setting${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}`);
  }
  if (cronSecret !== undefined && cronSecret.length < 16) {
    throw new Error("CRON_SECRET must be 16 characters or more");
  }

  return {
    outsideServices: fake ? "fake" : "real",
    anthropicApiKey,
    elevenlabsApiKey,
    databaseUrl: databaseUrl as string,
    databaseUrlUnpooled: value(env, "DATABASE_URL_UNPOOLED"),
    blobStoreId,
    cronSecret,
    commit: value(env, "VERCEL_GIT_COMMIT_SHA") ?? "local",
  };
}

export function getConfig(): Config {
  return readConfig(process.env);
}
