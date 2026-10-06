// Reads a connection URL from the environment, tolerating surrounding
// whitespace and quotes (e.g. a dashboard value pasted as "postgresql://...").
// Prisma 5 accepted those; Prisma 7 and pg reject them (P1013).
export function dbUrl(name: string): string | undefined {
  const value = process.env[name]?.trim().replace(/^(['"])(.*)\1$/, "$2").trim();
  return value || undefined;
}
