import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronDown, Clock, Search, Swords } from "lucide-react";

export interface DiscoveryPlayer {
  id: string;
  username: string;
  rank: string;
  race?: string | null;
  isOnline: boolean;
  power?: number;
  pvpWins?: number;
  pvpLosses?: number;
  isNpc?: boolean;
  npcTitle?: string | null;
  npcTaunt?: string | null;
}

type SortMode = "close" | "strongest" | "weakest" | "name";
type PowerGap = "any" | "close" | "nearby";

interface ChallengeDiscoveryProps {
  players: DiscoveryPlayer[];
  myPower: number;
  recentIds: string[];
  guildMemberIds: string[];
  pendingIds: string[];
  sendingId: string | null;
  onChallenge: (id: string) => void;
}

const powerGapRatio: Record<PowerGap, number | null> = {
  any: null,
  close: 0.25,
  nearby: 0.5,
};

function formatPower(power?: number) {
  return power && power > 0 ? power.toLocaleString() : "—";
}

export default function ChallengeDiscovery({
  players,
  myPower,
  recentIds,
  guildMemberIds,
  pendingIds,
  sendingId,
  onChallenge,
}: ChallengeDiscoveryProps) {
  const [tab, setTab] = useState("suggested");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("close");
  const [powerGap, setPowerGap] = useState<PowerGap>("any");
  const [includeUnavailable, setIncludeUnavailable] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const byId = useMemo(() => new Map(players.map(p => [p.id, p])), [players]);
  const pending = useMemo(() => new Set(pendingIds), [pendingIds]);
  const guildSet = useMemo(() => new Set(guildMemberIds), [guildMemberIds]);

  // Recent rivals come from challenge history, newest first.
  const recentPlayers = useMemo(
    () => recentIds.map(id => byId.get(id)).filter((p): p is DiscoveryPlayer => !!p),
    [recentIds, byId],
  );

  const suggested = useMemo(() => {
    return players
      .filter(p => p.isOnline)
      .sort((a, b) => Math.abs((a.power ?? 0) - myPower) - Math.abs((b.power ?? 0) - myPower))
      .slice(0, 8);
  }, [players, myPower]);

  const online = useMemo(() => players.filter(p => p.isOnline), [players]);
  const guildMates = useMemo(
    () => players.filter(p => guildSet.has(p.id)),
    [players, guildSet],
  );

  const visible = (list: DiscoveryPlayer[]) => {
    const q = query.trim().toLowerCase();
    const ratio = powerGapRatio[powerGap];

    let out = list.filter(p => {
      if (q && !p.username.toLowerCase().includes(q)) return false;
      if (!includeUnavailable && !p.isOnline) return false;
      if (ratio !== null && myPower > 0) {
        const gap = Math.abs((p.power ?? 0) - myPower);
        if (gap > myPower * ratio) return false;
      }
      return true;
    });

    switch (sort) {
      case "strongest":
        out = [...out].sort((a, b) => (b.power ?? 0) - (a.power ?? 0));
        break;
      case "weakest":
        out = [...out].sort((a, b) => (a.power ?? 0) - (b.power ?? 0));
        break;
      case "name":
        out = [...out].sort((a, b) => a.username.localeCompare(b.username));
        break;
      default:
        out = [...out].sort(
          (a, b) => Math.abs((a.power ?? 0) - myPower) - Math.abs((b.power ?? 0) - myPower),
        );
    }
    return out;
  };

  const renderList = (list: DiscoveryPlayer[], emptyText: string) => {
    const rows = visible(list);
    if (rows.length === 0) {
      return (
        <p className="text-sm text-muted-foreground text-center py-6" data-testid="text-no-players">
          {emptyText}
        </p>
      );
    }
    return (
      <div className="space-y-2">
        {rows.map(player => {
          const isPending = pending.has(player.id);
          const isOpen = expandedId === player.id;
          const gap = myPower > 0 && player.power ? player.power - myPower : null;
          return (
            <div
              key={player.id}
              className="rounded-lg border border-border bg-card/60"
              data-testid={`player-row-${player.id}`}
            >
              <div className="flex items-center gap-3 p-3">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : player.id)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  data-testid={`button-expand-${player.id}`}
                >
                  <span
                    className={`w-2 h-2 shrink-0 rounded-full ${player.isOnline ? "bg-green-500" : "bg-muted-foreground/40"}`}
                    title={player.isOnline ? "Online" : "Offline"}
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-medium">{player.username}</span>
                      {player.isNpc && player.npcTitle && (
                        <Badge variant="outline" className="hidden sm:inline-flex text-[10px] border-rose-400/50 text-rose-300">
                          {player.npcTitle}
                        </Badge>
                      )}
                    </span>
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-mono">{formatPower(player.power)}</span>
                      {gap !== null && (
                        <span className={gap > 0 ? "text-amber-400" : "text-emerald-400"}>
                          {gap > 0 ? "+" : ""}
                          {gap.toLocaleString()}
                        </span>
                      )}
                      <span className="truncate">
                        {player.pvpWins ?? 0}W - {player.pvpLosses ?? 0}L
                      </span>
                    </span>
                  </span>
                </button>
                <Button
                  size="sm"
                  variant={isPending ? "outline" : "default"}
                  onClick={() => onChallenge(player.id)}
                  disabled={isPending || sendingId === player.id}
                  data-testid={`button-challenge-${player.id}`}
                >
                  {isPending ? (
                    <>
                      <Clock className="w-4 h-4 mr-1" />
                      Pending
                    </>
                  ) : (
                    <>
                      <Swords className="w-4 h-4 mr-1" />
                      Challenge
                    </>
                  )}
                </Button>
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : player.id)}
                  className="text-muted-foreground"
                  aria-label={isOpen ? "Hide details" : "Show details"}
                  data-testid={`button-details-${player.id}`}
                >
                  <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
              </div>
              {isOpen && (
                <div className="border-t border-border/60 px-3 py-2 text-xs text-muted-foreground space-y-1">
                  <p>
                    {player.rank}
                    {player.race ? ` · ${player.race}` : ""}
                    {player.isNpc && player.npcTitle ? ` · ${player.npcTitle}` : ""}
                  </p>
                  <p>
                    {player.isOnline ? "Online now" : "Offline"} · {player.pvpWins ?? 0}W - {player.pvpLosses ?? 0}L
                  </p>
                  {player.isNpc && player.npcTaunt && (
                    <p className="italic text-muted-foreground/80">“{player.npcTaunt}”</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3 min-h-0">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search player name..."
          className="pl-9"
          data-testid="input-search-players"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={sort} onValueChange={v => setSort(v as SortMode)}>
          <SelectTrigger className="h-8 w-auto min-w-[140px] text-xs" data-testid="select-sort">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="close">Closest power</SelectItem>
            <SelectItem value="strongest">Strongest first</SelectItem>
            <SelectItem value="weakest">Weakest first</SelectItem>
            <SelectItem value="name">Name A-Z</SelectItem>
          </SelectContent>
        </Select>

        <Select value={powerGap} onValueChange={v => setPowerGap(v as PowerGap)}>
          <SelectTrigger className="h-8 w-auto min-w-[130px] text-xs" data-testid="select-power-gap">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="any">Any power</SelectItem>
            <SelectItem value="close">Within 25%</SelectItem>
            <SelectItem value="nearby">Within 50%</SelectItem>
          </SelectContent>
        </Select>

        <Button
          type="button"
          size="sm"
          variant={includeUnavailable ? "secondary" : "outline"}
          className="h-8 text-xs"
          onClick={() => setIncludeUnavailable(v => !v)}
          data-testid="button-toggle-offline"
        >
          {includeUnavailable ? "Showing offline" : "Online only"}
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="flex flex-col min-h-0">
        <TabsList className="grid w-full grid-cols-4 h-9">
          <TabsTrigger value="suggested" className="text-xs px-0.5" data-testid="tab-suggested">
            Suggested
          </TabsTrigger>
          <TabsTrigger value="online" className="text-xs px-0.5" data-testid="tab-online">
            Online
          </TabsTrigger>
          <TabsTrigger value="guild" className="text-xs px-0.5" data-testid="tab-guild">
            Guild
          </TabsTrigger>
          <TabsTrigger value="recent" className="text-xs px-0.5" data-testid="tab-recent">
            Recent
          </TabsTrigger>
        </TabsList>

        <div className="mt-3 max-h-[45vh] overflow-y-auto pr-1">
          <TabsContent value="suggested" className="mt-0">
            {renderList(suggested, "No rivals match these filters — clear the search or show offline players.")}
          </TabsContent>
          <TabsContent value="online" className="mt-0">
            {renderList(online, "Nobody else is online right now.")}
          </TabsContent>
          <TabsContent value="guild" className="mt-0">
            {guildMates.length === 0
              ? <p className="text-sm text-muted-foreground text-center py-6">Join a guild to spar with your guildmates.</p>
              : renderList(guildMates, "No guildmates match these filters.")}
          </TabsContent>
          <TabsContent value="recent" className="mt-0">
            {recentPlayers.length === 0
              ? <p className="text-sm text-muted-foreground text-center py-6">No past opponents yet.</p>
              : renderList(recentPlayers, "No past opponents match these filters.")}
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
