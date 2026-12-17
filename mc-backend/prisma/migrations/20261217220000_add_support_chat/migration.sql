CREATE TYPE "ChatSender" AS ENUM ('customer', 'admin');

CREATE TABLE "ChatConversation" (
    "id" TEXT NOT NULL,
    "customerName" TEXT NOT NOT NULL,
    "customerEmail" TEXT NOT NOT NULL,
    "userId" TEXT,
    "status" TEXT NOT NOT NULL DEFAULT 'open',
    "unreadByAdmin" INTEGER NOT NULL DEFAULT 1,
    "unreadByCustomer" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatConversation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ChatMessage" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "sender" "ChatSender" NOT NULL,
    "senderName" TEXT NOT NOT NULL,
    "text" TEXT NOT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ChatConversation_status_updatedAt_idx"
ON "ChatConversation"("status", "updatedAt");

CREATE INDEX "ChatConversation_userId_idx"
ON "ChatConversation"("userId");

CREATE INDEX "ChatMessage_conversationId_createdAt_idx"
ON "ChatMessage"("conversationId", "createdAt");

ALTER TABLE "ChatConversation"
ADD CONSTRAINT "ChatConversation_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ChatMessage"
ADD CONSTRAINT "ChatMessage_conversationId_fkey"
FOREIGN KEY ("conversationId") REFERENCES "ChatConversation"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
