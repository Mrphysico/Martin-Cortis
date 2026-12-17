import type { ChatConversation, ChatMessage } from "@prisma/client";
import { HttpError } from "../../lib/errors";
import { prisma } from "../../lib/prisma";
import type { AuthenticatedUser } from "../../middleware/auth";
import type {
  CreateSupportConversationInput,
  SendSupportMessageInput
} from "./support.schemas";

export interface SupportMessageDto {
  id: string;
  sender: "customer" | "admin";
  senderName: string;
  text: string;
  createdAt: string;
}

export interface SupportConversationDto {
  id: string;
  customerName: string;
  customerEmail: string;
  status: string;
  unreadByAdmin: number;
  unreadByCustomer: number;
  createdAt: string;
  updatedAt: string;
  messages: SupportMessageDto[];
}

function serializeMessage(row: ChatMessage): SupportMessageDto {
  return {
    id: row.id,
    sender: row.sender,
    senderName: row.senderName,
    text: row.text,
    createdAt: row.createdAt.toISOString()
  };
}

function serializeConversation(
  row: ChatConversation & { messages: ChatMessage[] }
): SupportConversationDto {
  return {
    id: row.id,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    status: row.status,
    unreadByAdmin: row.unreadByAdmin,
    unreadByCustomer: row.unreadByCustomer,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    messages: row.messages.map(serializeMessage)
  };
}

export async function createSupportConversation(
  input: CreateSupportConversationInput,
  user: AuthenticatedUser
): Promise<SupportConversationDto> {
  const customerName = user.name.trim();
  const customerEmail = user.email.trim();
  const conversation = await prisma.chatConversation.create({
    data: {
      customerName,
      customerEmail,
      userId: user.id,
      unreadByAdmin: 1,
      messages: {
        create: {
          sender: "customer",
          senderName: customerName,
          text: input.message.trim()
        }
      }
    },
    include: { messages: { orderBy: { createdAt: "asc" } } }
  });
  return serializeConversation(conversation);
}

async function findOwnedConversation(
  id: string,
  user: AuthenticatedUser
): Promise<ChatConversation & { messages: ChatMessage[] }> {
  const conversation = await prisma.chatConversation.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: "asc" } } }
  });
  if (!conversation || conversation.userId !== user.id) {
    throw new HttpError(404, "Support conversation not found.", "NOT_FOUND");
  }
  return conversation;
}

export async function getSupportConversation(
  id: string,
  user: AuthenticatedUser
): Promise<SupportConversationDto> {
  await findOwnedConversation(id, user);
  const conversation = await prisma.chatConversation.update({
    where: { id },
    data: { unreadByCustomer: 0 },
    include: { messages: { orderBy: { createdAt: "asc" } } }
  });
  return serializeConversation(conversation);
}

export async function sendCustomerSupportMessage(
  conversationId: string,
  input: SendSupportMessageInput,
  user: AuthenticatedUser
): Promise<SupportConversationDto> {
  const conversation = await findOwnedConversation(conversationId, user);

  await prisma.chatConversation.update({
    where: { id: conversationId },
    data: {
      status: "open",
      unreadByAdmin: { increment: 1 },
      messages: {
        create: {
          sender: "customer",
          senderName: conversation.customerName,
          text: input.message.trim()
        }
      }
    }
  });
  return getSupportConversation(conversationId, user);
}

export async function listSupportConversations(): Promise<SupportConversationDto[]> {
  const conversations = await prisma.chatConversation.findMany({
    orderBy: { updatedAt: "desc" },
    include: { messages: { orderBy: { createdAt: "asc" } } }
  });
  return conversations.map(serializeConversation);
}

export async function sendAdminSupportMessage(
  conversationId: string,
  input: SendSupportMessageInput,
  admin: AuthenticatedUser
): Promise<SupportConversationDto> {
  const existingConversation = await prisma.chatConversation.findUnique({
    where: { id: conversationId },
    select: { id: true }
  });
  if (!existingConversation) {
    throw new HttpError(404, "Support conversation not found.", "NOT_FOUND");
  }

  await prisma.chatConversation.update({
    where: { id: conversationId },
    data: {
      status: "open",
      unreadByAdmin: 0,
      unreadByCustomer: { increment: 1 },
      messages: {
        create: {
          sender: "admin",
          senderName: admin.name,
          text: input.message.trim()
        }
      }
    }
  });
  const updatedConversation = await prisma.chatConversation.findUnique({
    where: { id: conversationId },
    include: { messages: { orderBy: { createdAt: "asc" } } }
  });
  if (!updatedConversation) {
    throw new HttpError(404, "Support conversation not found.", "NOT_FOUND");
  }
  return serializeConversation(updatedConversation);
}
