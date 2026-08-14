"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { SendIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import { sendProjectMessageAction } from "@/lib/actions/messages";
import { initialsOf } from "@/lib/format";
import { cn } from "@/functions";
import type { MessageSenderRole, ProjectMessage } from "@/types";

interface ChatPanelProps {
  projectId: string;
  currentUserId: string;
  senderRole: MessageSenderRole;
  initialMessages: ProjectMessage[];
  /** Small lookup so realtime-appended messages can show a name/avatar without an extra fetch. */
  participants: Record<string, { full_name: string | null; avatar_url: string | null }>;
  emptyLabel?: string;
}

export function ChatPanel({ projectId, currentUserId, senderRole, initialMessages, participants, emptyLabel }: ChatPanelProps) {
  const [messages, setMessages] = useState<ProjectMessage[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [isPending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`project-messages-${projectId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "project_messages", filter: `project_id=eq.${projectId}` },
        (payload) => {
          const row = payload.new as ProjectMessage;
          const sender = participants[row.sender_id] ?? null;
          setMessages((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, { ...row, sender: sender as any }]));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [projectId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  function handleSend() {
    const body = draft.trim();
    if (!body) return;
    setDraft("");

    startTransition(async () => {
      const result = await sendProjectMessageAction(projectId, body, senderRole);
      if (result.error) setDraft(body);
    });
  }

  return (
    <div className="flex flex-col h-[480px]">
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {messages.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-10">
            {emptyLabel ?? "Aucun message pour le moment. Démarrez la conversation."}
          </p>
        ) : (
          messages.map((message) => {
            const isMine = message.sender_id === currentUserId;
            return (
              <div key={message.id} className={cn("flex items-end gap-2", isMine && "flex-row-reverse")}>
                <Avatar className="h-7 w-7 shrink-0">
                  <AvatarImage src={message.sender?.avatar_url ?? undefined} />
                  <AvatarFallback className="text-[10px]">{initialsOf(message.sender?.full_name)}</AvatarFallback>
                </Avatar>
                <div
                  className={cn(
                    "max-w-[75%] rounded-lg px-3 py-2 text-sm",
                    isMine ? "bg-primary text-primary-foreground" : "bg-muted"
                  )}
                >
                  <p className="whitespace-pre-wrap break-words">{message.body}</p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="mt-3 flex items-end gap-2 border-t border-border pt-3">
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder="Écrivez un message..."
          className="min-h-[44px] resize-none"
          rows={1}
        />
        <Button size="icon" onClick={handleSend} disabled={isPending || !draft.trim()}>
          <SendIcon className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
