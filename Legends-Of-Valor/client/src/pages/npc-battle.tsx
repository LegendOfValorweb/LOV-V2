import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { useGame } from "@/lib/game-context";
import { useZoneDiscovery } from "@/hooks/use-zone-discovery";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { ZoneScene } from "@/components/zone-scene";
import ZoneNPCPanel from "@/components/zone-npc-panel";
import { Sword, Shield, Crown, LogOut, ChevronRight, Target, Trophy, Skull, Sparkles, Cat, Check, ArrowLeftRight, Play, Square, Zap, Users } from "lucide-react";

const elementColors: Record<string, string> = {
  Fire: "text-red-500 border-red-500",
  Water: "text-blue-500 border-blue-500",
  Earth: "text-amber-700 border-amber-700",
  Air: "text-sky-400 border-sky-400",
  Lightning: "text-yellow-400 border-yellow-400",
  Ice: "text-cyan-300 border-cyan-300",
  Nature: "text-green-500 border-green-500",
  Dark: "text-purple-800 border-purple-800",
  Light: "text-yellow-100 border-yellow-100",
  Arcana: "text-violet-500 border-violet-500",
  Chrono: "text-amber-400 border-amber-400",
  Plasma: "text-pink-500 border-pink-500",
  Void: "text-gray-600 border-gray-600",
  Aether: "text-indigo-400 border-indigo-400",
  Hybrid: "text-gradient bg-gradient-to-r from-red-500 to-blue-500 border-purple-400",
  "Elemental Convergence": "text-white border-white",
  Time: "text-amber-300 border-amber-300",
  Space: "text-indigo-300 border-indigo-300",
};

export default function NpcBattle() {
  useZoneDiscovery("mystic_tower");
  const [, navigate] = useLocation();
  const { account, logout, refetchAccount } = useGame();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [battleResult, setBattleResult] = useState<any>(null);
  const [showPetSelect, setShowPetSelect] = useState(false);
  const [isAutoFighting, setIsAutoFighting] = useState(false);
  const [autoFightCount, setAutoFightCount] = useState("10");
  const [autoFightProgress, setAutoFightProgress] = useState({ current: 0, total: 0, wins: 0, losses: 0 });
  const autoFightRef = useRef<boolean>(false);

  // Status effects state
  const [statusEffects, setStatusEffects] = useState<{ type: "stun" | "freeze" | "silence", turnsLeft: number }[]>([]);
  
  // Pet combat state
  const [petHP, setPetHP] = useState({ current: 100, max: 100 });
  const [isPetFainted, setIsPetFainted] = useState(false);

  useEffect(() => {
    if (!account || account.role !== "player" && account.role !== "admin") {
      navigate("/");
    }
  }, [account, navigate]);

  useEffect(() => {
    return () => {
      autoFightRef.current = false;
    };
  }, []);

  const { data: currentNpc } = useQuery({
    queryKey: ["/api/accounts", account?.id, "current-npc"],
    queryFn: async () => {
      if (!account?.id) return null;
      const res = await fetch(`/api/accounts/${account.id}/current-npc`);
      if (!res.ok) throw new Error("Failed to fetch NPC");
      return res.json();
    },
    enabled: !!account?.id,
  });

  const { data: playerPets } = useQuery({
    queryKey: ["/api/accounts", account?.id, "pets"],
    queryFn: async () => {
      if (!account?.id) return [];
      const res = await fetch(`/api/accounts/${account.id}/pets`);
      if (!res.ok) throw new Error("Failed to fetch pets");
      return res.json();
    },
    enabled: !!account?.id,
  });

  const equipPetMutation = useMutation({
    mutationFn: async (petId: string | null) => {
      const res = await apiRequest("POST", `/api/accounts/${account?.id}/equip-pet`, { petId });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/accounts", account?.id, "current-npc"] });
      setShowPetSelect(false);
      toast({ title: "Pet equipped", description: "Your pet is ready for battle" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to equip pet", variant: "destructive" });
    },
  });

  const battleMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/accounts/${account?.id}/npc-battle`);
      return res.json();
    },
    onSuccess: (result) => {
      setBattleResult(result);
      queryClient.invalidateQueries({ queryKey: ["/api/accounts", account?.id, "current-npc"] });
      // Refresh the account so a loss immediately surfaces Ghost State / respawn.
      refetchAccount();

      // Update status effects and pet status
      if (currentNpc?.isBoss || currentNpc?.archetype === "champion") {
        const shouldApplyEffect = Math.random() < 0.2;
        if (shouldApplyEffect) {
          const types: ("stun" | "freeze" | "silence")[] = ["stun", "freeze", "silence"];
          const type = types[Math.floor(Math.random() * types.length)];
          const turns = Math.floor(Math.random() * 2) + 1;
          
          setStatusEffects(prev => {
            const existing = prev.find(e => e.type === type);
            if (existing) {
              return prev.map(e => e.type === type ? { ...e, turnsLeft: e.turnsLeft + turns } : e);
            }
            return [...prev, { type, turnsLeft: turns }];
          });

          toast({
            title: "Status Applied!",
            description: `${type === "stun" ? "😵 Stunned" : type === "freeze" ? "🧊 Frozen" : "🔇 Silenced"} for ${turns} turns!`,
            variant: "destructive"
          });
        }
      }

      // Handle turns and status effects decay
      setStatusEffects(prev => prev.map(e => ({ ...e, turnsLeft: e.turnsLeft - 1 })).filter(e => e.turnsLeft > 0));

      // Pet HP logic
      if (currentNpc?.equippedPet && !isPetFainted) {
        const damageToPlayer = result.npcPower > result.playerPower ? Math.floor((result.npcPower - result.playerPower) / 10) : 10;
        const petDamage = Math.floor(damageToPlayer * 0.1);
        
        setPetHP(prev => {
          const newHP = Math.max(0, prev.current - petDamage);
          if (newHP === 0 && prev.current > 0) {
            setIsPetFainted(true);
            toast({
              title: "Pet Fainted!",
              description: `Your pet ${currentNpc.equippedPet.name} has fainted! Pet bonus removed.`,
              variant: "destructive"
            });
          }
          return { ...prev, current: newHP };
        });
      }
    },
    onError: (error: any) => {
      const raw = String(error?.message ?? "");
      let description = "Battle failed";
      const jsonStart = raw.indexOf("{");
      if (jsonStart >= 0) {
        try {
          const body = JSON.parse(raw.slice(jsonStart));
          if (body?.message || body?.error) description = body.message || body.error;
        } catch {
          // keep the generic message
        }
      }
      toast({ title: "Error", description, variant: "destructive" });
    },
  });

  // Skip back to the deepest floor cleared before a prestige reset.
  const skipMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/accounts/${account?.id}/tower-skip`);
      return res.json();
    },
    onSuccess: (result) => {
      setBattleResult(null);
      queryClient.invalidateQueries({ queryKey: ["/api/accounts", account?.id, "current-npc"] });
      refetchAccount();
      toast({ title: "Skipped ahead", description: result.message || `You are now on Floor ${result.floor}.` });
    },
    onError: (error: any) => {
      const raw = String(error?.message ?? "");
      let description = "Failed to skip ahead";
      const jsonStart = raw.indexOf("{");
      if (jsonStart >= 0) {
        try {
          const body = JSON.parse(raw.slice(jsonStart));
          if (body?.message || body?.error) description = body.message || body.error;
        } catch {
          // keep the generic message
        }
      }
      toast({ title: "Error", description, variant: "destructive" });
    },
  });

  const startAutoFight = async () => {
    const count = parseInt(autoFightCount);
    if (isNaN(count) || count < 1) return;
    if (!currentNpc?.hasTroops) {
      toast({ title: "Army Required", description: `This floor needs ${Number(currentNpc?.requiredTroops || 0).toLocaleString()} troops in your army`, variant: "destructive" });
      return;
    }
    
    setIsAutoFighting(true);
    autoFightRef.current = true;
    setAutoFightProgress({ current: 0, total: count, wins: 0, losses: 0 });
    setBattleResult(null);

    let wins = 0;
    let losses = 0;

    for (let i = 0; i < count; i++) {
      if (!autoFightRef.current) break;
      
      try {
        const res = await apiRequest("POST", `/api/accounts/${account?.id}/npc-battle`);
        const result = await res.json();
        
        if (result.won) {
          wins++;
        } else {
          losses++;
        }
        
        setAutoFightProgress({ current: i + 1, total: count, wins, losses });
        
        if (!result.won && result.message?.includes("rank")) {
          toast({ title: "Auto-Fight Stopped", description: "Rank requirement not met", variant: "destructive" });
          break;
        }

        // Death ends the run: the player must respawn at base before fighting again.
        if (!result.won && result.deathPenalty) {
          toast({ title: "You Died", description: "Return to base to respawn before fighting again.", variant: "destructive" });
          break;
        }
        
        await new Promise(resolve => setTimeout(resolve, 300));
      } catch (error) {
        losses++;
        setAutoFightProgress({ current: i + 1, total: count, wins, losses });
        if (String((error as any)?.message ?? "").includes("Army required")) {
          toast({ title: "Auto-Fight Stopped", description: "Your army is too small for this floor", variant: "destructive" });
          break;
        }
      }
    }

    queryClient.invalidateQueries({ queryKey: ["/api/accounts", account?.id, "current-npc"] });
    await refetchAccount();
    setIsAutoFighting(false);
    autoFightRef.current = false;
    
    toast({ 
      title: "Auto-Fight Complete", 
      description: `${wins} wins, ${losses} losses` 
    });
  };

  const stopAutoFight = () => {
    autoFightRef.current = false;
    setIsAutoFighting(false);
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  if (!account || account.role !== "player" && account.role !== "admin") {
    return null;
  }

  const globalLevel = currentNpc ? (currentNpc.floor - 1) * 100 + currentNpc.level : 1;
  const levelProgress = currentNpc ? ((currentNpc.level - 1) / 99) * 100 : 0;

  return (
    <ZoneScene
      zoneName="NPC Battle"
      backdrop="/backdrops/tower.png"
      ambientClass="zone-ambient-tower"
      overlayOpacity={0.45}
    >
      <div className="game-page text-foreground">
      <header className="border-b border-border bg-card/80 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold font-serif text-primary">NPC Tower</h1>
            <nav className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate("/world-map")} data-testid="link-world-map">World Map</Button>
              <Button variant="ghost" size="sm" onClick={() => navigate("/shop")} data-testid="link-shop">Shop</Button>
              <Button variant="ghost" size="sm" onClick={() => navigate("/inventory")} data-testid="link-inventory">Inventory</Button>
              <Button variant="ghost" size="sm" onClick={() => navigate("/pets")} data-testid="link-pets">Pets</Button>
              <Button variant="secondary" size="sm" data-testid="link-npc-active">NPC Battle</Button>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{account.username}</span>
            <Button variant="ghost" size="sm" onClick={handleLogout} data-testid="button-logout">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 overflow-y-auto flex-1 sticky-container">
        <div className="max-w-4xl mx-auto">
          <div className="max-w-sm mb-6">
            <ZoneNPCPanel zoneId="mystic-tower" />
          </div>
          {currentNpc?.debuff && (
            <Card className="mb-6 border-red-500/50 bg-red-500/10">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base text-red-400">
                  <Skull className="w-5 h-5" />
                  Tower Curse — Floor {currentNpc.floor} drains your stats
                </CardTitle>
                <CardDescription className="text-red-300/80">
                  Every fight above floor 50 starts with these penalties carved out of your build.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-center">
                  {(["Str", "Def", "Spd", "Int", "Luck"] as const).map((stat) => (
                    <div key={stat} className="rounded-md bg-background/60 py-2">
                      <div className="text-xs text-muted-foreground">{stat.toUpperCase()}</div>
                      <div className="font-bold text-red-400">
                        -{currentNpc.debuff[stat].toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {currentNpc?.skipTarget && (
            <Card className="mb-6 border-primary/40 bg-primary/5">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base text-primary">
                  <ChevronRight className="w-5 h-5" />
                  Skip Ahead
                </CardTitle>
                <CardDescription>
                  You already climbed to Floor {currentNpc.highestFloor}. Skip the levels you have beaten before and jump straight to Floor {currentNpc.skipTarget}.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => skipMutation.mutate()} disabled={skipMutation.isPending} data-testid="button-skip-floor">
                  {skipMutation.isPending ? "Climbing..." : `Skip to Floor ${currentNpc.skipTarget}`}
                </Button>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-6 md:grid-cols-2 mb-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-primary" />
                  Current Progress
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Floor</span>
                  <Badge variant="outline" className="text-lg">{currentNpc?.floor || 1} / 1000</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Level</span>
                  <Badge variant="outline" className="text-lg">{currentNpc?.level || 1} / 100</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Global Level</span>
                  <span className="text-xl font-bold text-primary">{globalLevel.toLocaleString()}</span>
                </div>
                <div>
                  <div className="flex justify-between text-sm text-muted-foreground mb-1">
                    <span>Floor Progress</span>
                    <span>{currentNpc?.level || 1}%</span>
                  </div>
                  <Progress value={levelProgress} className="h-2" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sword className="w-5 h-5 text-primary" />
                  Your Stats
                </CardTitle>
                <div className="flex flex-wrap gap-2 mt-2">
                  {statusEffects.map(effect => (
                    <span key={effect.type} className={
                      effect.type === "stun" ? "bg-yellow-500" :
                      effect.type === "freeze" ? "bg-blue-500" :
                      "bg-purple-500"
                    } style={{padding:"2px 8px", borderRadius:4, fontSize:12, color:"white", marginRight:4}}>
                      {effect.type === "stun" ? "😵 Stunned" : effect.type === "freeze" ? "🧊 Frozen" : "🔇 Silenced"} ({effect.turnsLeft}t)
                    </span>
                  ))}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center text-lg">
                  <span className="text-muted-foreground">Total Power</span>
                  <span className={`font-bold ${statusEffects.some(e => e.type === "freeze") ? "text-blue-400" : "text-green-500"}`}>
                    {statusEffects.some(e => e.type === "freeze") 
                      ? Math.floor((currentNpc?.playerPower || 0) * 0.5).toLocaleString() 
                      : (currentNpc?.playerPower || 0).toLocaleString()}
                  </span>
                </div>
                {statusEffects.some(e => e.type === "freeze") && (
                  <div className="text-[10px] text-blue-400 font-bold animate-pulse">
                    🧊 FROZEN - Power reduced by 50%!
                  </div>
                )}
                <div className="text-xs text-muted-foreground italic">
                  *Includes base stats, equipped gear, weapon boosts, and pet power.
                </div>
                <div className="pt-2 border-t border-border">
                  <div className="flex justify-between text-sm">
                    <span>Rank</span>
                    <Badge variant="outline">{account.rank}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cat className="w-5 h-5 text-primary" />
                  Equipped Pet
                </CardTitle>
              </CardHeader>
              <CardContent>
                {currentNpc?.equippedPet ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{currentNpc.equippedPet.name}</span>
                      <Badge>{currentNpc.equippedPet.tier}</Badge>
                    </div>
                    
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span>🐾 HP</span>
                        <span>{petHP.current} / {petHP.max}</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                        <div 
                          className="bg-orange-500 h-full transition-all duration-300" 
                          style={{ width: `${(petHP.current / petHP.max) * 100}%` }}
                        />
                      </div>
                      {isPetFainted && (
                        <div className="text-[10px] text-destructive font-bold animate-pulse">
                          FAINTED - Bonus Disabled
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {currentNpc.equippedPet.elements.map((elem: string) => (
                        <Badge key={elem} variant="outline" className={`text-xs ${elementColors[elem] || ''}`}>
                          {elem}
                        </Badge>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>STR: {(currentNpc.equippedPet.stats as any)?.Str || 0}</div>
                      <div>SPD: {(currentNpc.equippedPet.stats as any)?.Spd || 0}</div>
                      <div>LUCK: {(currentNpc.equippedPet.stats as any)?.Luck || 0}</div>
                      <div>ELEM: {(currentNpc.equippedPet.stats as any)?.ElementalPower || 0}</div>
                    </div>
                    <Button variant="outline" size="sm" className="w-full" onClick={() => setShowPetSelect(true)} data-testid="button-change-pet">
                      Change Pet
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-muted-foreground mb-3">No pet equipped</p>
                    <Button onClick={() => setShowPetSelect(true)} data-testid="button-equip-pet">
                      <Cat className="w-4 h-4 mr-2" />
                      Equip Pet
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="flex justify-end mb-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/combat-log")} className="text-xs gap-1 opacity-70 hover:opacity-100">
              <ArrowLeftRight className="w-3 h-3" />
              Combat Log
            </Button>
          </div>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {currentNpc?.isBoss ? (
                  <>
                    <Crown className="w-6 h-6 text-yellow-500" />
                    <span className="text-yellow-500">{currentNpc?.name || "Floor Boss"}</span>
                  </>
                ) : (
                  <>
                    <Skull className="w-6 h-6 text-muted-foreground" />
                    <span>{currentNpc?.name || "Loading..."}</span>
                  </>
                )}
              </CardTitle>
              {currentNpc?.isBoss && currentNpc.bossAbility && (
                <CardDescription className="text-yellow-500/80">
                  <Sparkles className="w-4 h-4 inline mr-1" />
                  {currentNpc.bossAbility.name}: {currentNpc.bossAbility.description}
                </CardDescription>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-muted-foreground text-sm">Power</div>
                  <div className="text-2xl font-bold text-red-500">
                    {currentNpc?.power?.toLocaleString() || "?"}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground text-sm">Floor Range</div>
                  <div className="text-sm">
                    {currentNpc?.powerRange?.min.toLocaleString()} - {currentNpc?.powerRange?.max.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground text-sm">Type</div>
                  <Badge variant={currentNpc?.isBoss ? "default" : "secondary"}>
                    {currentNpc?.isBoss ? "BOSS" : "Normal"}
                  </Badge>
                </div>
                <div>
                  <div className="text-muted-foreground text-sm">Immunities</div>
                  <div className="flex flex-wrap gap-1 justify-center">
                    {currentNpc?.immuneElements?.length > 0 ? (
                      currentNpc.immuneElements.map((elem: string) => (
                        <Badge key={elem} variant="destructive" className="text-xs">
                          {elem}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">None</span>
                    )}
                  </div>
                </div>
              </div>

              {currentNpc?.requiredRank && !currentNpc?.canFight && (
                <div className="bg-destructive/20 border border-destructive/50 rounded-md p-3 text-center">
                  <div className="font-semibold text-destructive">Rank Too Low</div>
                  <p className="text-sm text-muted-foreground">
                    You need <span className="font-bold text-foreground">{currentNpc.requiredRank}</span> rank 
                    to fight level {globalLevel}+. Your current rank: {currentNpc.playerRank}
                  </p>
                </div>
              )}

              {currentNpc?.requiredTroops > 0 && (
                <div className={`rounded-md p-3 text-center border ${currentNpc?.hasTroops ? "bg-primary/10 border-primary/40" : "bg-destructive/20 border-destructive/50"}`}>
                  <div className={`font-semibold flex items-center justify-center gap-2 ${currentNpc?.hasTroops ? "text-primary" : "text-destructive"}`}>
                    <Users className="w-4 h-4" />
                    {currentNpc?.hasTroops ? "Army Ready" : "Army Required"}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Floor {currentNpc.floor} demands at least{" "}
                    <span className="font-bold text-foreground">{currentNpc.requiredTroops.toLocaleString()}</span> troops.
                    Your army: {Number(currentNpc.playerTroops || 0).toLocaleString()}
                  </p>
                  {!currentNpc?.hasTroops && (
                    <Button size="sm" variant="outline" className="mt-2" onClick={() => navigate("/barracks")} data-testid="link-barracks">
                      Recruit Troops
                    </Button>
                  )}
                </div>
              )}

                <Button 
                  size="lg" 
                  className="w-full" 
                  onClick={() => {
                    if (statusEffects.some(e => e.type === "stun")) {
                      toast({ title: "Stunned!", description: "You are stunned and must defend!", variant: "destructive" });
                    }
                    battleMutation.mutate();
                  }}
                  disabled={battleMutation.isPending || !currentNpc?.canFight || !currentNpc?.hasTroops || isAutoFighting || statusEffects.some(e => e.type === "stun")}
                  data-testid="button-battle"
                >
                  {battleMutation.isPending ? (
                    "Fighting..."
                  ) : statusEffects.some(e => e.type === "stun") ? (
                    "😵 Stunned!"
                  ) : !currentNpc?.canFight ? (
                    <>
                      <Shield className="w-5 h-5 mr-2" />
                      Rank Required: {currentNpc?.requiredRank}
                    </>
                  ) : !currentNpc?.hasTroops ? (
                    <>
                      <Users className="w-5 h-5 mr-2" />
                      Army Required: {Number(currentNpc?.requiredTroops || 0).toLocaleString()} troops
                    </>
                  ) : (
                    <>
                      <Sword className="w-5 h-5 mr-2" />
                      Challenge {currentNpc?.isBoss ? "Boss" : "NPC"}
                    </>
                  )}
                </Button>

              {currentNpc?.immuneElements?.length > 0 && (
                <div className="bg-destructive/10 border border-destructive/30 rounded-md p-3 text-sm">
                  <Shield className="w-4 h-4 inline mr-2 text-destructive" />
                  This NPC is immune to {currentNpc.immuneElements.join(", ")} elements. 
                  Your pet's elemental power won't count if it has any of these elements.
                </div>
              )}

              {currentNpc?.potentialRewards && (
                <div className="bg-primary/10 border border-primary/30 rounded-md p-3">
                  <div className="text-sm font-semibold mb-2">Victory Rewards:</div>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-sm">
                    <div className="flex items-center gap-1">
                      <span className="text-yellow-500">Gold:</span>
                      <span className="font-mono">{currentNpc.potentialRewards.gold.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-blue-400">TP:</span>
                      <span className="font-mono">{currentNpc.potentialRewards.trainingPoints.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-purple-400">Shards:</span>
                      <span className="font-mono">{currentNpc.potentialRewards.soulShards.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-green-400">Pet Exp:</span>
                      <span className="font-mono">{currentNpc.potentialRewards.petExp.toLocaleString()}</span>
                    </div>
                    {currentNpc.potentialRewards.runes > 0 && (
                      <div className="flex items-center gap-1">
                        <span className="text-red-400">Runes:</span>
                        <span className="font-mono">{currentNpc.potentialRewards.runes}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-4 pt-4 border-t border-border">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-yellow-500" />
                    <span className="font-semibold">Auto-Fight</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Battles:</span>
                    <Select value={autoFightCount} onValueChange={setAutoFightCount} disabled={isAutoFighting}>
                      <SelectTrigger className="w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5</SelectItem>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="25">25</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {isAutoFighting && (
                  <div className="mb-3 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Progress: {autoFightProgress.current}/{autoFightProgress.total}</span>
                      <span className="flex gap-3">
                        <span className="text-green-500">{autoFightProgress.wins} W</span>
                        <span className="text-red-500">{autoFightProgress.losses} L</span>
                      </span>
                    </div>
                    <Progress value={(autoFightProgress.current / autoFightProgress.total) * 100} className="h-2" />
                  </div>
                )}

                {isAutoFighting ? (
                  <Button 
                    variant="destructive" 
                    className="w-full" 
                    onClick={stopAutoFight}
                  >
                    <Square className="w-4 h-4 mr-2" />
                    Stop Auto-Fight
                  </Button>
                ) : (
                  <Button 
                    variant="outline" 
                    className="w-full" 
                    onClick={startAutoFight}
                    disabled={!currentNpc?.canFight || !currentNpc?.hasTroops || battleMutation.isPending}
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Start Auto-Fight ({autoFightCount} battles)
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tower Info</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p><strong>1,000 Floors</strong> - Each floor has 100 NPC levels; floors 1-100 end in a guardian at level 100</p>
                <p><strong>Tower of Ascension</strong> - Floors 101-500 are stat checks, with a boss every 10th floor; floors 501-1000 are boss-only, each with its own special skill</p>
                <p><strong>Power Scaling</strong> - NPCs scale with your level, so keep training to stay ahead</p>
                <p><strong>Tower Curse</strong> - Floors 51+ drain your Str, Def, Spd, Int and Luck every fight</p>
                <p><strong>Army Required</strong> - Floors 51+ demand at least 500 troops from your Barracks, rising to 20,000 by floor 100</p>
                <p><strong>Boss Fights</strong> - Bosses have max stats and special abilities</p>
                <p><strong>Elemental Immunity</strong> - Floor 2+ NPCs are immune to certain elements</p>
                <p><strong>Rewards</strong> - Earn gold, pet exp, and runes (floor guardians only) from victories</p>
                <p className="text-xs opacity-60">Note: NPC battles do not affect your win/loss record</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Dialog open={showPetSelect} onOpenChange={setShowPetSelect}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Select Pet for Battle</DialogTitle>
            <DialogDescription>Choose a pet to help you in NPC battles</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => equipPetMutation.mutate(null)}
              data-testid="button-unequip-pet"
            >
              <span className="text-muted-foreground">No Pet</span>
            </Button>
            {playerPets?.map((pet: any) => {
              const isEquipped = currentNpc?.equippedPet?.id === pet.id;
              const elements = pet.elements || [pet.element];
              return (
                <Button
                  key={pet.id}
                  variant={isEquipped ? "secondary" : "outline"}
                  className="w-full justify-between"
                  onClick={() => equipPetMutation.mutate(pet.id)}
                  data-testid={`button-select-pet-${pet.id}`}
                >
                  <div className="flex items-center gap-2">
                    <span>{pet.name}</span>
                    <Badge variant="outline">{pet.tier}</Badge>
                    {elements.map((elem: string) => (
                      <Badge key={elem} variant="outline" className={`text-xs ${elementColors[elem] || ''}`}>
                        {elem}
                      </Badge>
                    ))}
                  </div>
                  {isEquipped && <Check className="w-4 h-4 text-green-500" />}
                </Button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!battleResult} onOpenChange={() => setBattleResult(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className={`flex items-center gap-2 text-xl ${battleResult?.won ? "text-green-400" : "text-red-400"}`}>
              {battleResult?.won ? <Trophy className="w-6 h-6" /> : <Skull className="w-6 h-6" />}
              {battleResult?.won ? "Victory!" : "Defeated"}
              {battleResult?.isBoss && <Badge className="ml-1 bg-yellow-500 text-black text-xs">BOSS</Badge>}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">

            {/* Opponent header */}
            <div className="text-center text-sm text-muted-foreground">
              Floor {battleResult?.floor} · Level {battleResult?.level} · vs <span className="text-white font-semibold">{battleResult?.npcName}</span>
            </div>

            {/* VS Power comparison bars */}
            {(() => {
              const pp = battleResult?.playerPower || 1;
              const np = battleResult?.npcPower || 1;
              const total = pp + np;
              const playerPct = Math.round((pp / total) * 100);
              const npcPct = 100 - playerPct;
              return (
                <div className="rounded-lg border border-border/40 bg-black/30 p-3 space-y-2">
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-green-400">You  ·  {pp.toLocaleString()}</span>
                    <span className="text-muted-foreground">Power</span>
                    <span className="text-red-400">{np.toLocaleString()}  ·  {battleResult?.npcName}</span>
                  </div>
                  <div className="flex h-3 rounded-full overflow-hidden gap-0.5">
                    <div className="rounded-l-full transition-all" style={{ width: `${playerPct}%`, background: "linear-gradient(90deg, #22c55e, #16a34a)" }} />
                    <div className="rounded-r-full transition-all" style={{ width: `${npcPct}%`, background: "linear-gradient(90deg, #ef4444, #b91c1c)" }} />
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{playerPct}%</span>
                    <span>{npcPct}%</span>
                  </div>
                </div>
              );
            })()}

            {/* Combat stats row */}
            {battleResult?.combatDetails && (
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-black/30 border border-border/40 rounded p-2">
                  <div className="text-muted-foreground mb-0.5">Rounds</div>
                  <div className="font-bold text-white">{battleResult.combatDetails.rounds}</div>
                </div>
                <div className="bg-black/30 border border-border/40 rounded p-2">
                  <div className="text-muted-foreground mb-0.5">Dmg Dealt</div>
                  <div className="font-bold text-green-400">{(battleResult.combatDetails.totalDamageDealt || 0).toLocaleString()}</div>
                </div>
                <div className="bg-black/30 border border-border/40 rounded p-2">
                  <div className="text-muted-foreground mb-0.5">Dmg Taken</div>
                  <div className="font-bold text-red-400">{(battleResult.combatDetails.totalDamageTaken || 0).toLocaleString()}</div>
                </div>
              </div>
            )}

            {/* Combat highlights log */}
            {battleResult?.combatDetails?.highlights && battleResult.combatDetails.highlights.length > 0 && (
              <div className="rounded-lg border border-border/40 bg-black/30 p-2 space-y-1 max-h-36 overflow-y-auto">
                <div className="text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">⚔ Combat Log</div>
                {battleResult.combatDetails.highlights.map((round: any, ri: number) => (
                  round.effects && round.effects.map((effect: string, ei: number) => {
                    const isPlayer = round.attacker && !round.attacker.startsWith("npc");
                    const isSpell = effect.toLowerCase().includes("spell") || effect.toLowerCase().includes("aoe") || effect.toLowerCase().includes("casts");
                    const isCrit = effect.toLowerCase().includes("crit");
                    const isStatus = effect.toLowerCase().includes("stun") || effect.toLowerCase().includes("freeze") || effect.toLowerCase().includes("silence") || effect.toLowerCase().includes("poison") || effect.toLowerCase().includes("burn");
                    return (
                      <div
                        key={`${ri}-${ei}`}
                        className="text-xs px-2 py-0.5 rounded"
                        style={{
                          background: isSpell ? "rgba(139,92,246,0.15)" : isCrit ? "rgba(234,179,8,0.12)" : isStatus ? "rgba(239,68,68,0.12)" : isPlayer ? "rgba(34,197,94,0.08)" : "rgba(239,68,68,0.08)",
                          color: isSpell ? "#c084fc" : isCrit ? "#fbbf24" : isStatus ? "#f87171" : isPlayer ? "#86efac" : "#fca5a5",
                          borderLeft: `2px solid ${isSpell ? "#7c3aed" : isCrit ? "#ca8a04" : isStatus ? "#dc2626" : isPlayer ? "#16a34a" : "#dc2626"}`,
                        }}
                      >
                        {effect}
                      </div>
                    );
                  })
                ))}
              </div>
            )}

            {/* Pet info */}
            {battleResult?.equippedPet && (
              <div className="bg-muted/30 rounded-md p-2 text-xs flex items-center gap-2">
                <span className="text-lg">🐾</span>
                <div>
                  <span className="font-semibold">{battleResult.equippedPet.name}</span>
                  <span className="text-muted-foreground ml-1">· {battleResult.equippedPet.elements?.join(", ")}</span>
                  {battleResult.petElementImmune && <span className="text-red-400 ml-2">⊘ Immune blocked</span>}
                </div>
              </div>
            )}

            {/* Death penalty */}
            {!battleResult?.won && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-md p-3 space-y-1">
                <div className="font-bold text-red-400 text-sm flex items-center gap-1.5">
                  <Skull className="w-4 h-4" /> You Died!
                </div>
                <div className="text-xs space-y-0.5 text-red-300">
                  {battleResult?.deathPenalty ? (
                    <>
                      <p>Gold lost: <span className="font-mono text-yellow-400">{battleResult.deathPenalty.goldLost.toLocaleString()}</span></p>
                      <p>Durability damage: <span className="text-red-400">−{battleResult.deathPenalty.durabilityDamage} on equipped</span></p>
                    </>
                  ) : (
                    <p>~{Math.floor((account?.gold || 0) * 0.05).toLocaleString()} gold lost · Durability damaged</p>
                  )}
                  <p className="text-muted-foreground italic mt-1">👻 Return to base to respawn</p>
                </div>
              </div>
            )}

            {/* Rewards */}
            {battleResult?.won && (
              <div className="bg-green-500/10 border border-green-500/30 rounded-md p-3">
                <div className="font-semibold text-green-400 text-sm mb-2 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" /> Rewards Collected
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {battleResult.rewards.gold > 0 && (
                    <div className="flex items-center gap-1 bg-black/20 rounded px-2 py-1">
                      <span className="text-yellow-400">⬤</span>
                      <span className="text-yellow-300">+{battleResult.rewards.gold.toLocaleString()} Gold</span>
                    </div>
                  )}
                  {battleResult.rewards.trainingPoints > 0 && (
                    <div className="flex items-center gap-1 bg-black/20 rounded px-2 py-1">
                      <span className="text-blue-400">📘</span>
                      <span className="text-blue-300">+{battleResult.rewards.trainingPoints.toLocaleString()} TP</span>
                    </div>
                  )}
                  {battleResult.rewards.soulShards > 0 && (
                    <div className="flex items-center gap-1 bg-black/20 rounded px-2 py-1">
                      <span className="text-purple-400">💎</span>
                      <span className="text-purple-300">+{battleResult.rewards.soulShards.toLocaleString()} Shards</span>
                    </div>
                  )}
                  {battleResult.rewards.petExp > 0 && (
                    <div className="flex items-center gap-1 bg-black/20 rounded px-2 py-1">
                      <span className="text-green-400">🐾</span>
                      <span className="text-green-300">+{battleResult.rewards.petExp.toLocaleString()} Pet XP</span>
                    </div>
                  )}
                  {battleResult.rewards.runes > 0 && (
                    <div className="flex items-center gap-1 bg-black/20 rounded px-2 py-1">
                      <span className="text-red-400">🔷</span>
                      <span className="text-red-300">+{battleResult.rewards.runes.toLocaleString()} Runes</span>
                    </div>
                  )}
                </div>
                {battleResult.newFloor > battleResult.floor && (
                  <div className="mt-2 text-green-400 font-bold text-sm animate-pulse">
                    🎉 Advanced to Floor {battleResult.newFloor}!
                  </div>
                )}
              </div>
            )}

            <Button className="w-full" onClick={() => setBattleResult(null)} data-testid="button-close-result">
              Continue
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </ZoneScene>
  );
}
