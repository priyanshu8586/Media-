// Server-side environment access. Nothing here is imported by client components.

function read(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim() !== "" ? v.trim() : undefined;
}

function int(name: string, fallback: number): number {
  const n = Number(read(name));
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

export const serverEnv = {
  get siteUrl() {
    return read("NEXT_PUBLIC_SITE_URL") ?? "http://localhost:3000";
  },
  get supabaseUrl() {
    return read("NEXT_PUBLIC_SUPABASE_URL");
  },
  get supabaseAnonKey() {
    return read("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  },
  get supabaseServiceRoleKey() {
    return read("SUPABASE_SERVICE_ROLE_KEY");
  },
  get downloadTokenSecret() {
    return read("DOWNLOAD_TOKEN_SECRET");
  },
  get ipHashSalt() {
    return read("IP_HASH_SALT");
  },
  get youtubeApiKey() {
    return read("YOUTUBE_API_KEY");
  },
  get metaAppId() {
    return read("META_APP_ID");
  },
  get metaAppSecret() {
    return read("META_APP_SECRET");
  },
  get pinterestAccessToken() {
    return read("PINTEREST_ACCESS_TOKEN");
  },
  get rateLimitAnalyzePerMin() {
    return int("RATE_LIMIT_ANALYZE_PER_MIN", 12);
  },
  get rateLimitDownloadPerHour() {
    return int("RATE_LIMIT_DOWNLOAD_PER_HOUR", 30);
  },
  get maxDownloadBytes() {
    return int("MAX_DOWNLOAD_BYTES", 500 * 1024 * 1024);
  },
};

export function isSupabaseConfigured(): boolean {
  return Boolean(serverEnv.supabaseUrl && serverEnv.supabaseAnonKey);
}
