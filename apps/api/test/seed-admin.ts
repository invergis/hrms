/**
 * Login for the admin user created by `pnpm db:seed`. Both values come from
 * the environment (CI sets them in .github/workflows/ci.yml) so no real
 * credentials are committed.
 */
export function seedAdmin(): { email: string; password: string } {
  const email = process.env.SEED_ADMIN_EMAIL || "admin@example.com";
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password) {
    throw new Error("Set SEED_ADMIN_PASSWORD (the password the seed was run with) to run e2e tests.");
  }
  return { email, password };
}
