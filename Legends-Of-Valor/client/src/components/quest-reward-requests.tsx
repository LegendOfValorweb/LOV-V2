import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Check, CheckCircle2, ClipboardList, Gift, X } from "lucide-react";

interface RewardCheck {
  label: string;
  met: boolean;
  detail: string;
}

interface RewardRequest {
  id: string;
  questId: string;
  assignmentId: string;
  accountId: string;
  status: "pending" | "approved" | "rejected";
  checks: RewardCheck[];
  note?: string | null;
  createdAt: string;
  playerName: string;
  quest: { id: string; title: string; description: string; rewards: Record<string, number> } | null;
}

function rewardSummary(rewards?: Record<string, number>) {
  if (!rewards) return "No rewards listed";
  const parts = Object.entries(rewards)
    .filter(([, value]) => Number(value) > 0)
    .map(([key, value]) => `${Number(value).toLocaleString()} ${key}`);
  return parts.length ? parts.join(" · ") : "No rewards listed";
}

/**
 * Admin review queue for quest reward requests. Used both in the Admin panel
 * and on the admin's in-game Inbox page, so one screen is never the only place
 * a payout can be approved.
 */
export function QuestRewardRequests({ compact = false }: { compact?: boolean }) {
  const { toast } = useToast();
  const [status, setStatus] = useState<"pending" | "all">("pending");
  const [rejectNote, setRejectNote] = useState<Record<string, string>>({});

  const { data: requests = [], isLoading } = useQuery<RewardRequest[]>({
    queryKey: ["/api/admin/quest-reward-requests", status],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/admin/quest-reward-requests?status=${status}`);
      return res.json();
    },
    refetchInterval: 30000,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/admin/quest-reward-requests", "pending"] });
    queryClient.invalidateQueries({ queryKey: ["/api/admin/quest-reward-requests", "all"] });
  };

  const approve = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/admin/quest-reward-requests/${id}/approve`, {});
      return res.json();
    },
    onSuccess: () => {
      refresh();
      toast({ title: "Reward paid", description: "The quest rewards were granted and the player was notified." });
    },
    onError: (error: any) => {
      toast({ title: "Could not approve", description: error?.message || "Try again", variant: "destructive" });
    },
  });

  const reject = useMutation({
    mutationFn: async ({ id, note }: { id: string; note: string }) => {
      const res = await apiRequest("POST", `/api/admin/quest-reward-requests/${id}/reject`, { note });
      return res.json();
    },
    onSuccess: () => {
      refresh();
      toast({ title: "Request declined", description: "The player was notified with your note." });
    },
    onError: (error: any) => {
      toast({ title: "Could not decline", description: error?.message || "Try again", variant: "destructive" });
    },
  });

  const pendingCount = requests.filter((r) => r.status === "pending").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-lg font-semibold flex items-center gap-2">
            <Gift className="w-5 h-5 text-amber-400" />
            Quest Reward Requests
            {pendingCount > 0 && (
              <Badge variant="destructive" className="h-5 px-1.5 text-xs">{pendingCount}</Badge>
            )}
          </h2>
          <p className="text-sm text-muted-foreground">
            The game verified each objective before the request was created. Approving pays the quest's rewards once.
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant={status === "pending" ? "default" : "outline"} onClick={() => setStatus("pending")}>
            Pending
          </Button>
          <Button size="sm" variant={status === "all" ? "default" : "outline"} onClick={() => setStatus("all")}>
            All
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[0, 1].map((i) => <div key={i} className="h-24 rounded-lg bg-muted/40 animate-pulse" />)}
        </div>
      ) : requests.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            <ClipboardList className="w-8 h-8 mx-auto mb-2 opacity-60" />
            {status === "pending" ? "No pending reward requests." : "No reward requests yet."}
          </CardContent>
        </Card>
      ) : (
        <div className={compact ? "space-y-3" : "grid gap-3 md:grid-cols-2"}>
          {requests.map((request) => (
            <Card key={request.id} className={request.status === "pending" ? "border-amber-500/40" : ""}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{request.quest?.title || "Quest"}</CardTitle>
                    <CardDescription>
                      {request.playerName} · {new Date(request.createdAt).toLocaleString()}
                    </CardDescription>
                  </div>
                  <Badge
                    className={
                      request.status === "pending"
                        ? "bg-amber-500/20 text-amber-400"
                        : request.status === "approved"
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-red-500/20 text-red-400"
                    }
                  >
                    {request.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">Rewards: {rewardSummary(request.quest?.rewards)}</p>
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Verification</p>
                  {request.checks.map((check, index) => (
                    <div key={index} className="flex items-start gap-2 text-xs">
                      {check.met
                        ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                        : <X className="w-3.5 h-3.5 text-red-400 mt-0.5 shrink-0" />}
                      <span className={check.met ? "text-emerald-200" : "text-red-200"}>
                        {check.label} — {check.detail}
                      </span>
                    </div>
                  ))}
                </div>
                {request.status === "pending" && (
                  <div className="space-y-2 pt-1">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700"
                        disabled={approve.isPending}
                        onClick={() => approve.mutate(request.id)}
                      >
                        <Check className="w-4 h-4 mr-1" />
                        Approve & Pay
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={reject.isPending}
                        onClick={() => reject.mutate({ id: request.id, note: rejectNote[request.id] || "" })}
                      >
                        <X className="w-4 h-4 mr-1" />
                        Decline
                      </Button>
                    </div>
                    <input
                      className="w-full rounded border border-border bg-background px-2 py-1 text-xs"
                      placeholder="Optional note to the player (why it was declined)"
                      value={rejectNote[request.id] || ""}
                      onChange={(e) => setRejectNote((prev) => ({ ...prev, [request.id]: e.target.value }))}
                    />
                  </div>
                )}
                {request.note && (
                  <p className="text-xs text-muted-foreground">Note: {request.note}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
