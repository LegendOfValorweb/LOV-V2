import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CalendarClock, ChevronRight, Crown, Target } from "lucide-react";
import { playerRanks } from "@shared/schema";
import { RANK_FLOOR_REQUIRED, RANK_WINS_REQUIRED, starRankUpCostForRank, type StarRankUpCost } from "@shared/balance";

interface MilestoneAccount {
  rank: string;
  wins: number;
  npcFloor: number;
  npcLevel: number;
  gold?: number | null;
  craftingMats?: number | null;
  runes?: number | null;
  soulShards?: number | null;
  mysticShards?: number | null;
}

const STAR_COST_LABELS: Record<keyof StarRankUpCost, string> = {
  gold: "Gold",
  craftingMats: "Mats",
  runes: "Runes",
  soulShards: "Soul Shards",
  mysticShards: "Mystic Shards",
};

/**
 * The one goal a player is closest to: the next rank, with what it still takes
 * and the tower run that gets them there. Shown on the home screen so returning
 * players immediately know what to work toward.
 */
export function NextMilestoneCard({ account, onGo }: { account: MilestoneAccount; onGo: (route: string) => void }) {
  const rankIndex = Math.max(0, playerRanks.indexOf(account.rank as any));
  const nextIndex = rankIndex + 1;
  const maxed = nextIndex >= playerRanks.length;

  const winsTarget = maxed ? (RANK_WINS_REQUIRED[rankIndex] ?? 0) : RANK_WINS_REQUIRED[nextIndex];
  const winsBase = RANK_WINS_REQUIRED[rankIndex] ?? 0;
  const wins = account.wins || 0;
  const winsNeeded = maxed ? 0 : Math.max(0, winsTarget - wins);
  const floorTarget = maxed ? 0 : RANK_FLOOR_REQUIRED[nextIndex];
  const floorNeeded = maxed ? 0 : Math.max(0, floorTarget - (account.npcFloor || 1));
  const nextCost = maxed ? null : starRankUpCostForRank(playerRanks[nextIndex] as string);
  const progress = maxed
    ? 100
    : Math.min(100, Math.max(0, ((wins - winsBase) / Math.max(1, winsTarget - winsBase)) * 100));

  return (
    <div className="flex-shrink-0 mb-3 rounded-xl border border-violet-500/40 bg-gradient-to-br from-violet-950/70 to-gray-900/85 backdrop-blur-sm px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Crown className="w-4 h-4 text-violet-300 shrink-0" />
          <span className="font-serif text-sm font-bold text-violet-200 truncate">
            {maxed ? "Highest rank reached" : `Next rank: ${playerRanks[nextIndex]}`}
          </span>
        </div>
        <Badge variant="outline" className="text-[10px] border-violet-400/50 text-violet-200 shrink-0">
          {account.rank}
        </Badge>
      </div>

      {!maxed && (
        <>
          <Progress value={progress} className="h-1.5 mt-2" />
          <div className="flex items-center justify-between mt-1.5 text-[10px] text-muted-foreground">
            <span className="truncate">
              {winsNeeded > 0 ? `${winsNeeded.toLocaleString()} more wins` : "Wins complete"}
              {floorNeeded > 0 ? ` · reach floor ${floorTarget}` : " · floor ready"}
            </span>
            <span className="text-violet-300/90 shrink-0">{wins.toLocaleString()}/{winsTarget.toLocaleString()}</span>
          </div>
          {nextCost && (
            <>
              <div className="mt-1.5 text-[10px] font-medium text-amber-300/80">Ascension materials</div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px]">
                {(Object.keys(nextCost) as (keyof StarRankUpCost)[]).map((key) => {
                  const have = account[key] ?? 0;
                  const need = nextCost[key];
                  return (
                    <span key={key} className={have >= need ? "text-emerald-300/90" : "text-red-300/90"}>
                      {STAR_COST_LABELS[key]} {Math.min(have, need).toLocaleString()}/{need.toLocaleString()}
                    </span>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}

      <button
        onClick={() => onGo("/npc-battle")}
        className="mt-1.5 flex w-full items-center justify-between rounded-lg bg-white/5 px-2 py-1 text-[10px] text-violet-200 hover:bg-white/10"
      >
        <span className="flex items-center gap-1">
          <Target className="w-3 h-3" /> Mystic Tower · Floor {account.npcFloor || 1} · Level {account.npcLevel || 1}
        </span>
        <ChevronRight className="w-3 h-3" />
      </button>
    </div>
  );
}

interface BoardQuest {
  title: string;
  cadence: "daily" | "weekly";
  cadenceEndsAt?: string;
  rewards?: { gold?: number };
}

interface ActiveQuest {
  title: string;
}

function formatCountdown(iso?: string): string {
  if (!iso) return "";
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "resetting";
  const hours = Math.floor(ms / 3600000);
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
  if (hours >= 1) return `${hours}h ${Math.floor((ms % 3600000) / 60000)}m`;
  return `${Math.max(1, Math.floor(ms / 60000))}m`;
}

/**
 * Today's rotating objectives at a glance: how many daily/weekly quests are
 * still open, what the next one pays, and how long until the reset.
 */
export function DailyObjectivesCard({ accountId, onGo }: { accountId: string; onGo: (route: string) => void }) {
  const { data: board } = useQuery<{ quests: BoardQuest[] }>({
    queryKey: ["/api/pcg/quest-board", accountId],
    queryFn: async () => {
      const res = await fetch(`/api/pcg/quest-board?accountId=${accountId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load quest board");
      return res.json();
    },
    enabled: !!accountId,
    staleTime: 60000,
  });

  const { data: activeData } = useQuery<{ quests: ActiveQuest[] }>({
    queryKey: ["/api/pcg/quests/active", accountId],
    queryFn: async () => {
      const res = await fetch(`/api/pcg/quests/active?accountId=${accountId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load active quests");
      return res.json();
    },
    enabled: !!accountId,
    staleTime: 60000,
  });

  const boardQuests = board?.quests ?? [];
  const takenTitles = new Set((activeData?.quests ?? []).map(q => q.title));

  const daily = boardQuests.filter(q => q.cadence === "daily");
  const weekly = boardQuests.filter(q => q.cadence === "weekly");
  const dailyOpen = daily.filter(q => !takenTitles.has(q.title));
  const weeklyOpen = weekly.filter(q => !takenTitles.has(q.title));

  if (daily.length === 0) return null;

  const next = dailyOpen[0] ?? weeklyOpen[0];
  const nextIsDaily = dailyOpen.length > 0;

  return (
    <div className="flex-shrink-0 mb-3 rounded-xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/70 to-gray-900/85 backdrop-blur-sm px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <CalendarClock className="w-4 h-4 text-emerald-300 shrink-0" />
          <span className="font-serif text-sm font-bold text-emerald-200 truncate">Daily Objectives</span>
        </div>
        <span className="text-[10px] text-emerald-300/80 shrink-0">
          {formatCountdown(nextIsDaily ? daily[0]?.cadenceEndsAt : weekly[0]?.cadenceEndsAt)} left
        </span>
      </div>

      <div className="flex items-center gap-2 mt-1.5">
        <Badge variant="outline" className="text-[10px] border-emerald-400/50 text-emerald-200">
          Daily {daily.length - dailyOpen.length}/{daily.length}
        </Badge>
        <Badge variant="outline" className="text-[10px] border-emerald-400/50 text-emerald-200">
          Weekly {weekly.length - weeklyOpen.length}/{weekly.length}
        </Badge>
      </div>

      {next ? (
        <button
          onClick={() => onGo("/quest-board")}
          className="mt-1.5 flex w-full items-center justify-between rounded-lg bg-white/5 px-2 py-1 text-[10px] text-emerald-200 hover:bg-white/10"
        >
          <span className="truncate">
            Next: {next.title}
            {next.rewards?.gold ? ` · +${next.rewards.gold.toLocaleString()}g` : ""}
          </span>
          <ChevronRight className="w-3 h-3 shrink-0" />
        </button>
      ) : (
        <p className="mt-1.5 text-[10px] text-emerald-300/80">All objectives taken — new ones at the reset.</p>
      )}
    </div>
  );
}
