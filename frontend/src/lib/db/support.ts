import { apiFetch } from "../api";
import type { SupportConversation } from "../../types";

export interface CreateSupportConversationPayload {
  customerName: string;
  customerEmail: string;
  message: string;
}

export async function createSupportConversation(
  payload: CreateSupportConversationPayload
): Promise<SupportConversation> {
  return apiFetch<SupportConversation>("/api/support/conversations", {
    method: "POST",
    body: JSON.stringify(payload),
    auth: true
  });
}

export async function getSupportConversation(
  conversationId: string
): Promise<SupportConversation> {
  return apiFetch<SupportConversation>(
    `/api/support/conversations/${encodeURIComponent(conversationId)}`,
    { auth: true }
  );
}

export async function sendCustomerSupportMessage(
  conversationId: string,
  message: string
): Promise<SupportConversation> {
  return apiFetch<SupportConversation>(
    `/api/support/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ message }),
      auth: true
    }
  );
}

export async function listSupportConversations(): Promise<SupportConversation[]> {
  return apiFetch<SupportConversation[]>("/api/admin/support/conversations", {
    auth: true
  });
}

export async function sendAdminSupportMessage(
  conversationId: string,
  message: string
): Promise<SupportConversation> {
  return apiFetch<SupportConversation>(
    `/api/admin/support/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ message }),
      auth: true
    }
  );
}
