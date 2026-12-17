import { Router } from "express";
import { parseSchema } from "../../lib/validate";
import { requireAuth } from "../../middleware/auth";
import { requireAdmin } from "../../middleware/requireAdmin";
import {
  createSupportConversation,
  getSupportConversation,
  listSupportConversations,
  sendAdminSupportMessage,
  sendCustomerSupportMessage
} from "./support.service";
import {
  CreateSupportConversationSchema,
  SendSupportMessageSchema
} from "./support.schemas";

export const supportRouter = Router();

supportRouter.use(requireAuth);

supportRouter.post("/conversations", async (req, res) => {
  const input = parseSchema(CreateSupportConversationSchema, req.body);
  res.status(201).json(await createSupportConversation(input, req.user!));
});

supportRouter.get("/conversations/:conversationId", async (req, res) => {
  res.json(await getSupportConversation(req.params.conversationId, req.user!));
});

supportRouter.post("/conversations/:conversationId/messages", async (req, res) => {
  const input = parseSchema(SendSupportMessageSchema, req.body);
  res.json(
    await sendCustomerSupportMessage(req.params.conversationId, input, req.user!)
  );
});

export const adminSupportRouter = Router();
adminSupportRouter.use(requireAuth, requireAdmin);

adminSupportRouter.get("/conversations", async (_req, res) => {
  res.json(await listSupportConversations());
});

adminSupportRouter.post(
  "/conversations/:conversationId/messages",
  async (req, res) => {
    const input = parseSchema(SendSupportMessageSchema, req.body);
    res.json(
      await sendAdminSupportMessage(
        req.params.conversationId,
        input,
        req.user!
      )
    );
  }
);
