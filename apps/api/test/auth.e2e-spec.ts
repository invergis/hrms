import { Test } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import * as request from "supertest";
import { AppModule } from "../src/app.module";

/**
 * Real end-to-end test — boots the actual NestJS app and talks to your real
 * dev Postgres via DATABASE_URL, exactly like the running `pnpm dev` server
 * does. Requires `pnpm db:seed` to have been run first (uses the seeded
 * admin login). This is intentionally NOT run against a mocked DB — its job
 * is to catch integration issues unit tests can't see (wiring, guards,
 * validation pipes, real Prisma queries).
 */
describe("Auth (e2e)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    app.setGlobalPrefix("api");
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("rejects a malformed email with 401, not 400 — uniform response prevents user enumeration", async () => {
    // The LocalAuthGuard runs before the ValidationPipe on this route, so a
    // malformed email fails credential lookup rather than DTO validation.
    // That's deliberate and desirable: returning 400 here and 401 for
    // "valid email, wrong password" would let an attacker distinguish
    // registered emails from unregistered ones.
    await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: "not-an-email", password: "whatever" })
      .expect(401);
  });

  it("validation pipe DOES reject a malformed body on non-guarded routes", async () => {
    // Confirms ValidationPipe is genuinely wired up globally — the login
    // route just happens to be fronted by a guard that runs first.
    await request(app.getHttpServer())
      .post("/api/auth/forgot-password")
      .send({ email: "not-an-email" })
      .expect(400);
  });

  it("rejects login with wrong credentials", async () => {
    await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: "david.adams@invergis.com", password: "definitely-wrong-password" })
      .expect(401);
  });

  it("logs in successfully with the seeded admin credentials and returns tokens", async () => {
    const res = await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: "david.adams@invergis.com", password: "ChangeMe!123" })
      .expect(201);

    expect(res.body).toEqual(
      expect.objectContaining({ accessToken: expect.any(String), refreshToken: expect.any(String) }),
    );
  });

  it("rejects a protected route with no Authorization header", async () => {
    await request(app.getHttpServer()).get("/api/dashboard/summary").expect(401);
  });

  it("rejects a protected route with a garbage token", async () => {
    await request(app.getHttpServer())
      .get("/api/dashboard/summary")
      .set("Authorization", "Bearer not-a-real-token")
      .expect(401);
  });

  it("allows a protected route with a valid token from login", async () => {
    const loginRes = await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: "david.adams@invergis.com", password: "ChangeMe!123" })
      .expect(201);

    await request(app.getHttpServer())
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${loginRes.body.accessToken}`)
      .expect(200);
  });

  it("refresh token endpoint issues a new working access token", async () => {
    const loginRes = await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: "david.adams@invergis.com", password: "ChangeMe!123" })
      .expect(201);

    const refreshRes = await request(app.getHttpServer())
      .post("/api/auth/refresh")
      .send({ refreshToken: loginRes.body.refreshToken })
      .expect(201);

    expect(refreshRes.body.accessToken).toEqual(expect.any(String));

    await request(app.getHttpServer())
      .get("/api/dashboard/summary")
      .set("Authorization", `Bearer ${refreshRes.body.accessToken}`)
      .expect(200);
  });
});
