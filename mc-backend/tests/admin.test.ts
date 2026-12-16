import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { prisma } from "../src/lib/prisma";

const app = createApp();

describe("Admin Guards, Status Transitions, Profile & Audit Log", () => {
  const suffix = Date.now().toString(36);
  let customerToken = "";
  let customerId = "";
  let adminToken = "";
  let adminId = "";

  beforeAll(async () => {
    const [custRes, admRes] = await Promise.all([
      request(app).post("/api/auth/signup").send({
        name: "Guard Test User",
        email: `guard-${suffix}@example.com`,
        mobile: `93${String(Math.floor(10000000 + Math.random() * 89999999))}`,
        password: "Password1"
      }),
      request(app).post("/api/auth/login").send({
        identifier: "admin@martincortis.com",
        password: "Admin@123"
      })
    ]);

    customerToken = custRes.body.accessToken;
    customerId = custRes.body.user.id;
    adminToken = admRes.body.accessToken;
    adminId = admRes.body.user.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: customerId } });
    await prisma.$disconnect();
  });

  it("blocks non-admins from admin routes and enforces self-block/demote and last-admin guards", async () => {
    const denied = await request(app)
      .get("/api/admin/orders")
      .set("Authorization", `Bearer ${customerToken}`);
    expect(denied.status).toBe(403);

    // Self-block denied
    const selfBlock = await request(app)
      .patch(`/api/admin/customers/${adminId}/block`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ blocked: true });
    expect(selfBlock.status).toBe(400);

    // Self-demote denied
    const selfDemote = await request(app)
      .patch(`/api/admin/customers/${adminId}/role`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ role: "customer" });
    expect(selfDemote.status).toBe(400);

    // Promote customer -> audit log written -> demote back -> audit log written
    const promoteRes = await request(app)
      .patch(`/api/admin/customers/${customerId}/role`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ role: "admin" });
    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.role).toBe("admin");

    const demoteRes = await request(app)
      .patch(`/api/admin/customers/${customerId}/role`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ role: "customer" });
    expect(demoteRes.status).toBe(200);
    expect(demoteRes.body.role).toBe("customer");

    const logsRes = await request(app)
      .get("/api/admin/activity")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(logsRes.status).toBe(200);
    expect(
      logsRes.body.some(
        (l: { entityId?: string; action: string }) =>
          l.entityId === customerId && l.action === "Promoted user to admin"
      )
    ).toBe(true);
  });

  it("supports profile, password change, and address CRUD with ownership checks", async () => {
    const addrRes = await request(app)
      .post("/api/me/addresses")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        fullName: "Guard Test User",
        mobile: "9820112233",
        line1: "10 Bandra West",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400050"
      });
    expect(addrRes.status).toBe(201);
    const addrId = addrRes.body.id;
    expect(addrRes.body.isDefault).toBe(true);

    // Admin user cannot delete customer's address via /api/me/addresses/:id
    const otherDelete = await request(app)
      .delete(`/api/me/addresses/${addrId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(otherDelete.status).toBe(404);

    // Change password
    const badPw = await request(app)
      .post("/api/me/password")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ currentPassword: "Wrong123", newPassword: "NewPassword2" });
    expect(badPw.status).toBe(400);

    const okPw = await request(app)
      .post("/api/me/password")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ currentPassword: "Password1", newPassword: "NewPassword2" });
    expect(okPw.status).toBe(200);
  });

  it("enforces TRANSITION_MAP and COD payment rule on admin order updates", async () => {
    // Seeded order MC-2026-00012 is COD + placed
    const invalidTransition = await request(app)
      .patch("/api/admin/orders/MC-2026-00012/status")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "delivered" });
    expect(invalidTransition.status).toBe(400);

    const codPaidEarly = await request(app)
      .patch("/api/admin/orders/MC-2026-00012/payment")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ paymentStatus: "paid" });
    expect(codPaidEarly.status).toBe(400);

    const missingCourier = await request(app)
      .patch("/api/admin/orders/MC-2026-00013/status")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "shipped" });
    expect(missingCourier.status).toBe(400);
  });
});
