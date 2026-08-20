import { Test } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import * as request from "supertest";
import { AppModule } from "../src/app.module";

/**
 * Real end-to-end test — boots the actual NestJS app and talks to your real
 * dev Postgres via DATABASE_URL, exactly like the running `pnpm dev` server
 * does. Requires `pnpm db:seed` to have been run first (uses the seeded
 * admin login). Covers the /api/bench-sales/vendors and /api/bench-sales/clients
 * CRUD endpoints that back the Vendors/Clients tabs on the Recruitment
 * "Vendors & Clients" page.
 */
describe("Bench Sales — Vendors & Clients (e2e)", () => {
  let app: INestApplication;
  let token: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    app.setGlobalPrefix("api");
    await app.init();

    const loginRes = await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: "david.adams@invergis.com", password: "ChangeMe!123" })
      .expect(201);
    token = loginRes.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  const auth = () => ({ Authorization: `Bearer ${token}` });

  describe("Vendors tab", () => {
    it("rejects an unauthenticated request", async () => {
      await request(app.getHttpServer()).get("/api/bench-sales/vendors").expect(401);
    });

    it("lists vendors as a paged result", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/bench-sales/vendors")
        .set(auth())
        .expect(200);

      expect(res.body).toEqual(
        expect.objectContaining({ items: expect.any(Array), total: expect.any(Number), page: 1, pageSize: expect.any(Number) }),
      );
    });

    it("rejects creating a vendor with no name", async () => {
      await request(app.getHttpServer())
        .post("/api/bench-sales/vendors")
        .set(auth())
        .send({ status: "ACTIVE" })
        .expect(400);
    });

    it("creates, updates, and deletes a vendor", async () => {
      const createRes = await request(app.getHttpServer())
        .post("/api/bench-sales/vendors")
        .set(auth())
        .send({ name: "E2E Test Vendor", status: "ACTIVE", isPrimeVendor: true })
        .expect(201);

      expect(createRes.body).toEqual(
        expect.objectContaining({ id: expect.any(String), name: "E2E Test Vendor", vendorCode: expect.stringMatching(/^VEN-\d+$/) }),
      );
      const vendorId = createRes.body.id;

      const listRes = await request(app.getHttpServer())
        .get("/api/bench-sales/vendors")
        .query({ search: "E2E Test Vendor" })
        .set(auth())
        .expect(200);
      expect(listRes.body.items.some((v: any) => v.id === vendorId)).toBe(true);

      const updateRes = await request(app.getHttpServer())
        .put(`/api/bench-sales/vendors/${vendorId}`)
        .set(auth())
        .send({ name: "E2E Test Vendor (Updated)", status: "INACTIVE" })
        .expect(200);
      expect(updateRes.body).toEqual(expect.objectContaining({ name: "E2E Test Vendor (Updated)", status: "INACTIVE" }));

      await request(app.getHttpServer())
        .delete(`/api/bench-sales/vendors/${vendorId}`)
        .set(auth())
        .expect(200);

      await request(app.getHttpServer())
        .put(`/api/bench-sales/vendors/${vendorId}`)
        .set(auth())
        .send({ name: "Should 404", status: "ACTIVE" })
        .expect(404);
    });
  });

  describe("Clients tab", () => {
    it("rejects an unauthenticated request", async () => {
      await request(app.getHttpServer()).get("/api/bench-sales/clients").expect(401);
    });

    it("lists clients as a paged result", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/bench-sales/clients")
        .set(auth())
        .expect(200);

      expect(res.body).toEqual(
        expect.objectContaining({ items: expect.any(Array), total: expect.any(Number), page: 1, pageSize: expect.any(Number) }),
      );
    });

    it("rejects creating a client with no name", async () => {
      await request(app.getHttpServer())
        .post("/api/bench-sales/clients")
        .set(auth())
        .send({ status: "ACTIVE" })
        .expect(400);
    });

    it("creates, updates, and deletes a client", async () => {
      const createRes = await request(app.getHttpServer())
        .post("/api/bench-sales/clients")
        .set(auth())
        .send({ name: "E2E Test Client", status: "ACTIVE", industry: "Testing" })
        .expect(201);

      expect(createRes.body).toEqual(
        expect.objectContaining({ id: expect.any(String), name: "E2E Test Client", clientCode: expect.stringMatching(/^CLI-\d+$/) }),
      );
      const clientId = createRes.body.id;

      const listRes = await request(app.getHttpServer())
        .get("/api/bench-sales/clients")
        .query({ search: "E2E Test Client" })
        .set(auth())
        .expect(200);
      expect(listRes.body.items.some((c: any) => c.id === clientId)).toBe(true);

      const updateRes = await request(app.getHttpServer())
        .put(`/api/bench-sales/clients/${clientId}`)
        .set(auth())
        .send({ name: "E2E Test Client (Updated)", status: "INACTIVE" })
        .expect(200);
      expect(updateRes.body).toEqual(expect.objectContaining({ name: "E2E Test Client (Updated)", status: "INACTIVE" }));

      await request(app.getHttpServer())
        .delete(`/api/bench-sales/clients/${clientId}`)
        .set(auth())
        .expect(200);

      await request(app.getHttpServer())
        .put(`/api/bench-sales/clients/${clientId}`)
        .set(auth())
        .send({ name: "Should 404", status: "ACTIVE" })
        .expect(404);
    });
  });
});
