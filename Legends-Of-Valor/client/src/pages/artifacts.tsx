import { useMemo, useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useGame } from "@/lib/game-context";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { getItemById, TIER_LABELS } from "@/lib/items-data";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Gem, Lock, Sparkles } from "lucide-react";
import { ARTIFACT_GEAR_TIER, ARTIFACT_SLOT_COUNT, type Artifact, type ArtifactPvpBonuses } from "@shared/artifacts-data";

type SocketedSlot = {
  inventoryItemId: string;
  itemId: string;
  stats: Record<string, number>;
  upgradeLevel: number;
};

type ArtifactResponse = {
  artifact: Artifact | null;
  slots: SocketedSlot[];
  slotCount: number;
  gearTier: string;
  pvpBonuses: ArtifactPvpBonuses;
};

const pct = (value: number) => `${Math.round(value * 100)}%`;

function bonusChips(bonuses: ArtifactPvpBonuses) {
  const chips: { label: string; value: string }[] = [];
  if (bonuses.statBoostPct > 0) chips.push({ label: "All stats", value: `+${pct(bonuses.statBoostPct)}` });
  if (bonuses.critPct > 0) chips.push({ label: "Crit chance", value: `+${pct(bonuses.critPct)}` });
  if (bonuses.damagePct > 0) chips.push({ label: "Damage", value: `+${pct(bonuses.damagePct)}` });
  if (bonuses.lifestealPct > 0) chips.push({ label: "Life steal", value: pct(bonuses.lifestealPct) });
  if (bonuses.guardPct > 0) chips.push({ label: "Damage taken", value: `-${pct(bonuses.guardPct)}` });
  return chips;
}

export default function Artifacts() {
  const { account, inventory, refetchAccount } = useGame();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, isLoading } = useQuery<ArtifactResponse>({
    queryKey: ["/api/accounts", account?.id, "artifact"],
    queryFn: async () => {
      const res = await fetch(`/api/accounts/${account?.id}/artifact`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load artifact");
      return res.json();
    },
    enabled: !!account?.id,
  });

  const socketedIds = useMemo(
    () => new Set((data?.slots || []).map(s => s.inventoryItemId)),
    [data],
  );

  const eligibleGear = useMemo(() => {
    if (!account) return [];
    const equippedValues = new Set(
      Object.values(account.equipped || {}).filter((v): v is string => !!v),
    );
    return inventory
      .map(inv => ({ inv, def: getItemById(inv.itemId) }))
      .filter(entry =>
        entry.def?.tier === ARTIFACT_GEAR_TIER
        && !socketedIds.has(entry.inv.id)
        && !equippedValues.has(entry.inv.id),
      );
  }, [account, inventory, socketedIds]);

  if (!account) {
    navigate("/");
    return null;
  }

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["/api/accounts", account.id, "artifact"] });
    refetchAccount();
  };

  const socketGear = async (inventoryItemId: string, name: string) => {
    setBusyId(inventoryItemId);
    try {
      await apiRequest("POST", `/api/accounts/${account.id}/artifact/socket`, { inventoryItemId });
      toast({ title: "Socketed", description: `${name} is now part of your artifact.` });
      await refresh();
    } catch (error: any) {
      toast({ title: "Error", description: error?.message || "Failed to socket gear", variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  const unsocketGear = async (inventoryItemId: string, name: string) => {
    setBusyId(inventoryItemId);
    try {
      await apiRequest("DELETE", `/api/accounts/${account.id}/artifact/socket/${inventoryItemId}`);
      toast({ title: "Unsocketed", description: `${name} left your artifact.` });
      await refresh();
    } catch (error: any) {
      toast({ title: "Error", description: error?.message || "Failed to unsocket gear", variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  const artifact = data?.artifact;
  const slots = data?.slots || [];
  const slotCount = data?.slotCount || ARTIFACT_SLOT_COUNT;

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-serif font-bold text-foreground">Artifact</h1>
          <p className="text-sm text-muted-foreground">
            One artifact is bound to every champion at Mythical Legend ★1. Its power only answers in player-versus-player duels.
          </p>
        </div>

        {isLoading && (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">Loading your artifact…</CardContent>
          </Card>
        )}

        {!isLoading && !artifact && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5" /> No artifact yet
              </CardTitle>
              <CardDescription>
                Reach Mythical Legend ★1 in the Mystic Tower and a random artifact will bind itself to you — one per champion, forever.
              </CardDescription>
            </CardHeader>
          </Card>
        )}

        {artifact && (
          <Card className="border-primary/40 bg-primary/5">
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="font-serif text-xl">{artifact.name}</CardTitle>
                <Badge variant="outline">{artifact.epithet}</Badge>
                <Badge className="bg-primary/20 text-primary border-primary/40">PvP only</Badge>
              </div>
              <CardDescription className="flex items-center gap-2 pt-2 text-foreground">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="font-semibold">{artifact.skill.name}</span>
                <span className="text-muted-foreground">— {artifact.skill.description}</span>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {bonusChips(data?.pvpBonuses || { critPct: 0, lifestealPct: 0, damagePct: 0, guardPct: 0, statBoostPct: 0 }).map(chip => (
                  <Badge key={chip.label} variant="secondary">
                    {chip.label} {chip.value}
                  </Badge>
                ))}
                <Badge variant="secondary">
                  Socketed gear: {slots.length}/{slotCount}
                </Badge>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                These bonuses never apply inside the Mystic Tower.
              </p>
            </CardContent>
          </Card>
        )}

        {artifact && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Gem className="w-5 h-5" /> Artifact slots
              </CardTitle>
              <CardDescription>
                {slotCount} slots — only {TIER_LABELS[ARTIFACT_GEAR_TIER]} rank gear can be socketed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {Array.from({ length: slotCount }).map((_, index) => {
                  const slot = slots[index];
                  if (!slot) {
                    return (
                      <div
                        key={`empty-${index}`}
                        className="flex h-24 flex-col items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground"
                      >
                        <span>Slot {index + 1}</span>
                        <span>Empty</span>
                      </div>
                    );
                  }
                  const def = getItemById(slot.itemId);
                  const stats = Object.entries(slot.stats || {}).filter(([, v]) => Number(v) > 0);
                  return (
                    <div key={slot.inventoryItemId} className="flex h-24 flex-col justify-between rounded-md border border-primary/40 bg-card p-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold" title={def?.name || slot.itemId}>
                          {def?.name || slot.itemId}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {stats.slice(0, 2).map(([stat, value]) => `${stat} ${Number(value).toLocaleString()}`).join(" · ")}
                          {slot.upgradeLevel > 0 ? ` · +${slot.upgradeLevel}` : ""}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-1 text-[10px]"
                        disabled={busyId === slot.inventoryItemId}
                        onClick={() => unsocketGear(slot.inventoryItemId, def?.name || slot.itemId)}
                      >
                        Unsocket
                      </Button>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {artifact && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Mythical Legend gear in your inventory</CardTitle>
              <CardDescription>
                Gear equipped in your normal slots must be unequipped before it can be socketed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {eligibleGear.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No socketable {TIER_LABELS[ARTIFACT_GEAR_TIER]} gear in your inventory yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {eligibleGear.map(({ inv, def }) => (
                    <div key={inv.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{def?.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {Object.entries(inv.stats || {})
                            .filter(([, v]) => Number(v) > 0)
                            .map(([stat, value]) => `${stat} ${Number(value).toLocaleString()}`)
                            .join(" · ")}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        disabled={busyId === inv.id || slots.length >= slotCount}
                        onClick={() => socketGear(inv.id, def?.name || inv.itemId)}
                      >
                        Socket
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
