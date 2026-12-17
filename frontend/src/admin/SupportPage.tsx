import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  listSupportConversations,
  sendAdminSupportMessage
} from "../lib/db";
import { formatDateTimeIN } from "../lib/format";
import type { SupportConversation } from "../types";

const card = "rounded border border-ruleLine bg-newsprint";

export function SupportPage() {
  const [conversations, setConversations] = useState<SupportConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const next = await listSupportConversations();
      setConversations(next);
      setSelectedId((current) => current ?? next[0]?.id ?? null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load support chats.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 5_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const selected = conversations.find((item) => item.id === selectedId) ?? null;

  const handleReply = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedId || !message.trim()) return;
    setSending(true);
    setError(null);
    try {
      const updated = await sendAdminSupportMessage(selectedId, message.trim());
      setConversations((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reply.");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="mb-6">
        <h1 className="font-serif text-3xl text-ink sm:text-4xl">Customer Support</h1>
        <p className="mt-1 text-xs text-inkMuted">
          Respond to live customer conversations from the storefront.
        </p>
      </div>

      {error && (
        <p className="mb-4 rounded border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </p>
      )}

      <div className="grid min-h-[560px] overflow-hidden rounded border border-ruleLine bg-newsprint lg:grid-cols-[340px_1fr]">
        <aside className="border-b border-ruleLine lg:border-b-0 lg:border-r">
          <div className="border-b border-ruleLine px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wider">Conversations</p>
          </div>
          <div className="max-h-[260px] overflow-y-auto lg:max-h-[560px]">
            {loading && (
              <p className="p-4 text-xs text-inkMuted">Loading conversations…</p>
            )}
            {!loading && conversations.length === 0 && (
              <p className="p-4 text-xs text-inkMuted">No support conversations yet.</p>
            )}
            {conversations.map((conversation) => (
              <button
                key={conversation.id}
                type="button"
                onClick={() => setSelectedId(conversation.id)}
                className={`w-full border-b border-ruleLine px-4 py-3 text-left ${
                  selectedId === conversation.id ? "bg-newsprintWarm" : "hover:bg-newsprintWarm/60"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold">{conversation.customerName}</span>
                  {conversation.unreadByAdmin > 0 && (
                    <span className="rounded-full bg-rust px-2 py-0.5 text-[9px] text-newsprint">
                      {conversation.unreadByAdmin}
                    </span>
                  )}
                </span>
                <span className="mt-1 block truncate text-[10px] text-inkMuted">
                  {conversation.messages[conversation.messages.length - 1]?.text || "No messages"}
                </span>
              </button>
            ))}
          </div>
        </aside>

        <section className="flex min-h-[420px] flex-col">
          {!selected ? (
            <div className="flex flex-1 items-center justify-center p-6 text-xs text-inkMuted">
              Select a conversation to reply.
            </div>
          ) : (
            <>
              <header className={`${card} flex flex-wrap items-center justify-between gap-2 rounded-none border-x-0 border-t-0 px-4 py-3`}>
                <div>
                  <p className="text-sm font-semibold">{selected.customerName}</p>
                  <p className="text-[10px] text-inkMuted">{selected.customerEmail}</p>
                </div>
                <p className="text-[10px] text-inkMuted">
                  Started {formatDateTimeIN(selected.createdAt)}
                </p>
              </header>
              <div className="flex-1 space-y-3 overflow-y-auto bg-newsprintWarm/40 p-4">
                {selected.messages.map((item) => (
                  <div
                    key={item.id}
                    className={`flex ${item.sender === "admin" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[82%] rounded px-3 py-2 text-xs ${
                        item.sender === "admin"
                          ? "bg-ink text-newsprint"
                          : "border border-ruleLine bg-newsprint text-ink"
                      }`}
                    >
                      <p>{item.text}</p>
                      <p className="mt-1 text-[9px] opacity-60">
                        {item.senderName} · {formatDateTimeIN(item.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleReply} className="flex gap-2 border-t border-ruleLine p-3">
                <input
                  required
                  maxLength={2000}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Reply to customer…"
                  className="min-w-0 flex-1 rounded border border-ruleLine bg-newsprintWarm/60 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="rounded bg-rust px-4 text-xs font-semibold text-newsprint disabled:opacity-50"
                >
                  {sending ? "Sending…" : "Reply"}
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </>
  );
}
