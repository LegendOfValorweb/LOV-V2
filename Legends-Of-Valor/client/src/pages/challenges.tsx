import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import type { Challenge } from "@shared/schema";
import { useGame } from "@/lib/game-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Swords, Package, ShoppingBag, LogOut, Calendar, Check, X, Clock, Trophy, ArrowLeft, Heart, Target, ScrollText, ArrowLeftRight, Map, Skull } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import CombatUI from "@/components/combat-ui";
import ChallengeDiscovery from "@/components/challenge-discovery";

interface ChallengeWithNames extends Challenge {
  challengerName: string;
  challengedName: string;
  winnerName: string | null;
  challengerOnline: boolean;
  challengedOnline: boolean;
}

interface ChallengePlayer {
  id: string;
  username: string;
  rank: string;
  race: string | null;
  wins: number;
  losses: number;
  isOnline: boolean;
  power?: number;
  pvpWins?: number;
  pvpLosses?: number;
  // Rivals carry a challenge style so encounters read like distinct players.
  isNpc?: boolean;
  npcStyle?: string | null;
  npcTitle?: string | null;
  npcTaunt?: string | null;
}

export default function Challenges() {
  const [, navigate] = useLocation();
  const { account, logout } = useGame();
  const { toast } = useToast();
  const [challengeDialogOpen, setChallengeDialogOpen] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);

  const { data: challenges = [], isLoading: challengesLoading } = useQuery<ChallengeWithNames[]>({
    queryKey: ["/api/challenges", account?.id],
    queryFn: async () => {
      if (!account?.id) return [];
      const res = await fetch(`/api/challenges?accountId=${account.id}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch challenges");
      return res.json();
    },
    enabled: !!account?.id,
    // Answers and incoming duels arrive while the page is open.
    refetchInterval: 10000,
  });

  const { data: allPlayers = [] } = useQuery<ChallengePlayer[]>({
    queryKey: ["/api/players"],
  });

  const otherPlayers = useMemo(() => {
    return allPlayers.filter(p => p.id !== account?.id);
  }, [allPlayers, account?.id]);

  // Guildmates get their own tab so friends in arms are one tap away.
  const { data: myGuild } = useQuery<{ id: string; name: string; members: { accountId: string }[] } | null>({
    queryKey: ["/api/accounts", account?.id, "guild"],
    enabled: !!account?.id,
  });

  const guildMemberIds = useMemo(
    () => (myGuild?.members ?? []).map(m => m.accountId).filter(id => id !== account?.id),
    [myGuild, account?.id],
  );

  const myPower = useMemo(
    () => allPlayers.find(p => p.id === account?.id)?.power ?? 0,
    [allPlayers, account?.id],
  );

  const [bountyTarget, setBountyTarget] = useState("");
  const [bountyGold, setBountyGold] = useState(500);
  const [bountyReason, setBountyReason] = useState("");

  const { data: bounties = [], isLoading: bountiesLoading } = useQuery<any[]>({
    queryKey: ["/api/bounties"],
    queryFn: async () => {
      const res = await fetch("/api/bounties");
      if (!res.ok) throw new Error("Failed to fetch bounties");
      return res.json();
    },
  });

  const placeBountyMutation = useMutation({
    mutationFn: async (data: { accountId: string; targetUsername: string; goldReward: number; reason: string }) => {
      const res = await apiRequest("POST", "/api/bounties", data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Bounty placed!", description: `A bounty of ${bountyGold} gold has been placed.` });
      setBountyTarget(""); setBountyGold(500); setBountyReason("");
      queryClient.invalidateQueries({ queryKey: ["/api/bounties"] });
    },
    onError: (err: any) => {
      toast({ title: "Failed to place bounty", description: err?.message || "Server error", variant: "destructive" });
    },
  });

  const claimBountyMutation = useMutation({
    mutationFn: async (bountyId: string) => {
      const res = await apiRequest("POST", `/api/bounties/${bountyId}/claim`, { claimerId: account?.id });
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: "Bounty claimed!", description: `You received ${data.goldReward?.toLocaleString()} gold!` });
      queryClient.invalidateQueries({ queryKey: ["/api/bounties"] });
    },
    onError: (err: any) => {
      toast({ title: "Cannot claim bounty", description: err?.message || "Defeat the target in PvP within 24h to claim", variant: "destructive" });
    },
  });

  const cancelBountyMutation = useMutation({
    mutationFn: async (bountyId: string) => {
      const res = await apiRequest("DELETE", `/api/bounties/${bountyId}`, { accountId: account?.id });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Bounty cancelled", description: "50% of gold refunded." });
      queryClient.invalidateQueries({ queryKey: ["/api/bounties"] });
    },
    onError: () => {
      toast({ title: "Failed to cancel bounty", variant: "destructive" });
    },
  });

  const pendingReceived = challenges.filter(
    c => c.challengedId === account?.id && c.status === "pending"
  );
  const pendingSent = challenges.filter(
    c => c.challengerId === account?.id && c.status === "pending"
  );
  const activeChallenges = challenges.filter(c => c.status === "accepted");
  const completedChallenges = challenges.filter(c => c.status === "completed");

  // Players already waiting on an answer are shown as Pending, not re-challenged.
  const pendingOpponentIds = useMemo(() => {
    const ids = new Set<string>();
    challenges.filter(c => c.status === "pending").forEach(c => {
      if (c.challengerId === account?.id) ids.add(c.challengedId);
      else if (c.challengedId === account?.id) ids.add(c.challengerId);
    });
    return Array.from(ids);
  }, [challenges, account?.id]);

  // Past opponents, newest first, for the Recent tab and rematches.
  const recentOpponentIds = useMemo(() => {
    const seen: string[] = [];
    [...challenges]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .forEach(c => {
        const opponent = c.challengerId === account?.id ? c.challengedId : c.challengerId;
        if (opponent && opponent !== account?.id && !seen.includes(opponent)) {
          seen.push(opponent);
        }
      });
    return seen.slice(0, 12);
  }, [challenges, account?.id]);

  const handleChallenge = async (targetId: string) => {
    if (!account || sendingId) return;

    setSendingId(targetId);
    try {
      await apiRequest("POST", "/api/challenges", {
        challengerId: account.id,
        challengedId: targetId,
      });

      toast({
        title: "Challenge Sent!",
        description: "It stays pending if you leave — check back in Pending Challenges.",
      });

      queryClient.invalidateQueries({ queryKey: ["/api/challenges", account.id] });
    } catch (error: any) {
      let description = "Could not send the challenge.";
      const raw = String(error?.message ?? "");
      try {
        description = JSON.parse(raw.slice(raw.indexOf("{"))).error ?? description;
      } catch {}
      toast({
        title: "Challenge failed",
        description,
        variant: "destructive",
      });
      // A rejected duplicate still means the offer exists — refresh the lists.
      queryClient.invalidateQueries({ queryKey: ["/api/challenges", account.id] });
    } finally {
      setSendingId(null);
    }
  };

  const handleAccept = async (challengeId: string) => {
    if (!account) return;
    try {
      await apiRequest("PATCH", `/api/challenges/${challengeId}/accept`);

      toast({
        title: "Challenge Accepted!",
        description: "The challenge has been accepted. Awaiting admin to select winner.",
      });

      queryClient.invalidateQueries({ queryKey: ["/api/challenges", account.id] });
    } catch (error) {
      toast({
        title: "Failed to accept",
        description: "Could not accept the challenge.",
        variant: "destructive",
      });
    }
  };

  const handleDecline = async (challengeId: string) => {
    if (!account) return;
    try {
      await apiRequest("PATCH", `/api/challenges/${challengeId}/decline`);

      toast({
        title: "Challenge Declined",
        description: "You have declined the challenge.",
      });

      queryClient.invalidateQueries({ queryKey: ["/api/challenges", account.id] });
    } catch (error) {
      toast({
        title: "Failed to decline",
        description: "Could not decline the challenge.",
        variant: "destructive",
      });
    }
  };

  const handleCancel = async (challengeId: string) => {
    if (!account) return;
    try {
      await apiRequest("PATCH", `/api/challenges/${challengeId}/cancel`);

      toast({
        title: "Challenge Cancelled",
        description: "Your challenge has been cancelled.",
      });

      queryClient.invalidateQueries({ queryKey: ["/api/challenges", account.id] });
    } catch (error) {
      toast({
        title: "Failed to cancel",
        description: "Could not cancel the challenge.",
        variant: "destructive",
      });
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  if (!account || account.role !== "player" && account.role !== "admin") {
    navigate("/");
    return null;
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case "accepted":
        return <Badge className="bg-yellow-600"><Swords className="w-3 h-3 mr-1" />In Progress</Badge>;
      case "completed":
        return <Badge className="bg-green-600"><Trophy className="w-3 h-3 mr-1" />Completed</Badge>;
      case "declined":
        return <Badge variant="destructive"><X className="w-3 h-3 mr-1" />Declined</Badge>;
      case "cancelled":
        return <Badge variant="outline"><X className="w-3 h-3 mr-1" />Cancelled</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="h-full bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate("/shop")}
                data-testid="button-back"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <h1 className="font-serif text-xl font-bold text-foreground" data-testid="text-challenges-title">
                Challenges
              </h1>
              <div className="hidden sm:flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/world-map")}
                  data-testid="button-nav-world-map"
                >
                  <Map className="w-4 h-4 mr-2" />
                  World Map
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/shop")}
                  data-testid="button-nav-shop"
                >
                  <ShoppingBag className="w-4 h-4 mr-2" />
                  Shop
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/inventory")}
                  data-testid="button-nav-inventory"
                >
                  <Package className="w-4 h-4 mr-2" />
                  Inventory
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/events")}
                  data-testid="button-nav-events"
                >
                  <Calendar className="w-4 h-4 mr-2" />
                  Events
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/npc-battle")}
                  data-testid="button-nav-npc"
                >
                  <Target className="w-4 h-4 mr-2" />
                  NPC Tower
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/quests")}
                  data-testid="button-nav-quests"
                >
                  <ScrollText className="w-4 h-4 mr-2" />
                  Quests
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/leaderboard")}
                  data-testid="button-nav-leaderboard"
                >
                  <Trophy className="w-4 h-4 mr-2" />
                  Leaderboard
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/guild")}
                  data-testid="button-nav-guild"
                >
                  <Target className="w-4 h-4 mr-2" />
                  Guild
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/trading")}
                  data-testid="link-trading"
                >
                  <ArrowLeftRight className="w-4 h-4 mr-2" />
                  Trade
                </Button>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">W: {account.pvpWins ?? 0}</span>
                <span className="text-muted-foreground">L: {account.pvpLosses ?? 0}</span>
              </div>
              <Dialog open={challengeDialogOpen} onOpenChange={setChallengeDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" data-testid="button-new-challenge">
                    <Swords className="w-4 h-4 mr-2" />
                    New Challenge
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg w-[calc(100vw-1.5rem)]">
                  <DialogHeader>
                    <DialogTitle>Find an Opponent</DialogTitle>
                  </DialogHeader>
                  {otherPlayers.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">No other players available</p>
                  ) : (
                    <ChallengeDiscovery
                      players={otherPlayers}
                      myPower={myPower}
                      recentIds={recentOpponentIds}
                      guildMemberIds={guildMemberIds}
                      pendingIds={pendingOpponentIds}
                      sendingId={sendingId}
                      onChallenge={handleChallenge}
                    />
                  )}
                </DialogContent>
              </Dialog>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                data-testid="button-logout"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
          <div className="flex sm:hidden items-center gap-2 mt-3 overflow-x-auto pb-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/shop")}>
              <ShoppingBag className="w-4 h-4 mr-1" />Shop
            </Button>
            <Button variant="ghost" size="sm" onClick={() => navigate("/inventory")}>
              <Package className="w-4 h-4 mr-1" />Inventory
            </Button>
            <Button variant="ghost" size="sm" onClick={() => navigate("/pets")}>
              <Heart className="w-4 h-4 mr-1" />Pets
            </Button>
            <Button variant="ghost" size="sm" onClick={() => navigate("/events")}>
              <Calendar className="w-4 h-4 mr-1" />Events
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        {challengesLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading challenges...</p>
          </div>
        ) : (
          <>
            {pendingReceived.length > 0 && (
              <section>
                <h2 className="font-serif text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                  <Swords className="w-5 h-5 text-primary" />
                  Incoming Challenges ({pendingReceived.length})
                </h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {pendingReceived.map((challenge) => (
                    <Card key={challenge.id} className="border-primary/50">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${challenge.challengerOnline ? 'bg-green-500' : 'bg-muted-foreground/50'}`} />
                            <span className="truncate">{challenge.challengerName}</span>
                          </div>
                          {getStatusBadge(challenge.status)}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground mb-4">
                          Challenged you on {new Date(challenge.createdAt).toLocaleDateString()}
                        </p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleAccept(challenge.id)}
                            data-testid={`button-accept-${challenge.id}`}
                          >
                            <Check className="w-4 h-4 mr-1" />
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDecline(challenge.id)}
                            data-testid={`button-decline-${challenge.id}`}
                          >
                            <X className="w-4 h-4 mr-1" />
                            Decline
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {pendingSent.length > 0 && (
              <section>
                <h2 className="font-serif text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-muted-foreground" />
                  Pending Challenges — Sent ({pendingSent.length})
                </h2>
                <p className="text-xs text-muted-foreground -mt-2 mb-3">
                  Offers wait here even if you leave the screen.
                </p>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {pendingSent.map((challenge) => (
                    <Card key={challenge.id}>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${challenge.challengedOnline ? 'bg-green-500' : 'bg-muted-foreground/50'}`} />
                            <span className="truncate">{challenge.challengedName}</span>
                          </div>
                          {getStatusBadge(challenge.status)}
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground mb-4">
                          Waiting for response...
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleCancel(challenge.id)}
                          data-testid={`button-cancel-${challenge.id}`}
                        >
                          <X className="w-4 h-4 mr-1" />
                          Cancel
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {activeChallenges.length > 0 && (
              <section>
                <h2 className="font-serif text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                  <Swords className="w-5 h-5 text-yellow-500" />
                  Active Challenges ({activeChallenges.length})
                </h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {activeChallenges.map((challenge) => {
                    const isChallenger = challenge.challengerId === account.id;
                    const opponent = isChallenger ? challenge.challengedName : challenge.challengerName;
                    return (
                      <CombatUI
                        key={challenge.id}
                        challengeId={challenge.id}
                        currentPlayerId={account.id}
                        challengerName={challenge.challengerName}
                        challengedName={challenge.challengedName}
                        onCombatEnd={() => {
                          queryClient.invalidateQueries({ queryKey: ["/api/challenges", account.id] });
                        }}
                      />
                    );
                  })}
                </div>
              </section>
            )}

            {completedChallenges.length > 0 && (
              <section>
                <h2 className="font-serif text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-green-500" />
                  Completed Challenges ({completedChallenges.length})
                </h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {completedChallenges.map((challenge) => {
                    const isWinner = challenge.winnerId === account.id;
                    const opponent = challenge.challengerId === account.id
                      ? challenge.challengedName
                      : challenge.challengerName;
                    const opponentId = challenge.challengerId === account.id
                      ? challenge.challengedId
                      : challenge.challengerId;
                    const rematchPending = pendingOpponentIds.includes(opponentId);
                    return (
                      <Card key={challenge.id} className={isWinner ? "border-green-500/50" : "border-red-500/50"}>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex items-center justify-between gap-2">
                            <span className="truncate">vs {opponent}</span>
                            <Badge className={isWinner ? "bg-green-600" : "bg-red-600"}>
                              {isWinner ? "Won" : "Lost"}
                            </Badge>
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground">
                            Winner: {challenge.winnerName}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Completed: {challenge.completedAt ? new Date(challenge.completedAt).toLocaleDateString() : "N/A"}
                          </p>
                          <Button
                            size="sm"
                            variant="outline"
                            className="mt-3"
                            onClick={() => handleChallenge(opponentId)}
                            disabled={rematchPending || sendingId === opponentId}
                            data-testid={`button-rematch-${challenge.id}`}
                          >
                            <Swords className="w-4 h-4 mr-1" />
                            {rematchPending ? "Pending" : "Rematch"}
                          </Button>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </section>
            )}

            {challenges.length === 0 && (
              <div className="text-center py-12">
                <Swords className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-serif text-lg font-bold text-foreground mb-2">No Challenges Yet</h3>
                <p className="text-muted-foreground mb-4">
                  Challenge other players to compete and earn wins!
                </p>
                <Button onClick={() => setChallengeDialogOpen(true)} data-testid="button-first-challenge">
                  <Swords className="w-4 h-4 mr-2" />
                  Send Your First Challenge
                </Button>
              </div>
            )}
          </>
        )}

        <section className="mt-8">
          <h2 className="font-serif text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            <Skull className="w-5 h-5 text-red-400" />
            Player Bounties
          </h2>

          <Card className="mb-6 border-amber-500/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Place a Bounty</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Target Username</label>
                  <Input
                    placeholder="Player name..."
                    value={bountyTarget}
                    onChange={e => setBountyTarget(e.target.value)}
                    data-testid="input-bounty-target"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Gold Reward (min 500)</label>
                  <Input
                    type="number"
                    min={500}
                    value={bountyGold}
                    onChange={e => setBountyGold(parseInt(e.target.value) || 500)}
                    data-testid="input-bounty-gold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Reason (optional)</label>
                  <Input
                    placeholder="Why..."
                    value={bountyReason}
                    onChange={e => setBountyReason(e.target.value)}
                    data-testid="input-bounty-reason"
                  />
                </div>
              </div>
              <Button
                onClick={() => {
                  if (!account) return;
                  placeBountyMutation.mutate({ accountId: account.id, targetUsername: bountyTarget, goldReward: bountyGold, reason: bountyReason });
                }}
                disabled={!bountyTarget || bountyGold < 500 || placeBountyMutation.isPending}
                data-testid="button-place-bounty"
              >
                <Skull className="w-4 h-4 mr-2" />
                Place Bounty
              </Button>
            </CardContent>
          </Card>

          {bountiesLoading ? (
            <p className="text-muted-foreground">Loading bounties...</p>
          ) : bounties.length === 0 ? (
            <p className="text-muted-foreground text-center py-6">No active bounties. Be the first to place one!</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {bounties.map((b: any) => {
                const isOwn = b.placedBy === account?.id;
                const timeLeft = Math.max(0, new Date(b.expiresAt).getTime() - Date.now());
                const daysLeft = Math.floor(timeLeft / 86400000);
                return (
                  <Card key={b.id} className="border-red-500/30">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center justify-between">
                        <span>🎯 {b.targetName}</span>
                        <Badge variant="destructive">{b.goldReward.toLocaleString()} gold</Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-xs space-y-2">
                      <p className="text-muted-foreground">Placed by: {b.placedByName}</p>
                      {b.reason && <p className="italic text-muted-foreground">"{b.reason}"</p>}
                      <p className="text-amber-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {daysLeft}d remaining
                      </p>
                      <div className="flex gap-2">
                        {!isOwn && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 text-amber-400 border-amber-500/50"
                            onClick={() => claimBountyMutation.mutate(b.id)}
                            disabled={claimBountyMutation.isPending}
                            data-testid={`button-claim-bounty-${b.id}`}
                          >
                            Claim
                          </Button>
                        )}
                        {isOwn && (
                          <Button
                            size="sm"
                            variant="destructive"
                            className="flex-1"
                            onClick={() => cancelBountyMutation.mutate(b.id)}
                            disabled={cancelBountyMutation.isPending}
                            data-testid={`button-cancel-bounty-${b.id}`}
                          >
                            Cancel (50% refund)
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
