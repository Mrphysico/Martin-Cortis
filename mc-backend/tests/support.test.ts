import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { prisma } from "../src/lib/prisma";

const app = createApp();

describe("Customer support chat", () => {
  const uniqueSuffix = Date.now().toString(36);
  const email = `support-test-${uniqueSuffix}@example.com`;
  let userId: string | undefined;
  let accessToken: string | undefined;
  let conversationId: string | undefined;

  afterAll(async () => {
    await prisma.chatConversation.deleteMany({
      where: { customerEmail: email }
    });
    if (userId) {
      await prisma.user.delete({ where: { id: userId } });
    }
    await prisma.$disconnect();
  });

  it("creates a customer conversation and allows an admin to reply", async () => {
    const signup = await request(app).post("/api/auth/signup").send({
      name: "Support Test",
      email,
      mobile: `9${String(Math.floor(100000000 + Math.random() * 899999999))}`,
      password: "Password1"
    });
    expect(signup.status).toBe(201);
    userId = signup.body.user.id;
    accessToken = signup.body.accessToken;

    await prisma.user.update({
      where: { id: userId },
      data: { role: "admin" }
    });

    const create = await request(app).post("/api/support/conversations").send({
      customerName: "Support Test",
      customerEmail: email,
      message: "I need help with an order."
    }).set("Authorization", `Bearer ${accessToken}`);
    expect(create.status).toBe(201);
    conversationId = create.body.id;
    expect(create.body.messages).toHaveLength(1);

    const customerReply = await request(app)
      .post(`/api/support/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ message: "My order is delayed." });
    expect(customerReply.status).toBe(200);
    expect(customerReply.body.messages).toHaveLength(2);

    const adminList = await request(app)
      .get("/api/admin/support/conversations")
      .set("Authorization", `Bearer ${accessToken}`);
    expect(adminList.status).toBe(200);
    expect(adminList.body.some((item: { id: string }) => item.id === conversationId)).toBe(true);

    const adminReply = await request(app)
      .post(`/api/admin/support/conversations/${conversationId}/messages`)
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ message: "We are checking your order now." });
    expect(adminReply.status).toBe(200);
    expect(adminReply.body.messages.at(-1)?.sender).toBe("admin");

    const customerView = await request(app).get(
      `/api/support/conversations/${conversationId}`
    ).set("Authorization", `Bearer ${accessToken}`);
    expect(customerView.status).toBe(200);
    expect(customerView.body.messages.at(-1)?.sender).toBe("admin");
  });
});
