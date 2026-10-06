// Reads a connection URL from the environment, tolerating surrounding
// whitespace and quotes (e.g. a dashboard value pasted as "postgresql://...").
// Prisma 5 accepted those; Prisma 7 and pg reject them (P1013).
export function dbUrl(name: string): string | undefined {
  const value = process.env[name]?.trim().replace(/^(['"])(.*)\1$/, "$2").trim();
  return value || undefined;
}

// The URL the Prisma CLI (migrate) should use: DIRECT_URL when it is a usable
// postgres URL, otherwise DATABASE_URL. Logs which variable is malformed
// (never its value) so a bad dashboard setting is visible in deploy logs.
export function migrationUrl(): string | undefined {
  for (const name of ["DIRECT_URL", "DATABASE_URL"]) {
    const value = dbUrl(name);
    if (!value) continue;
    if (/^postgres(ql)?:\/\//.test(value)) return value;
    console.warn(
      `[prisma.config] ${name} is set but is not a postgres:// URL ` +
        `(length ${value.length}, starts with "${value.slice(0, 4)}…"); skipping it.`,
    );
  }
  return undefined;
}
