import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useGame } from "@/lib/game-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Mail,
  MailOpen,
  Trash2,
  CheckCheck,
  Megaphone,
  Sparkles,
  PartyPopper,
  Wrench,
} from "lucide-react";
import type { PlayerInboxMessage } from "@shared/schema";
import { QuestRewardRequests } from "@/components/quest-reward-requests";

const CATEGORY_STYLES: Record<
  string,
  { icon: typeof Mail; label: string; color: string; bg: string; border: string }
> = {
  announcement: {
    icon: Megaphone,
    label: "Announcement",
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    border: "border-blue-500/30",
  },
  update: {
    icon: Sparkles,
    label: "Game Update",
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
  },
  event: {
    icon: PartyPopper,
    label: "Event",
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/30",
  },
  maintenance: {
    icon: Wrench,
    label: "Maintenance",
    color: "text-orange-400",
    bg: "bg-orange-500/10",
    border: "border-orange-500/30",
  },
};

function formatDate(value: string) {
  const date = new Date(value);
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

export default function Inbox() {
  const [, navigate] = useLocation();
  const { account } = useGame();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const accountId = account?.id;
  const inboxKey = [`/api/accounts/${accountId}/inbox`];
  const unreadKey = [`/api/accounts/${accountId}/inbox/unread-count`];

  const { data, isLoading } = useQuery<{ messages: PlayerInboxMessage[]; unread: number }>({
    queryKey: inboxKey,
    queryFn: async () => {
      const res = await fetch(`/api/accounts/${accountId}/inbox`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load inbox");
      return res.json();
    },
    enabled: !!accountId,
    refetchInterval: 30000,
  });

  const messages = data?.messages ?? [];
  const unread = data?.unread ?? 0;
  const visible = filter === "unread" ? messages.filter((m) => !m.isRead) : messages;

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: inboxKey });
    queryClient.invalidateQueries({ queryKey: unreadKey });
  };

  const markRead = useMutation({
    mutationFn: async (messageId: string) => {
      const res = await fetch(`/api/accounts/${accountId}/inbox/${messageId}/read`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to mark message read");
      return res.json();
    },
    onSuccess: refresh,
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/accounts/${accountId}/inbox/read-all`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to mark inbox read");
      return res.json();
    },
    onSuccess: () => {
      refresh();
      toast({ title: "Inbox cleared", description: "All messages marked as read." });
    },
  });

  const deleteMessage = useMutation({
    mutationFn: async (messageId: string) => {
      const res = await fetch(`/api/accounts/${accountId}/inbox/${messageId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete message");
      return res.json();
    },
    onSuccess: refresh,
  });

  const toggleMessage = (message: PlayerInboxMessage) => {
    const next = expandedId === message.id ? null : message.id;
    setExpandedId(next);
    if (next && !message.isRead) {
      markRead.mutate(message.id);
    }
  };

  return (
    <div className="game-page-scroll bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate("/world-map")}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-amber-400" />
                <h1 className="font-serif text-xl font-bold text-foreground">Inbox</h1>
                {unread > 0 && (
                  <Badge className="bg-amber-500 text-black text-[10px] px-1.5 py-0">
                    {unread} new
                  </Badge>
                )}
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => markAllRead.mutate()}
              disabled={unread === 0 || markAllRead.isPending}
            >
              <CheckCheck className="w-4 h-4 mr-1.5" />
              Mark all read
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 max-w-3xl space-y-4">
        {/* Admins review quest reward requests right here, in their in-game inbox. */}
        {account?.role === "admin" && (
          <div className="rounded-lg border border-amber-500/30 bg-black/30 p-4">
            <QuestRewardRequests compact />
          </div>
        )}

        <div className="flex gap-2">
          <Button
            variant={filter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("all")}
          >
            All ({messages.length})
          </Button>
          <Button
            variant={filter === "unread" ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter("unread")}
          >
            Unread ({unread})
          </Button>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground text-center py-10">Loading messages…</p>
        ) : visible.length === 0 ? (
          <div className="text-center text-muted-foreground py-16">
            <MailOpen className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">
              {filter === "unread" ? "No unread messages." : "Your inbox is empty."}
            </p>
            <p className="text-xs mt-1">Admin announcements and game updates will appear here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visible.map((message) => {
              const style = CATEGORY_STYLES[message.category] || CATEGORY_STYLES.announcement;
              const Icon = style.icon;
              const isOpen = expandedId === message.id;
              return (
                <div
                  key={message.id}
                  className={`rounded-lg border transition-colors ${style.border} ${style.bg} ${
                    message.isRead ? "opacity-80" : ""
                  }`}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    className="w-full text-left p-4 flex items-start gap-3 cursor-pointer"
                    onClick={() => toggleMessage(message)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleMessage(message);
                      }
                    }}
                  >
                    <div className={`mt-0.5 shrink-0 ${style.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-foreground">
                          {message.title}
                        </span>
                        {!message.isRead && (
                          <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-muted-foreground">
                        <span className={style.color}>{style.label}</span>
                        <span>·</span>
                        <span>from {message.fromName}</span>
                        <span>·</span>
                        <span>{formatDate(message.createdAt as unknown as string)}</span>
                      </div>
                      <p
                        className={`text-sm text-muted-foreground mt-2 whitespace-pre-wrap ${
                          isOpen ? "" : "line-clamp-2"
                        }`}
                      >
                        {message.body}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="shrink-0 h-7 w-7 text-muted-foreground hover:text-red-400"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteMessage.mutate(message.id);
                      }}
                      title="Delete message"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
