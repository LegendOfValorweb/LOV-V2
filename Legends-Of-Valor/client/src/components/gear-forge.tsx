import { useMemo, useState } from "react";
import type { InventoryItem, Item } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  GEMS,
  GEM_TIER_COLOR,
  GEM_TIER_LABEL,
  gemFromItemId,
  totalSockets,
  type GemDefinition,
} from "@shared/gems-data";
import { MAX_UPGRADE_LEVEL, getUpgradeTable } from "@shared/upgrade-table";
import { RESOURCE_ITEMS } from "@/lib/items-data";

const materialName = (id: string) => RESOURCE_ITEMS[id]?.name || id.replace(/_/g, " ");

function useMaterialCounts(inventory: InventoryItem[]) {
  return useMemo(() => {
    const counts: Record<string, number> = {};
    for (const row of inventory) counts[row.itemId] = (counts[row.itemId] || 0) + 1;
    return counts;
  }, [inventory]);
}

export function gemBonusText(gem: GemDefinition): string {
  const parts = [`+${Math.round(gem.statPct * 100)}% weapon ${gem.stat}`];
  if (gem.bonus.damagePct) parts.push(`+${Math.round(gem.bonus.damagePct * 100)}% damage`);
  if (gem.bonus.critPct) parts.push(`+${Math.round(gem.bonus.critPct * 100)}% crit`);
  if (gem.bonus.guardPct) parts.push(`+${Math.round(gem.bonus.guardPct * 100)}% guard`);
  if (gem.bonus.drainPct) parts.push(`+${Math.round(gem.bonus.drainPct * 100)}% drain`);
  return parts.join(" · ");
}

function MaterialRow({ id, qty, held }: { id: string; qty: number; held: number }) {
  const enough = held >= qty;
  return (
    <span style={{ color: enough ? "hsl(142 60% 55%)" : "hsl(0 70% 62%)", fontFamily: "var(--font-mono)", fontSize: "0.68rem" }}>
      {materialName(id)} {held}/{qty}
    </span>
  );
}

/** Forge gems out of gathered materials. */
export function GemForgeDialog({
  open, onOpenChange, accountId, gold, inventory, onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accountId: string;
  gold: number;
  inventory: InventoryItem[];
  onDone: () => Promise<void> | void;
}) {
  const { toast } = useToast();
  const counts = useMaterialCounts(inventory);
  const [busy, setBusy] = useState<string | null>(null);

  const craft = async (gem: GemDefinition) => {
    setBusy(gem.id);
    try {
      await apiRequest("POST", `/api/accounts/${accountId}/gems/craft`, { gemId: gem.id });
      toast({ title: "Gem forged", description: `${gem.name} is ready to be infused.` });
      await onDone();
    } catch (error: any) {
      toast({ title: "Forge failed", description: error?.message || "Not enough materials", variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent style={{ maxWidth: 620, maxHeight: "85vh", overflowY: "auto" }}>
        <DialogHeader>
          <DialogTitle className="font-serif" style={{ color: "hsl(200 90% 72%)" }}>💠 Gem Forge</DialogTitle>
          <DialogDescription>
            Forge a gem from gathered materials, then infuse it into a socketed weapon for a multiplier bonus.
          </DialogDescription>
        </DialogHeader>

        <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "4px 0" }}>
          {GEMS.map((gem) => {
            const canAfford = gold >= gem.goldCost;
            const hasMaterials = gem.materials.every(m => (counts[m.id] || 0) >= m.qty);
            return (
              <div
                key={gem.id}
                style={{
                  display: "flex", flexDirection: "column", gap: 6, padding: "8px 10px",
                  background: "hsl(240 8% 11%)", border: `1px solid ${gem.color}55`, borderRadius: 4,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      width: 18, height: 18, transform: "rotate(45deg)", background: gem.color,
                      boxShadow: `0 0 8px ${gem.color}`, borderRadius: 3, flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: "var(--font-serif)", fontSize: "0.82rem", fontWeight: 700, color: gem.color }}>
                      {gem.name}
                    </div>
                    <div style={{ fontSize: "0.62rem", color: GEM_TIER_COLOR[gem.tier], textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      {GEM_TIER_LABEL[gem.tier]} · {gemBonusText(gem)}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    disabled={busy === gem.id || !canAfford || !hasMaterials}
                    onClick={() => craft(gem)}
                    style={{ background: gem.color, color: "#0b0b12", fontWeight: 700 }}
                  >
                    {busy === gem.id ? "Forging…" : `Forge ${gem.goldCost.toLocaleString()}g`}
                  </Button>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, paddingLeft: 26 }}>
                  {gem.materials.map(m => (
                    <MaterialRow key={m.id} id={m.id} qty={m.qty} held={counts[m.id] || 0} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Reforge one piece of gear to the next level. */
export function ItemUpgradeDialog({
  open, onOpenChange, invItem, baseItem, accountId, gold, inventory, onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invItem: InventoryItem | null;
  baseItem: Item | null;
  accountId: string;
  gold: number;
  inventory: InventoryItem[];
  onDone: () => Promise<void> | void;
}) {
  const { toast } = useToast();
  const counts = useMaterialCounts(inventory);
  const [busy, setBusy] = useState(false);

  const level = invItem?.upgradeLevel || 0;
  const table = invItem && baseItem ? getUpgradeTable(baseItem.price, level) : [];
  const next = table[0];

  const upgrade = async () => {
    if (!invItem) return;
    setBusy(true);
    try {
      await apiRequest("POST", `/api/inventory/${invItem.id}/upgrade`, {});
      toast({ title: "Reforged!", description: `${baseItem?.name || "Item"} is now +${level + 1}.` });
      await onDone();
    } catch (error: any) {
      toast({ title: "Reforge failed", description: error?.message || "Missing materials", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-serif" style={{ color: "hsl(45 90% 65%)" }}>⚒ Reforge {baseItem?.name}</DialogTitle>
          <DialogDescription>
            Each level multiplies this item's own stats. Reforge level {level} of {MAX_UPGRADE_LEVEL}.
          </DialogDescription>
        </DialogHeader>

        {next ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 3, maxHeight: 260, overflowY: "auto" }}>
            {table.map((step, i) => (
              <div
                key={step.level}
                style={{
                  display: "flex", alignItems: "center", gap: 8, padding: "5px 8px", borderRadius: 3,
                  background: i === 0 ? "hsl(45 40% 14%)" : "hsl(240 8% 11%)",
                  border: `1px solid ${i === 0 ? "hsl(45 60% 40% / 0.7)" : "hsl(240 8% 18%)"}`,
                  fontFamily: "var(--font-mono)", fontSize: "0.65rem",
                }}
              >
                <span style={{ width: 34, color: "hsl(45 90% 65%)", fontWeight: 700 }}>+{step.level}</span>
                <span style={{ width: 58, color: "hsl(142 60% 55%)" }}>×{step.statMultiplier.toFixed(2)}</span>
                <span style={{ flex: 1, display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {step.materials.map(m => (
                    <span key={m.id} style={{ color: (counts[m.id] || 0) >= m.qty ? "hsl(45 10% 65%)" : "hsl(0 70% 62%)" }}>
                      {materialName(m.id)} ×{m.qty}
                    </span>
                  ))}
                </span>
                <span style={{ color: gold >= step.gold ? "hsl(45 90% 60%)" : "hsl(0 70% 62%)" }}>
                  {step.gold.toLocaleString()}g
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: 12, color: "hsl(45 80% 60%)" }}>
            ★ This item is fully reforged.
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button
            disabled={busy || !next}
            onClick={upgrade}
            style={{ background: "hsl(45 80% 45%)", color: "#12100a", fontWeight: 700 }}
          >
            {busy ? "Reforging…" : next ? `Reforge (${next.gold.toLocaleString()}g)` : "Maxed"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Infuse forged gems into a weapon's sockets. */
export function GemSocketDialog({
  open, onOpenChange, invItem, baseItem, accountId, inventory, onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invItem: InventoryItem | null;
  baseItem: Item | null;
  accountId: string;
  inventory: InventoryItem[];
  onDone: () => Promise<void> | void;
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  const sockets = invItem && baseItem ? totalSockets(baseItem.tier, invItem.sockets || 0) : 0;
  const socketed = (invItem?.gems || []) as { gemId: string; stats: Record<string, number> }[];
  const ownedGems = useMemo(
    () => inventory
      .map(row => ({ row, gem: gemFromItemId(row.itemId) }))
      .filter((entry): entry is { row: InventoryItem; gem: GemDefinition } => !!entry.gem),
    [inventory],
  );

  const infuse = async (gemInventoryId: string) => {
    if (!invItem) return;
    setBusy(true);
    try {
      await apiRequest("POST", `/api/accounts/${accountId}/inventory/${invItem.id}/infuse-gem`, { gemInventoryId });
      toast({ title: "Gem infused", description: "The weapon's multiplier just went up." });
      await onDone();
    } catch (error: any) {
      toast({ title: "Infusion failed", description: error?.message || "No open socket", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const removeGem = async (index: number) => {
    if (!invItem) return;
    setBusy(true);
    try {
      await apiRequest("POST", `/api/accounts/${accountId}/inventory/${invItem.id}/remove-gem`, { index });
      toast({ title: "Gem removed", description: "It is back in your inventory." });
      await onDone();
    } catch (error: any) {
      toast({ title: "Could not remove gem", description: error?.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent style={{ maxWidth: 560, maxHeight: "85vh", overflowY: "auto" }}>
        <DialogHeader>
          <DialogTitle className="font-serif" style={{ color: "hsl(200 90% 72%)" }}>💠 {baseItem?.name} — Sockets</DialogTitle>
          <DialogDescription>
            {socketed.length} of {sockets} sockets used. Infused gems multiply this item's stats and your combat damage.
          </DialogDescription>
        </DialogHeader>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {Array.from({ length: sockets }).map((_, i) => {
              const gem = socketed[i] ? GEMS.find(g => g.id === socketed[i].gemId) : undefined;
              return (
                <div
                  key={i}
                  style={{
                    width: 46, height: 46, display: "flex", alignItems: "center", justifyContent: "center",
                    borderRadius: 4, border: `1px solid ${gem ? gem.color : "hsl(240 8% 25%)"}`,
                    background: gem ? `${gem.color}22` : "hsl(240 8% 10%)",
                  }}
                  title={gem ? gem.name : "Empty socket"}
                >
                  {gem ? (
                    <span style={{ width: 16, height: 16, transform: "rotate(45deg)", background: gem.color, borderRadius: 2, boxShadow: `0 0 6px ${gem.color}` }} />
                  ) : (
                    <span style={{ color: "hsl(240 8% 35%)", fontSize: "0.7rem" }}>◇</span>
                  )}
                </div>
              );
            })}
          </div>

          {socketed.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {socketed.map((gem, i) => {
                const def = GEMS.find(g => g.id === gem.gemId);
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: "0.75rem" }}>
                    <span style={{ color: def?.color || "hsl(45 10% 80%)" }}>
                      {def?.name || gem.gemId} · +{Object.values(gem.stats || {})[0] || 0} {def?.stat}
                    </span>
                    <button
                      className="rpg-button-secondary"
                      style={{ padding: "2px 8px", fontSize: "0.65rem" }}
                      disabled={busy}
                      onClick={() => removeGem(i)}
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div style={{ fontSize: "0.7rem", color: "hsl(45 10% 55%)", fontFamily: "var(--font-serif)", marginTop: 4 }}>
            Forged gems
          </div>
          {ownedGems.length === 0 ? (
            <div style={{ fontSize: "0.72rem", color: "hsl(45 10% 45%)", fontStyle: "italic" }}>
              No gems yet — forge some from gathered materials in the Gem Forge.
            </div>
          ) : (
            ownedGems.map(({ row, gem }) => (
              <div
                key={row.id}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "6px 8px", background: "hsl(240 8% 11%)", borderRadius: 4 }}
              >
                <span style={{ fontSize: "0.75rem", color: gem.color }}>{gem.name}</span>
                <Button
                  size="sm"
                  disabled={busy || socketed.length >= sockets}
                  onClick={() => infuse(row.id)}
                  style={{ background: gem.color, color: "#0b0b12", fontWeight: 700 }}
                >
                  Infuse
                </Button>
              </div>
            ))
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
