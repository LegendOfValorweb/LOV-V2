import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useGame } from "@/lib/game-context";
import { API_BASE_URL, getAuthHeaders } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import {
  Sparkles, Gift, Crown, Star, Sword, ArrowLeft, Check,
  Package, Coins, Fish, Hammer, Users, Swords, Heart, Pickaxe, Gem,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  VALOR_PACK_CATEGORIES, valorPackTier, valorPackTierLabel, valorUsdLabel,
  type ValorPack, type ValorPackCategory,
} from "@shared/valor-shop";

interface ShopPack extends ValorPack {
  contents: string[];
}

const CATEGORY_ICONS: Record<ValorPackCategory, React.ReactNode> = {
  starter: <Gift className="w-4 h-4" />,
  wealth: <Coins className="w-4 h-4" />,
  gear: <Sword className="w-4 h-4" />,
  pets: <Heart className="w-4 h-4" />,
  cosmetics: <Sparkles className="w-4 h-4" />,
  fishing: <Fish className="w-4 h-4" />,
  crafting: <Hammer className="w-4 h-4" />,
  guild: <Users className="w-4 h-4" />,
  arena: <Swords className="w-4 h-4" />,
  materials: <Pickaxe className="w-4 h-4" />,
  gems: <Gem className="w-4 h-4" />,
  legendary: <Crown className="w-4 h-4" />,
};

const CATEGORY_STYLES: Record<ValorPackCategory, { card: string; icon: string }> = {
  starter: { card: "from-slate-500/40 to-slate-700/40 border-slate-400/50", icon: "from-slate-500 to-slate-700" },
  wealth: { card: "from-amber-500/40 to-yellow-700/40 border-amber-400/50", icon: "from-amber-500 to-yellow-700" },
  gear: { card: "from-red-500/40 to-rose-700/40 border-red-400/50", icon: "from-red-500 to-rose-700" },
  pets: { card: "from-emerald-500/40 to-green-700/40 border-emerald-400/50", icon: "from-emerald-500 to-green-700" },
  cosmetics: { card: "from-pink-500/40 to-fuchsia-700/40 border-pink-400/50", icon: "from-pink-500 to-fuchsia-700" },
  fishing: { card: "from-cyan-500/40 to-blue-700/40 border-cyan-400/50", icon: "from-cyan-500 to-blue-700" },
  crafting: { card: "from-orange-500/40 to-amber-700/40 border-orange-400/50", icon: "from-orange-500 to-amber-700" },
  guild: { card: "from-indigo-500/40 to-violet-700/40 border-indigo-400/50", icon: "from-indigo-500 to-violet-700" },
  arena: { card: "from-rose-500/40 to-red-700/40 border-rose-400/50", icon: "from-rose-500 to-red-700" },
  materials: { card: "from-stone-500/40 to-neutral-700/40 border-stone-400/50", icon: "from-stone-500 to-neutral-700" },
  gems: { card: "from-teal-500/40 to-emerald-700/40 border-teal-400/50", icon: "from-teal-500 to-emerald-700" },
  legendary: { card: "from-yellow-500/40 to-orange-700/40 border-yellow-400/50", icon: "from-yellow-500 to-orange-600" },
};

const TIER_STYLES = [
  "bg-slate-600/60 text-slate-100 border-slate-400/50",
  "bg-sky-600/60 text-sky-50 border-sky-400/50",
  "bg-indigo-600/60 text-indigo-50 border-indigo-400/50",
  "bg-fuchsia-600/60 text-fuchsia-50 border-fuchsia-400/50",
  "bg-amber-500/70 text-amber-50 border-amber-300/60",
];

const CATEGORY_LABELS = Object.fromEntries(
  VALOR_PACK_CATEGORIES.map((category) => [category.id, category.label]),
) as Record<ValorPackCategory, string>;

export default function ValorShop() {
  const [, navigate] = useLocation();
  const { account, refetchAccount, refreshInventory } = useGame();
  const { toast } = useToast();
  const [selectedPack, setSelectedPack] = useState<ShopPack | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [category, setCategory] = useState<ValorPackCategory>("starter");

  const { data, isLoading } = useQuery<{ packs: ShopPack[] }>({
    queryKey: ["/api/valor-shop/bundles"],
  });

  const packs = data?.packs ?? [];
  const featured = packs.filter((pack) => pack.featured);
  // Featured packs already have their own row above, so don't repeat them below.
  const inCategory = packs.filter((pack) => pack.category === category && !pack.featured);
  const balance = account?.valorTokens || 0;

  const confirmPurchase = async () => {
    if (!selectedPack) return;

    if (balance < selectedPack.priceValor) {
      toast({
        title: "Insufficient $Valor",
        description: `You need ${selectedPack.priceValor.toLocaleString()} $Valor but only have ${balance.toLocaleString()}.`,
        variant: "destructive",
      });
      return;
    }

    setIsPurchasing(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/valor-shop/purchase`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ packId: selectedPack.id }),
        credentials: "include",
      });
      const result = await res.json().catch(() => ({}));

      if (res.ok && result.success) {
        const granted: string[] = result.grantedItems || [];
        const preview = granted.slice(0, 3).join(", ");
        toast({
          title: "Purchase Successful!",
          description: `${selectedPack.name} added to your account: ${preview}${granted.length > 3 ? ` +${granted.length - 3} more` : ""}`,
        });
        await Promise.all([refetchAccount?.(), refreshInventory?.()]);
        setSelectedPack(null);
      } else {
        toast({
          title: "Purchase Failed",
          description: result.error || "Something went wrong",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Purchase Failed",
        description: "Failed to process purchase. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsPurchasing(false);
    }
  };

  if (!account || (account.role !== "player" && account.role !== "admin")) {
    navigate("/");
    return null;
  }

  const renderPack = (pack: ShopPack, featuredCard: boolean) => {
    const style = CATEGORY_STYLES[pack.category];
    const affordable = balance >= pack.priceValor;

    return (
      <Card
        key={pack.id}
        className={`relative overflow-hidden border-2 bg-gradient-to-br ${style.card} bg-black/40 hover:scale-[1.02] transition-transform cursor-pointer`}
        onClick={() => setSelectedPack(pack)}
      >
        {pack.bestValue && (
          <div className="absolute top-0 right-0 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-bl-lg">
            BEST VALUE
          </div>
        )}
        <CardHeader className={featuredCard ? "" : "pb-2"}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-xl bg-gradient-to-br ${style.icon} text-white shrink-0`}>
                {CATEGORY_ICONS[pack.category]}
              </div>
              <div>
                <CardTitle className={`${featuredCard ? "text-xl" : "text-base"} text-white`}>{pack.name}</CardTitle>
                <div className="flex flex-wrap items-center gap-1 mt-1">
                  <Badge variant="outline" className="text-xs">
                    {CATEGORY_LABELS[pack.category]}
                  </Badge>
                  <Badge variant="outline" className={`text-xs border ${TIER_STYLES[valorPackTier(pack.priceValor) - 1]}`}>
                    {valorPackTierLabel(pack.priceValor)}
                  </Badge>
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className={`${featuredCard ? "text-2xl" : "text-lg"} font-bold text-yellow-300`}>
                {pack.priceValor.toLocaleString()}
              </p>
              <p className="text-[10px] uppercase tracking-wide text-yellow-500/80">$Valor</p>
              <p className="text-[10px] text-muted-foreground">≈ {valorUsdLabel(pack.priceValor)}</p>
            </div>
          </div>
          {featuredCard && (
            <CardDescription className="text-slate-300 mt-2">{pack.description}</CardDescription>
          )}
        </CardHeader>
        <CardContent className={featuredCard ? "" : "pt-0"}>
          {!featuredCard && (
            <p className="text-xs text-muted-foreground mb-2 line-clamp-2">{pack.description}</p>
          )}
          <div className={`space-y-1 ${featuredCard ? "" : "max-h-28 overflow-y-auto"} mb-3`}>
            {pack.contents.map((line, idx) => (
              <div key={idx} className="flex items-center gap-2 text-xs text-slate-200">
                <Check className="w-3.5 h-3.5 text-green-400 shrink-0" />
                <span>{line}</span>
              </div>
            ))}
          </div>
          <Button
            className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600"
            disabled={!affordable}
          >
            {affordable ? "Purchase Now" : `Need ${(pack.priceValor - balance).toLocaleString()} more`}
          </Button>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="game-page">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/backdrops/shop.png')" }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-black/70" />

      <div className="absolute inset-0 z-10 overflow-y-auto">
        <header className="sticky top-0 z-50 border-b border-red-500/30 bg-black/80 backdrop-blur">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="sm" onClick={() => navigate("/world-map")}>
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to World
                </Button>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-red-400" />
                  <h1 className="font-serif text-2xl font-bold bg-gradient-to-r from-red-400 to-orange-400 bg-clip-text text-transparent">
                    $Valor Shop
                  </h1>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">{account.username}</p>
                <p className="text-sm font-medium text-yellow-400">
                  {balance.toLocaleString()} $Valor
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-serif font-bold text-white mb-2">Premium Bundles</h2>
            <p className="text-muted-foreground">
              Spend $Valor tokens on packs for every part of your adventure
            </p>
          </div>

          {featured.length > 0 && (
            <div className="mb-12">
              <h3 className="text-xl font-semibold text-yellow-400 mb-4 flex items-center gap-2">
                <Star className="w-5 h-5" />
                Featured Bundles
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {featured.map((pack) => renderPack(pack, true))}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <Package className="w-5 h-5" />
              Browse by Category
            </h3>

            <Tabs value={category} onValueChange={(value) => setCategory(value as ValorPackCategory)}>
              <TabsList className="flex flex-wrap h-auto w-full justify-start gap-1 bg-black/50 mb-5">
                {VALOR_PACK_CATEGORIES.map((entry) => (
                  <TabsTrigger key={entry.id} value={entry.id} className="flex items-center gap-1.5 text-xs">
                    {CATEGORY_ICONS[entry.id]}
                    {entry.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            {isLoading ? (
              <p className="text-center text-muted-foreground py-12">Loading packs…</p>
            ) : inCategory.length === 0 ? (
              <p className="text-center text-muted-foreground py-12">No packs in this category yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {inCategory.map((pack) => renderPack(pack, false))}
              </div>
            )}
          </div>
        </main>

        <Dialog open={!!selectedPack} onOpenChange={(open) => !open && setSelectedPack(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="font-serif flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-yellow-400" />
                Confirm Purchase
              </DialogTitle>
              <DialogDescription>
                You're about to purchase {selectedPack?.name}
              </DialogDescription>
            </DialogHeader>

            {selectedPack && (
              <div className="py-4">
                <div className={`p-4 rounded-lg bg-gradient-to-br ${CATEGORY_STYLES[selectedPack.category].card} bg-black/40 mb-4`}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`p-2 rounded-lg bg-gradient-to-br ${CATEGORY_STYLES[selectedPack.category].icon} text-white`}>
                      {CATEGORY_ICONS[selectedPack.category]}
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{selectedPack.name}</h3>
                      <p className="text-2xl font-bold text-yellow-300">
                        {selectedPack.priceValor.toLocaleString()} $Valor
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {valorPackTierLabel(selectedPack.priceValor)} · ≈ {valorUsdLabel(selectedPack.priceValor)}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1 max-h-56 overflow-y-auto">
                    {selectedPack.contents.map((line, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm">
                        <Check className="w-4 h-4 text-green-400 shrink-0" />
                        <span>{line}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <span className="text-sm">Your $Valor Balance:</span>
                  <span className="font-bold text-yellow-400">{balance.toLocaleString()} $Valor</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg mt-2">
                  <span className="text-sm">Balance After Purchase:</span>
                  <span className="font-bold text-green-400">
                    {Math.max(0, balance - selectedPack.priceValor).toLocaleString()} $Valor
                  </span>
                </div>
              </div>
            )}

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setSelectedPack(null)} disabled={isPurchasing}>
                Cancel
              </Button>
              <Button
                onClick={confirmPurchase}
                className="bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600"
                disabled={isPurchasing || balance < (selectedPack?.priceValor || 0)}
              >
                {isPurchasing
                  ? "Processing..."
                  : `Purchase for ${(selectedPack?.priceValor || 0).toLocaleString()} $Valor`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
