import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useGame } from "@/lib/game-context";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  MYSTIC_WHEEL_COST,
  MYSTIC_WHEEL_SLICES,
  MYSTIC_WHEEL_SHARD_SLICES,
} from "@shared/mystic-wheel";

const SLICE_DEG = 360 / MYSTIC_WHEEL_SLICES;
const SHARD_COLOR = "#a855f7";
// Alternating dark tones keep the wheel readable as a segmented wheel.
const EMPTY_COLORS = ["#1f2937", "#111827"];

/** Quick-spin batch sizes — these skip the wheel animation and go straight to results. */
const BULK_SPINS = [10, 100, 1000] as const;

type SpinResult = {
  spins: number;
  segmentIndex: number;
  won: boolean;
  wins: number;
  shardsWon: number;
  cost: number;
  newGold: number;
  mysticShards: number;
};

// One slice per wheel segment so the pointer always lands where the server said.
const WHEEL_GRADIENT = (() => {
  const stops: string[] = [];
  for (let i = 0; i < MYSTIC_WHEEL_SLICES; i++) {
    const color = MYSTIC_WHEEL_SHARD_SLICES.includes(i)
      ? SHARD_COLOR
      : EMPTY_COLORS[Math.floor(i / 5) % 2];
    stops.push(`${color} ${i * SLICE_DEG}deg ${(i + 1) * SLICE_DEG}deg`);
  }
  return `conic-gradient(${stops.join(", ")})`;
})();

export function MysticWheel() {
  const { account, refetchAccount } = useGame();
  const { toast } = useToast();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<SpinResult | null>(null);

  const mutation = useMutation({
    mutationFn: (spins: number) =>
      apiRequest("POST", "/api/mystic-wheel/spin", { accountId: account!.id, spins }).then(
        (r) => r.json() as Promise<SpinResult>,
      ),
    onSuccess: async (data) => {
      // Batches skip the animation: the summary is shown immediately.
      if (data.spins > 1) {
        setSpinning(false);
        setResult(data);
        await refetchAccount();
        toast({
          title: `${data.spins.toLocaleString()} spins — ${data.wins} shard${data.wins === 1 ? "" : "s"} won`,
          variant: data.wins > 0 ? undefined : "destructive",
        });
        return;
      }
      // Rotate so the winning slice's centre sits under the pointer at 12 o'clock.
      const center = data.segmentIndex * SLICE_DEG + SLICE_DEG / 2;
      const base = rotation + 6 * 360;
      const target = base + ((360 - ((base + center) % 360)) % 360);
      setRotation(target);
      setResult(null);
      setSpinning(true);
      setTimeout(async () => {
        setSpinning(false);
        setResult(data);
        await refetchAccount();
        if (data.won) {
          toast({ title: `✨ Mystic Shard! You won ${data.shardsWon} shard.` });
        } else {
          toast({ title: "The wheel landed on an empty slice.", variant: "destructive" });
        }
      }, 3200);
    },
    onError: (e: any) => {
      setSpinning(false);
      const msg = String(e?.message || "Unknown error").replace(/^\d+:\s*/, "");
      toast({ title: "Error", description: msg, variant: "destructive" });
    },
  });

  if (!account) return null;

  const gold = account.gold ?? 0;
  const shards = account.mysticShards ?? 0;
  const canAfford = gold >= MYSTIC_WHEEL_COST;
  const busy = spinning || mutation.isPending;

  return (
    <Card className="max-w-3xl mx-auto mt-6">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Sparkles className="h-5 w-5 text-purple-400" />
          Mystic Shard Wheel
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs text-muted-foreground">
          Three of the hundred slices hide a Mystic Shard — a 3% chance each spin.
        </p>

        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center sm:gap-8">
          <div className="relative shrink-0">
            <div className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 text-2xl text-yellow-400">▼</div>
            <div
              data-testid="mystic-wheel-disc"
              className="h-40 w-40 rounded-full border-4 border-yellow-600 shadow-lg shadow-yellow-900/40"
              style={{
                background: WHEEL_GRADIENT,
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? "transform 3s cubic-bezier(0.17, 0.67, 0.21, 0.99)" : "none",
              }}
            />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-yellow-600/60 bg-background/90 text-2xl">
                ✨
              </div>
            </div>
          </div>

          <div className="w-full space-y-3 sm:max-w-xs">
            <div className="flex items-center justify-between rounded-lg bg-card/60 px-3 py-2 text-xs">
              <span className="text-muted-foreground">Your gold</span>
              <span className="font-mono font-bold" data-testid="mystic-wheel-gold">{gold.toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-card/60 px-3 py-2 text-xs">
              <span className="text-muted-foreground">Mystic Shards</span>
              <span className="font-mono font-bold text-purple-400" data-testid="mystic-wheel-shards">{shards.toLocaleString()}</span>
            </div>
            <Button
              className="w-full bg-purple-800 font-bold text-white hover:bg-purple-700"
              data-testid="mystic-wheel-spin"
              onClick={() => mutation.mutate(1)}
              disabled={busy || !canAfford}
            >
              {spinning ? "Spinning…" : `Spin — ${MYSTIC_WHEEL_COST.toLocaleString()} gold`}
            </Button>

            <div className="grid grid-cols-3 gap-2">
              {BULK_SPINS.map((spins) => {
                const cost = MYSTIC_WHEEL_COST * spins;
                const affordable = gold >= cost;
                return (
                  <Button
                    key={spins}
                    variant="outline"
                    size="sm"
                    className="border-purple-700/60 text-purple-300 hover:bg-purple-900/40"
                    data-testid={`mystic-wheel-spin-${spins}`}
                    onClick={() => mutation.mutate(spins)}
                    disabled={busy || !affordable}
                    title={affordable ? undefined : `Needs ${cost.toLocaleString()} gold`}
                  >
                    ×{spins.toLocaleString()}
                  </Button>
                );
              })}
            </div>

            {!canAfford && (
              <p className="text-center text-xs text-destructive">
                You need {MYSTIC_WHEEL_COST.toLocaleString()} gold to spin.
              </p>
            )}
            {result && !spinning && (
              <p
                data-testid="mystic-wheel-result"
                className={`text-center text-sm font-bold ${
                  result.won ? "text-purple-400" : "text-muted-foreground"
                }`}
              >
                {result.spins > 1
                  ? `${result.spins.toLocaleString()} spins — ${result.wins} shard${
                      result.wins === 1 ? "" : "s"
                    } won · ${result.cost.toLocaleString()} gold spent`
                  : result.won
                    ? `✨ Mystic Shard won! (${result.mysticShards.toLocaleString()} total)`
                    : "Empty slice — no shard this spin."}
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
