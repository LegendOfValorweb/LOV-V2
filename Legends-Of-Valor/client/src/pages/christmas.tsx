import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useGame } from "@/lib/game-context";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft, Check, Coins, Gift, Lock, Map, PartyPopper, Snowflake,
  Sparkles, Swords, Trophy,
} from "lucide-react";
import type { QuestRewards } from "@shared/schema";

type Milestone = {
  id: number;
  snowflakes: number;
  title: string;
  rewards: QuestRewards;
  claimed: boolean;
};

type ChristmasStatus = {
  eventId: string;
  name: string;
  active: boolean;
  startsAt: string;
  endsAt: string;
  boss: { name: string; level: number; hp: number; maxHp: number };
  milestones: Milestone[];
  player: {
    score: number;
    giftsOpened: number;
    bossDamage: number;
    claimedTiers: number[];
    cooldowns: { collect: number; throw: number; gift: number };
  } | null;
  leaderboard: { username: string; score: number; bossDamage: number }[];
};

type Floater = { id: number; text: string; tone: string };

const rewardLabels = (rewards: QuestRewards) =>
  Object.entries(rewards)
    .filter(([, value]) => !!value)
    .map(([key, value]) => `${value!.toLocaleString()} ${key.replace(/([A-Z])/g, " $1").toLowerCase()}`)
    .join(" · ");

export default function Christmas() {
  const [, navigate] = useLocation();
  const { account, refetchAccount, isLoading: isAccountLoading } = useGame();
  const { toast } = useToast();

  const [busy, setBusy] = useState<string | null>(null);
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [cooldownEnds, setCooldownEnds] = useState({ collect: 0, throw: 0, gift: 0 });
  const [now, setNow] = useState(Date.now());

  const { data, isLoading } = useQuery<ChristmasStatus>({
    queryKey: ["/api/christmas/status", account?.id],
    queryFn: async () => {
      const res = await fetch(`/api/christmas/status?accountId=${account?.id}`);
      if (!res.ok) throw new Error("Failed to load the Winter Festival");
      return res.json();
    },
    enabled: !!account?.id,
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (!data?.player) return;
    const t = Date.now();
    setCooldownEnds((prev) => ({
      collect: Math.max(prev.collect, t + data.player!.cooldowns.collect * 1000),
      throw: Math.max(prev.throw, t + data.player!.cooldowns.throw * 1000),
      gift: Math.max(prev.gift, t + data.player!.cooldowns.gift * 1000),
    }));
  }, [data]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);

  const pushFloater = (text: string, tone = "text-sky-300") => {
    const id = Date.now() + Math.random();
    setFloaters((prev) => [...prev.slice(-4), { id, text, tone }]);
    setTimeout(() => setFloaters((prev) => prev.filter((f) => f.id !== id)), 1400);
  };

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/christmas/status", account?.id] });
    refetchAccount();
  };

  const cooldownLeft = (key: keyof typeof cooldownEnds) =>
    Math.max(0, Math.ceil((cooldownEnds[key] - now) / 1000));

  const doAction = async (kind: "collect" | "throw" | "gift") => {
    if (!account || busy) return;
    setBusy(kind);
    try {
      const res = await apiRequest("POST", `/api/christmas/${kind}`, { accountId: account.id });
      const body = await res.json();

      if (kind === "collect") {
        pushFloater(`+${body.snowflakes} ❄️`, body.golden ? "text-amber-300" : "text-sky-300");
        setCooldownEnds((prev) => ({ ...prev, collect: Date.now() + (body.cooldown || 5) * 1000 }));
        if (body.golden) toast({ title: "Golden Snowflake!", description: `You caught ${body.snowflakes} snowflakes!` });
        if (body.bonusGold) toast({ title: "Bonus gold", description: `+${body.bonusGold} gold` });
      } else if (kind === "throw") {
        pushFloater(`-${body.damage.toLocaleString()} HP${body.crit ? " CRIT!" : ""}`, body.crit ? "text-amber-300" : "text-red-300");
        setCooldownEnds((prev) => ({ ...prev, throw: Date.now() + (body.cooldown || 15) * 1000 }));
        if (body.bossKilled) {
          toast({
            title: "Krampus defeated!",
            description: `Level ${body.boss.level} Krampus rises. Slayer rewards: ${rewardLabels(body.rewards) || "snowflakes"}.`,
          });
        }
      } else {
        const gift = body.gift;
        pushFloater(`🎁 ${gift.label}`, "text-emerald-300");
        setCooldownEnds((prev) => ({ ...prev, gift: Date.now() + (body.cooldown || 43_200) * 1000 }));
        toast({
          title: gift.label,
          description: [rewardLabels(gift.rewards), gift.snowflakes ? `${gift.snowflakes} snowflakes` : ""]
            .filter(Boolean)
            .join(" · ") || "A festive surprise!",
        });
      }
      refresh();
    } catch (error: any) {
      const message = error?.message?.includes("429")
        ? "Still on cooldown — wait a moment."
        : error?.message?.replace(/^\d+:\s*/, "") || "Something went wrong";
      toast({ title: "Try again", description: message, variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  const claimMilestone = async (milestone: Milestone) => {
    if (!account || busy) return;
    setBusy(`claim-${milestone.id}`);
    try {
      await apiRequest("POST", "/api/christmas/claim", { accountId: account.id, tierId: milestone.id });
      toast({ title: `${milestone.title} claimed!`, description: rewardLabels(milestone.rewards) });
      refresh();
    } catch {
      toast({ title: "Could not claim", variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  const setEventActive = async (action: "start" | "end") => {
    setBusy(`event-${action}`);
    try {
      await apiRequest("POST", `/api/admin/christmas/${action}`);
      toast({ title: action === "start" ? "Winter Festival started" : "Winter Festival ended" });
      refresh();
    } catch {
      toast({ title: "Action failed", variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  // The player profile loads asynchronously: wait for it before deciding the
  // visitor is signed out, otherwise opening the event bounces straight home.
  if (isAccountLoading) return null;
  if (!account) {
    navigate("/");
    return null;
  }

  const score = data?.player?.score ?? 0;
  const boss = data?.boss;
  const bossPercent = boss && boss.maxHp > 0 ? Math.max(0, (boss.hp / boss.maxHp) * 100) : 0;

  return (
    <div className="game-page-scroll bg-gradient-to-b from-sky-950 via-slate-950 to-slate-950 min-h-screen">
      <header className="sticky top-0 z-50 border-b border-sky-500/20 bg-slate-950/85 backdrop-blur">
        <div className="container mx-auto flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <Button variant="ghost" size="icon" onClick={() => navigate("/world-map")} data-testid="button-back">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="font-serif text-lg font-bold text-sky-100 truncate">🎄 Winter Festival</h1>
          </div>
          <Badge className="bg-sky-500/20 text-sky-200 border border-sky-400/40 shrink-0" data-testid="badge-snowflakes">
            <Snowflake className="w-3.5 h-3.5 mr-1" />
            {score.toLocaleString()}
          </Badge>
        </div>
      </header>

      <main className="container mx-auto max-w-3xl px-4 py-6 space-y-5">
        {isLoading || !data ? (
          <div className="text-center py-16 text-sky-200/70">Summoning the winter winds...</div>
        ) : !data.active ? (
          <Card className="bg-slate-900/70 border-sky-500/20">
            <CardContent className="py-12 text-center space-y-3">
              <Snowflake className="w-12 h-12 mx-auto text-sky-300/60" />
              <p className="text-sky-100 font-serif text-lg">The Winter Festival has ended.</p>
              <p className="text-sm text-sky-200/60">An admin can start it again from the admin panel.</p>
              <Button variant="outline" onClick={() => navigate("/world-map")}>
                <Map className="w-4 h-4 mr-2" /> Back to the map
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Krampus boss */}
            <Card className="relative overflow-hidden border-sky-400/30 bg-gradient-to-br from-sky-900/80 via-blue-950/80 to-slate-900/90">
              <div className="pointer-events-none absolute -right-6 -top-6 text-8xl opacity-20 select-none">👹</div>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-sky-100 font-serif">
                  <span className="flex items-center gap-2">
                    <Swords className="w-5 h-5 text-red-400" />
                    {boss?.name || "Krampus"} <span className="text-sm text-sky-300/70">Lv.{boss?.level}</span>
                  </span>
                  <span className="text-xs text-sky-300/70">Server boss</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs text-sky-200/70 mb-1">
                    <span>HP</span>
                    <span>{(boss?.hp || 0).toLocaleString()} / {(boss?.maxHp || 0).toLocaleString()}</span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-red-500 to-rose-400 transition-all duration-500" style={{ width: `${bossPercent}%` }} />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    className="flex-1 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold"
                    onClick={() => doAction("throw")}
                    disabled={busy === "throw" || cooldownLeft("throw") > 0}
                    data-testid="button-throw-snowball"
                  >
                    <Snowflake className="w-4 h-4 mr-2" />
                    {cooldownLeft("throw") > 0 ? `Snowball in ${cooldownLeft("throw")}s` : "Throw Snowball"}
                  </Button>
                  <div className="text-right text-xs text-sky-300/70 w-24 shrink-0">
                    <div>Your damage</div>
                    <div className="font-bold text-sky-200">{(data.player?.bossDamage || 0).toLocaleString()}</div>
                  </div>
                </div>
                <p className="text-[11px] text-sky-300/60">
                  Every snowball chips the boss for the whole server. The final hit earns slayer rewards and raises Krampus a level.
                </p>
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Card className="border-sky-400/20 bg-slate-900/70 relative overflow-hidden">
                <div className="pointer-events-none absolute right-2 bottom-0 text-6xl opacity-10 select-none">❄️</div>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sky-100 font-semibold">
                    <Snowflake className="w-5 h-5 text-sky-300" /> Catch Snowflakes
                  </div>
                  <p className="text-xs text-sky-200/60">1–3 snowflakes each catch. Golden flakes are worth 10 extra.</p>
                  <Button
                    className="w-full"
                    variant="secondary"
                    onClick={() => doAction("collect")}
                    disabled={busy === "collect" || cooldownLeft("collect") > 0}
                    data-testid="button-catch-snowflake"
                  >
                    {cooldownLeft("collect") > 0 ? `Ready in ${cooldownLeft("collect")}s` : "Catch a Snowflake"}
                  </Button>
                </CardContent>
              </Card>

              <Card className="border-emerald-400/20 bg-slate-900/70 relative overflow-hidden">
                <div className="pointer-events-none absolute right-2 bottom-0 text-6xl opacity-10 select-none">🎁</div>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-100 font-semibold">
                    <Gift className="w-5 h-5 text-emerald-300" /> Daily Gift
                  </div>
                  <p className="text-xs text-emerald-200/60">A weighted festive gift every 12 hours. Legendary gifts exist.</p>
                  <Button
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white"
                    onClick={() => doAction("gift")}
                    disabled={busy === "gift" || cooldownLeft("gift") > 0}
                    data-testid="button-open-gift"
                  >
                    {cooldownLeft("gift") > 0
                      ? `Next gift in ${Math.ceil(cooldownLeft("gift") / 3600)}h`
                      : "Open Gift"}
                  </Button>
                </CardContent>
              </Card>
            </div>

            {floaters.length > 0 && (
              <div className="pointer-events-none fixed left-1/2 top-24 z-[80] -translate-x-1/2 space-y-1 text-center">
                {floaters.map((f) => (
                  <div key={f.id} className={`font-bold text-lg animate-pulse ${f.tone}`}>{f.text}</div>
                ))}
              </div>
            )}

            {/* Milestones */}
            <Card className="border-sky-400/20 bg-slate-900/70">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sky-100 font-serif text-base">
                  <PartyPopper className="w-5 h-5 text-amber-300" /> Snowflake Rewards
                  <span className="ml-auto text-xs font-normal text-sky-300/70">{score.toLocaleString()} ❄️</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {data.milestones.map((milestone) => {
                  const unlocked = score >= milestone.snowflakes;
                  return (
                    <div
                      key={milestone.id}
                      className={`flex items-center gap-3 rounded-lg border p-2.5 ${
                        milestone.claimed
                          ? "border-emerald-500/30 bg-emerald-500/5"
                          : unlocked
                            ? "border-amber-400/40 bg-amber-500/10"
                            : "border-slate-700 bg-slate-800/40"
                      }`}
                      data-testid={`milestone-${milestone.id}`}
                    >
                      <div className="text-xl">{milestone.claimed ? "✅" : unlocked ? "🎁" : "🔒"}</div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-sky-100">{milestone.title}</div>
                        <div className="text-[11px] text-sky-300/60">
                          {milestone.snowflakes} ❄️ · {rewardLabels(milestone.rewards)}
                        </div>
                      </div>
                      {milestone.claimed ? (
                        <Badge variant="outline" className="text-emerald-300 border-emerald-500/40 shrink-0">
                          <Check className="w-3 h-3 mr-1" /> Claimed
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          disabled={!unlocked || busy === `claim-${milestone.id}`}
                          onClick={() => claimMilestone(milestone)}
                          className="shrink-0"
                          data-testid={`button-claim-${milestone.id}`}
                        >
                          {unlocked ? "Claim" : <Lock className="w-3.5 h-3.5" />}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Leaderboard */}
            <Card className="border-sky-400/20 bg-slate-900/70">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sky-100 font-serif text-base">
                  <Trophy className="w-5 h-5 text-amber-300" /> Snowflake Leaders
                </CardTitle>
              </CardHeader>
              <CardContent>
                {data.leaderboard.length === 0 ? (
                  <p className="text-sm text-sky-300/60 text-center py-4">No one has caught a snowflake yet — be the first!</p>
                ) : (
                  <div className="space-y-1.5">
                    {data.leaderboard.map((row, i) => (
                      <div key={row.username} className="flex items-center gap-2 text-sm">
                        <span className={`w-5 text-right font-bold ${i === 0 ? "text-amber-300" : "text-sky-300/60"}`}>{i + 1}</span>
                        <span className="flex-1 truncate text-sky-100">{row.username}</span>
                        <span className="text-sky-300/70 text-xs">{row.bossDamage.toLocaleString()} dmg</span>
                        <span className="font-bold text-sky-200">{row.score.toLocaleString()} ❄️</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex flex-wrap gap-2 justify-center pt-1">
              <Button variant="outline" onClick={() => navigate("/quests")}>
                <Sparkles className="w-4 h-4 mr-2" /> Quests
              </Button>
              <Button variant="outline" onClick={() => navigate("/world-map")}>
                <Map className="w-4 h-4 mr-2" /> World Map
              </Button>
              <Button variant="outline" onClick={() => navigate("/leaderboard")}>
                <Coins className="w-4 h-4 mr-2" /> Leaderboard
              </Button>
            </div>

            {account.role === "admin" && (
              <Card className="border-amber-400/30 bg-amber-500/5">
                <CardContent className="p-4 flex flex-wrap items-center gap-2">
                  <span className="text-sm text-amber-200 font-semibold mr-auto">Admin controls</span>
                  <Button size="sm" onClick={() => setEventActive("start")} disabled={busy === "event-start"}>
                    Start / Reset
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setEventActive("end")} disabled={busy === "event-end"}>
                    End Event
                  </Button>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </main>
    </div>
  );
}
