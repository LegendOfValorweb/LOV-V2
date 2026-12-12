import { useMemo, useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Pet, PetTier, PetElement, PetFoodItem } from "@shared/schema";
import { petTierConfig, petTiers, petElements, petFoodItems } from "@shared/schema";
import { useGame } from "@/lib/game-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { 
  Heart, Package, ShoppingBag, LogOut, Swords, Calendar, 
  Sparkles, Zap, Clover, Flame, ArrowUp, Plus, Minus, Target, ScrollText, Trophy, Coins, GitMerge, ArrowLeftRight, Palette, Pencil
} from "lucide-react";
import { PET_RENAME_COST } from "@shared/balance";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ZoneScene } from "@/components/zone-scene";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function isValidPetTier(tier: string): tier is PetTier {
  return petTiers.includes(tier as PetTier);
}

function isValidPet(data: unknown): data is Pet {
  return (
    typeof data === 'object' &&
    data !== null &&
    'id' in data &&
    'name' in data &&
    'tier' in data &&
    typeof (data as Pet).id === 'string' &&
    typeof (data as Pet).name === 'string' &&
    typeof (data as Pet).tier === 'string'
  );
}

const tierColors: Record<PetTier, string> = {
  egg: "bg-gray-500/20 text-gray-400 border-gray-500/30",
  baby: "bg-green-500/20 text-green-400 border-green-500/30",
  teen: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  adult: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  legend: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  mythic: "bg-pink-500/20 text-pink-400 border-pink-500/30",
};

const tierEmojis: Record<PetTier, string> = {
  egg: "🥚",
  baby: "🐣",
  teen: "🐥",
  adult: "🦅",
  legend: "🌟",
  mythic: "🔥",
};

const elementColors: Record<string, string> = {
  Fire: "text-red-500",
  Water: "text-blue-500",
  Earth: "text-amber-600",
  Air: "text-sky-400",
  Lightning: "text-yellow-400",
  Ice: "text-cyan-300",
  Nature: "text-green-500",
  Dark: "text-purple-600",
  Light: "text-yellow-200",
  Arcana: "text-violet-500",
  Chrono: "text-indigo-400",
  Plasma: "text-pink-500",
  Void: "text-gray-600",
  Aether: "text-teal-400",
  Hybrid: "text-orange-500",
  "Elemental Convergence": "text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-blue-500 to-green-500",
  Time: "text-amber-400",
  Space: "text-indigo-600",
  Soul: "text-cyan-400",
  Mind: "text-pink-400",
};

export default function Pets() {
  const [, navigate] = useLocation();
  const { account, setAccount, logout } = useGame();
  const { toast } = useToast();
  const [feedDialog, setFeedDialog] = useState<Pet | null>(null);
  const [selectedFood, setSelectedFood] = useState<PetFoodItem | null>(null);
  const [isFeeding, setIsFeeding] = useState(false);
  const [expFeedAmount, setExpFeedAmount] = useState(100);
  const [isEvolving, setIsEvolving] = useState(false);
  const [mergeDialogOpen, setMergeDialogOpen] = useState(false);
  const [mergePet1, setMergePet1] = useState<Pet | null>(null);
  const [mergePet2, setMergePet2] = useState<Pet | null>(null);
  const [isMerging, setIsMerging] = useState(false);
  const [trainStatDialog, setTrainStatDialog] = useState<Pet | null>(null);
  const [isTrainingPetStat, setIsTrainingPetStat] = useState(false);
  const [bondDialog, setBondDialog] = useState<Pet | null>(null);
  const [isBonding, setIsBonding] = useState(false);
  const [rebirthDialog, setRebirthDialog] = useState<Pet | null>(null);
  const [isRebirthing, setIsRebirthing] = useState(false);
  const [personalityDialog, setPersonalityDialog] = useState<Pet | null>(null);
  const [skinDialog, setSkinDialog] = useState<Pet | null>(null);
  const [isSettingSkin, setIsSettingSkin] = useState(false);
  const [renameDialog, setRenameDialog] = useState<Pet | null>(null);
  const [renameName, setRenameName] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [mercenaryDialog, setMercenaryDialog] = useState<Pet | null>(null);
  const [mercenaryDuration, setMercenaryDuration] = useState(1);
  const [isDeployingMercenary, setIsDeployingMercenary] = useState(false);
  const [isCollectingReward, setIsCollectingReward] = useState(false);

  const { data: playerPets = [], isLoading: petsLoading, refetch: refetchPets } = useQuery<Pet[]>({
    queryKey: ["/api/accounts", account?.id, "pets"],
    queryFn: async () => {
      if (!account?.id) return [];
      const res = await fetch(`/api/accounts/${account.id}/pets`);
      return res.json();
    },
    enabled: !!account?.id,
  });

  interface PetSkin {
    id: string;
    name: string;
    cost: number;
  }

  const { data: petSkins = [] } = useQuery<PetSkin[]>({
    queryKey: ["/api/pet-skins"],
    queryFn: async () => {
      const res = await fetch("/api/pet-skins");
      return res.json();
    },
  });

  const petsByTier = useMemo(() => {
    const grouped: Record<PetTier, Pet[]> = {
      egg: [],
      baby: [],
      teen: [],
      adult: [],
      legend: [],
      mythic: [],
    };
    
    playerPets.forEach(pet => {
      const tier = pet.tier;
      if (isValidPetTier(tier) && grouped[tier]) {
        grouped[tier].push(pet);
      }
    });
    
    return grouped;
  }, [playerPets]);

  useEffect(() => {
    if (!account?.id) return;

    const eventSource = new EventSource(`/api/player/events?accountId=${account.id}`);

    eventSource.addEventListener("petAdded", (event) => {
      const parsed = JSON.parse(event.data);
      if (!isValidPet(parsed)) return;
      const newPet = parsed;
      queryClient.setQueryData<Pet[]>(["/api/accounts", account.id, "pets"], (old) => {
        if (!old) return [newPet];
        if (old.find(p => p.id === newPet.id)) return old;
        return [...old, newPet];
      });
      toast({
        title: "New Pet Received!",
        description: `${newPet.name} has joined your collection.`,
      });
    });

    eventSource.addEventListener("petUpdated", (event) => {
      const parsed = JSON.parse(event.data);
      if (!isValidPet(parsed)) return;
      const updatedPet = parsed;
      queryClient.setQueryData<Pet[]>(["/api/accounts", account.id, "pets"], (old) => {
        if (!old) return [updatedPet];
        return old.map(p => p.id === updatedPet.id ? updatedPet : p);
      });
    });

    eventSource.addEventListener("petRemoved", (event) => {
      const { petId } = JSON.parse(event.data);
      queryClient.setQueryData<Pet[]>(["/api/accounts", account.id, "pets"], (old) => {
        if (!old) return [];
        return old.filter(p => p.id !== petId);
      });
      toast({
        title: "Pet Removed",
        description: "A pet has been removed from your collection.",
      });
    });

    eventSource.onerror = () => {
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [account?.id, toast]);

  const handleFeed = async (food: PetFoodItem) => {
    if (!feedDialog || !account) return;
    
    setIsFeeding(true);
    try {
      const res = await apiRequest("POST", `/api/pets/${feedDialog.id}/feed`, { 
        accountId: account.id,
        foodId: food.id 
      });
      await res.json();
      
      await refetchPets();
      const accountRes = await apiRequest("GET", `/api/accounts/${account.id}`);
      setAccount(await accountRes.json());
      
      toast({
        title: "Pet Fed!",
        description: `Used ${food.name} to add ${food.exp} EXP to ${feedDialog.name}.`,
      });
      setFeedDialog(null);
      setSelectedFood(null);
    } catch (error: any) {
      const errorData = await error.json?.() || { error: "Could not feed pet." };
      toast({
        title: "Feed Failed",
        description: errorData.error || "Could not feed pet.",
        variant: "destructive",
      });
    } finally {
      setIsFeeding(false);
    }
  };

  const handleFeedWithExp = async () => {
    if (!feedDialog || !account || expFeedAmount <= 0) return;
    
    setIsFeeding(true);
    try {
      const res = await apiRequest("POST", `/api/pets/${feedDialog.id}/feed-exp`, { 
        accountId: account.id,
        amount: expFeedAmount
      });
      await res.json();
      
      await refetchPets();
      const accountRes = await apiRequest("GET", `/api/accounts/${account.id}`);
      setAccount(await accountRes.json());
      
      toast({
        title: "Pet Fed!",
        description: `Added ${expFeedAmount.toLocaleString()} EXP to ${feedDialog.name}.`,
      });
      setFeedDialog(null);
      setSelectedFood(null);
      setExpFeedAmount(100);
    } catch (error: any) {
      const errorData = await error.json?.() || { error: "Could not feed pet." };
      toast({
        title: "Feed Failed",
        description: errorData.error || "Could not feed pet.",
        variant: "destructive",
      });
    } finally {
      setIsFeeding(false);
    }
  };

  const handleEvolve = async (pet: Pet) => {
    if (!account) return;
    
    setIsEvolving(true);
    try {
      const res = await apiRequest("POST", `/api/pets/${pet.id}/evolve`);
      const { pet: updatedPet, account: updatedAccount } = await res.json();
      
      await refetchPets();
      setAccount(updatedAccount);
      
      toast({
        title: "Evolution Complete!",
        description: `${pet.name} evolved to ${updatedPet.tier}!`,
      });
    } catch (error: any) {
      const errorData = await error.json?.() || { error: "Could not evolve pet." };
      toast({
        title: "Evolution Failed",
        description: errorData.error,
        variant: "destructive",
      });
    } finally {
      setIsEvolving(false);
    }
  };

  const handleMerge = async () => {
    if (!account || !mergePet1 || !mergePet2) return;
    
    setIsMerging(true);
    try {
      const res = await apiRequest("POST", `/api/accounts/${account.id}/pets/merge`, {
        petId1: mergePet1.id,
        petId2: mergePet2.id,
      });
      const result = await res.json();
      
      await refetchPets();
      const accountRes = await apiRequest("GET", `/api/accounts/${account.id}`);
      setAccount(await accountRes.json());
      
      toast({
        title: "Pets Merged!",
        description: `Created a powerful new egg: ${result.newPet.name}`,
      });
      setMergeDialogOpen(false);
      setMergePet1(null);
      setMergePet2(null);
    } catch (error: any) {
      const errorData = await error.json?.() || { error: "Could not merge pets." };
      toast({
        title: "Merge Failed",
        description: errorData.error,
        variant: "destructive",
      });
    } finally {
      setIsMerging(false);
    }
  };

  const mythicPets = playerPets.filter(p => p.tier === "mythic");

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleTrainPetStat = async (stat: string, amount: number) => {
    if (!trainStatDialog || !account) return;
    
    const shardCost = amount * 10;
    if ((account.soulShards || 0) < shardCost) {
      toast({
        title: "Insufficient Soul Shards",
        description: `You need ${shardCost} Soul Shards to train ${stat} by ${amount}.`,
        variant: "destructive",
      });
      return;
    }
    
    setIsTrainingPetStat(true);
    try {
      const res = await apiRequest("POST", `/api/pets/${trainStatDialog.id}/boost-stat`, {
        accountId: account.id,
        stat,
        amount
      });
      const data = await res.json();
      
      const accountRes = await apiRequest("GET", `/api/accounts/${account.id}`);
      setAccount(await accountRes.json());
      await refetchPets();
      
      if (data.pet) {
        setTrainStatDialog(data.pet);
      }
      
      toast({
        title: "Pet Stat Trained!",
        description: `+${amount} ${stat} for ${shardCost} Soul Shards.`,
      });
    } catch (error) {
      toast({
        title: "Training Failed",
        description: "Could not train pet stat.",
        variant: "destructive",
      });
    } finally {
      setIsTrainingPetStat(false);
    }
  };

  const handleBond = async (pet: Pet) => {
    if (!account) return;
    setIsBonding(true);
    try {
      const res = await apiRequest("POST", `/api/pets/${pet.id}/bond`, { accountId: account.id });
      const data = await res.json();
      
      await refetchPets();
      const accountRes = await apiRequest("GET", `/api/accounts/${account.id}`);
      setAccount(await accountRes.json());
      
      toast({
        title: "Bond Strengthened!",
        description: `${data.message}${data.statBonus ? ` (${data.statBonus})` : ''} Bond level: ${data.bondLevel}`,
      });
      setBondDialog(null);
    } catch (error: any) {
      const errorData = await error.json?.() || { error: "Could not bond with pet." };
      toast({
        title: "Bonding Failed",
        description: errorData.error,
        variant: "destructive",
      });
    } finally {
      setIsBonding(false);
    }
  };

  const handleRebirth = async (pet: Pet) => {
    if (!account) return;
    setIsRebirthing(true);
    try {
      const res = await apiRequest("POST", `/api/pets/${pet.id}/rebirth`, { accountId: account.id });
      const data = await res.json();
      
      await refetchPets();
      const accountRes = await apiRequest("GET", `/api/accounts/${account.id}`);
      setAccount(await accountRes.json());
      
      toast({
        title: "Rebirth Complete!",
        description: `${data.message} ${data.rebirthBonus}`,
      });
      setRebirthDialog(null);
    } catch (error: any) {
      const errorData = await error.json?.() || { error: "Could not rebirth pet." };
      toast({
        title: "Rebirth Failed",
        description: errorData.error,
        variant: "destructive",
      });
    } finally {
      setIsRebirthing(false);
    }
  };

  const handleSetPersonality = async (pet: Pet, personality: string) => {
    if (!account) return;
    try {
      const res = await apiRequest("PATCH", `/api/pets/${pet.id}/personality`, { 
        accountId: account.id, 
        personality 
      });
      const data = await res.json();
      
      await refetchPets();
      
      toast({
        title: "Personality Set!",
        description: `${pet.name} now has a ${personality} personality.`,
      });
      setPersonalityDialog(null);
    } catch (error: any) {
      toast({
        title: "Failed",
        description: "Could not set personality.",
        variant: "destructive",
      });
    }
  };

  const handleSetSkin = async (pet: Pet, skin: string) => {
    if (!account) return;
    setIsSettingSkin(true);
    try {
      const res = await apiRequest("PATCH", `/api/pets/${pet.id}/skin`, { 
        accountId: account.id, 
        skin 
      });
      const data = await res.json();
      
      await refetchPets();
      
      toast({
        title: "Skin Applied!",
        description: data.message,
      });
      setSkinDialog(null);
    } catch (error: any) {
      toast({
        title: "Failed",
        description: error.message || "Could not set skin.",
        variant: "destructive",
      });
    } finally {
      setIsSettingSkin(false);
    }
  };

  const openRenameDialog = (pet: Pet) => {
    setRenameDialog(pet);
    setRenameName(pet.name);
  };

  const handleRenamePet = async () => {
    if (!account || !renameDialog) return;
    const newName = renameName.trim();
    if (newName.length < 2) {
      toast({
        title: "Name too short",
        description: "A pet name needs at least 2 characters.",
        variant: "destructive",
      });
      return;
    }
    setIsRenaming(true);
    try {
      const res = await apiRequest("PATCH", `/api/pets/${renameDialog.id}/name`, {
        accountId: account.id,
        name: newName,
      });
      const data = await res.json();
      await refetchPets();
      const accountRes = await apiRequest("GET", `/api/accounts/${account.id}`);
      setAccount(await accountRes.json());
      toast({ title: "Pet renamed!", description: data.message });
      setRenameDialog(null);
    } catch (error: any) {
      let description = "Could not rename pet.";
      const raw = String(error?.message ?? "");
      try {
        description = JSON.parse(raw.slice(raw.indexOf("{"))).error ?? description;
      } catch {}
      toast({ title: "Rename failed", description, variant: "destructive" });
    } finally {
      setIsRenaming(false);
    }
  };

  const handleDeployMercenary = async () => {
    if (!mercenaryDialog || !account) return;
    setIsDeployingMercenary(true);
    try {
      const res = await apiRequest("POST", `/api/pets/${mercenaryDialog.id}/mercenary`, {
        accountId: account.id,
        durationHours: mercenaryDuration
      });
      const data = await res.json();
      
      await refetchPets();
      toast({
        title: "Pet Deployed!",
        description: data.message,
      });
      setMercenaryDialog(null);
    } catch (error: any) {
      const errorData = await error.json?.() || { error: "Failed to deploy mercenary" };
      toast({
        title: "Deployment Failed",
        description: errorData.error,
        variant: "destructive",
      });
    } finally {
      setIsDeployingMercenary(false);
    }
  };

  const handleCollectMercenary = async (pet: Pet) => {
    if (!account) return;
    setIsCollectingReward(true);
    try {
      const res = await apiRequest("POST", `/api/pets/${pet.id}/collect-mercenary`, {
        accountId: account.id
      });
      const data = await res.json();
      
      await refetchPets();
      const accountRes = await apiRequest("GET", `/api/accounts/${account.id}`);
      setAccount(await accountRes.json());
      
      toast({
        title: "Reward Collected!",
        description: data.message,
      });
    } catch (error: any) {
      const errorData = await error.json?.() || { error: "Failed to collect reward" };
      toast({
        title: "Collection Failed",
        description: errorData.error,
        variant: "destructive",
      });
    } finally {
      setIsCollectingReward(false);
    }
  };

  if (!account || account.role !== "player" && account.role !== "admin") {
    navigate("/");
    return null;
  }

  const renderPetCard = (pet: Pet) => {
    const tier = pet.tier;
    if (!isValidPetTier(tier)) return null;
    const config = petTierConfig[tier];
    const stats = pet.stats ?? { Str: 1, Spd: 1, Luck: 1, ElementalPower: 1 };
    const expProgress = config.maxExp ? (pet.exp / config.maxExp) * 100 : 100;
    const canEvolve = config.maxExp !== null && pet.exp >= config.maxExp;

    const petSkin = pet.skin || "default";
    const skinImagePath = `/skins/pet/${petSkin}.png`;

    const isMercenary = pet.mercenaryUntil && new Date(pet.mercenaryUntil) > new Date();
    const isMercenaryFinished = pet.mercenaryUntil && new Date(pet.mercenaryUntil) <= new Date();

    return (
      <Card key={pet.id} className={`border ${tierColors[tier]} ${isMercenary ? 'opacity-70' : ''}`}>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <img 
                src={skinImagePath}
                alt={`${pet.name} skin`}
                className="w-12 h-12 rounded-lg border border-primary/50 object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/skins/pet/default.png";
                }}
              />
              <span className="truncate">{pet.name}</span>
            </span>
            <div className="flex flex-col items-end gap-1">
              <Badge className={tierColors[tier]} data-testid={`badge-pet-tier-${pet.id}`}>
                {tier.charAt(0).toUpperCase() + tier.slice(1)}
              </Badge>
              {isMercenary && (
                <Badge variant="secondary" className="text-[10px] py-0">
                  Mercenary
                </Badge>
              )}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {isMercenary ? (
            <div className="space-y-2 py-2">
              <div className="text-xs text-center text-muted-foreground flex items-center justify-center gap-1">
                <Calendar className="w-3 h-3" />
                Mission ends: {new Date(pet.mercenaryUntil!).toLocaleString()}
              </div>
              <Progress 
                value={Math.max(0, Math.min(100, (1 - (new Date(pet.mercenaryUntil!).getTime() - Date.now()) / (24 * 60 * 60 * 1000)) * 100))} 
                className="h-1" 
              />
            </div>
          ) : isMercenaryFinished ? (
            <Button 
              className="w-full bg-green-600 hover:bg-green-700" 
              onClick={() => handleCollectMercenary(pet)}
              disabled={isCollectingReward}
            >
              <Coins className="w-4 h-4 mr-2" />
              Collect {pet.mercenaryRewardGold?.toLocaleString()} Gold
            </Button>
          ) : (
            <>
              <div className="flex flex-wrap gap-1 mb-2">
                {(pet.elements || [pet.element]).map((elem: string) => (
                  <Badge key={elem} variant="outline" className={`text-xs ${elementColors[elem] || 'text-muted-foreground'}`}>
                    {elem}
                  </Badge>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1">
                  <Zap className="w-3 h-3 text-red-400" />
                  <span>STR: {stats.Str}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-blue-400" />
                  <span>SPD: {stats.Spd}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clover className="w-3 h-3 text-green-400" />
                  <span>LUCK: {stats.Luck}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Flame className="w-3 h-3 text-orange-400" />
                  <span>ELEM: {stats.ElementalPower}</span>
                </div>
              </div>

              {config.maxExp !== null && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>EXP</span>
                    <span>{pet.exp} / {config.maxExp}</span>
                  </div>
                  <Progress value={expProgress} className="h-2" />
                </div>
              )}

              <div className="flex gap-2 flex-wrap">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setFeedDialog(pet)}
                  disabled={account.gold <= 0 && (account.petExp || 0) <= 0}
                  data-testid={`button-feed-${pet.id}`}
                >
                  <Heart className="w-3 h-3 mr-1" />
                  Feed
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => setTrainStatDialog(pet)}
                  disabled={(account.soulShards || 0) < 10}
                  data-testid={`button-train-${pet.id}`}
                >
                  <Sparkles className="w-3 h-3 mr-1 text-purple-400" />
                  Train
                </Button>
                {canEvolve && config.evolutionCost !== null && (
                  <Button
                    size="sm"
                    className="flex-1 bg-gradient-to-r from-yellow-600 to-orange-600"
                    onClick={() => handleEvolve(pet)}
                    disabled={isEvolving || account.gold < config.evolutionCost}
                    data-testid={`button-evolve-${pet.id}`}
                  >
                    <ArrowUp className="w-3 h-3 mr-1" />
                    Evolve ({config.evolutionCost.toLocaleString()}g)
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setBondDialog(pet)}
                  disabled={(account.soulGins || 0) < 100}
                >
                  <Heart className="w-3 h-3 mr-1 text-pink-400" />
                  Bond
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setPersonalityDialog(pet)}
                  title="Personality"
                >
                  <Sparkles className="w-3 h-3" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSkinDialog(pet)}
                  title="Change Skin"
                >
                  <Palette className="w-3 h-3" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => openRenameDialog(pet)}
                  title={`Rename (${PET_RENAME_COST.toLocaleString()} gold)`}
                  data-testid={`button-rename-${pet.id}`}
                >
                  <Pencil className="w-3 h-3" />
                </Button>
                {tier === "mythic" && (
                  <Button
                    size="sm"
                    className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600"
                    onClick={() => setRebirthDialog(pet)}
                    disabled={account.gold < 500000000}
                  >
                    <ArrowLeftRight className="w-3 h-3 mr-1" />
                    Rebirth
                  </Button>
                )}
                {account.equippedPetId !== pet.id && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 border-yellow-500/50 text-yellow-500"
                    onClick={() => setMercenaryDialog(pet)}
                  >
                    <Swords className="w-3 h-3 mr-1" />
                    Loan
                  </Button>
                )}
              </div>
            </>
          )}
          {pet.isFainted && !isMercenary && (
            <div className="bg-red-500/20 border border-red-500/30 rounded p-2 text-xs text-red-400 flex items-center justify-between">
              <span>⚠️ Fainted - Cannot use in combat</span>
              <Button
                size="sm"
                variant="destructive"
                className="h-6 text-xs"
                onClick={async () => {
                  try {
                    const res = await apiRequest("POST", `/api/pets/${pet.id}/revive`, { accountId: account.id });
                    const data = await res.json();
                    await refetchPets();
                    const accountRes = await apiRequest("GET", `/api/accounts/${account.id}`);
                    setAccount(await accountRes.json());
                    toast({ title: "Pet Revived!", description: data.message });
                  } catch (error: any) {
                    const errorData = await error.json?.() || { error: "Failed" };
                    toast({ title: "Revive Failed", description: errorData.error, variant: "destructive" });
                  }
                }}
              >
                Revive (500g)
              </Button>
            </div>
          )}
          {(pet as any).mutationTrait && (
            <div className="bg-purple-500/10 border border-purple-500/30 rounded p-1.5 text-xs text-purple-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>Mutation: {(pet as any).mutationTrait.replace(/_/g, ' ')}</span>
            </div>
          )}
          {(pet as any).tempElement && (pet as any).tempElementExpires && new Date((pet as any).tempElementExpires) > new Date() && (
            <div className="bg-cyan-500/10 border border-cyan-500/30 rounded p-1.5 text-xs text-cyan-400 flex items-center gap-1">
              <Flame className="w-3 h-3" />
              <span>Temp Element: {(pet as any).tempElement} (expires {new Date((pet as any).tempElementExpires).toLocaleTimeString()})</span>
            </div>
          )}
          <div className="text-xs text-muted-foreground mt-2 flex items-center gap-2 flex-wrap">
            <span>Bond: {pet.bondLevel || 0}</span>
            {(pet.rebirthCount || 0) > 0 && (
              <Badge variant="secondary" className="text-xs">
                Rebirth x{pet.rebirthCount}
              </Badge>
            )}
            {pet.personality && (
              <Badge variant="outline" className="text-xs capitalize">
                {pet.personality}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <ZoneScene
      zoneName="Pet Sanctuary"
      backdrop="/backdrops/pets.png"
      ambientClass="zone-ambient-forest"
      overlayOpacity={0.4}
    >
      <div className="game-page p-4">
      <header className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <h1 className="font-serif text-xl font-bold text-foreground" data-testid="text-pets-title">
                My Pets
              </h1>
              <div className="hidden sm:flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => navigate("/world-map")} data-testid="link-world-map">
                  World Map
                </Button>
                <Button variant="ghost" size="sm" onClick={() => navigate("/shop")} data-testid="link-shop">
                  <ShoppingBag className="w-4 h-4 mr-1.5" />Shop
                </Button>
                <Button variant="ghost" size="sm" onClick={() => navigate("/inventory")} data-testid="link-inventory">
                  <Package className="w-4 h-4 mr-1.5" />Inventory
                </Button>
                <Button variant="ghost" size="sm" onClick={() => navigate("/guild")} data-testid="link-guild">
                  <Target className="w-4 h-4 mr-1.5" />Guild
                </Button>
                <Button variant="ghost" size="sm" onClick={() => navigate("/skills")} data-testid="link-skills">
                  <Sparkles className="w-4 h-4 mr-1.5" />Skills
                </Button>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm">
                <Badge variant="outline" className="bg-tier-x/10 text-tier-x border-tier-x/30">
                  <Heart className="w-3 h-3 mr-1" />
                  {account.petExp || 0} Pet EXP
                </Badge>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout} data-testid="button-logout">
                <LogOut className="w-4 h-4 mr-2" />Logout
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
            <Button variant="ghost" size="sm" onClick={() => navigate("/challenges")}>
              <Swords className="w-4 h-4 mr-1" />Challenges
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        {petsLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading pets...</p>
          </div>
        ) : playerPets.length === 0 ? (
          <div className="text-center py-12">
            <Heart className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">You don't have any pets yet.</p>
          </div>
        ) : (
          petTiers.map(tier => {
            const petsInTier = petsByTier[tier];
            if (petsInTier.length === 0) return null;

            return (
              <section key={tier}>
                <h2 className="font-serif text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                  <span className="text-xl">{tierEmojis[tier]}</span>
                  {tier.charAt(0).toUpperCase() + tier.slice(1)} ({petsInTier.length})
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {petsInTier.map(renderPetCard)}
                </div>
              </section>
            );
          })
        )}
      </main>

      {mythicPets.length >= 2 && (
        <div className="absolute bottom-6 right-6 z-50">
          <Button
            size="lg"
            onClick={() => setMergeDialogOpen(true)}
            className="shadow-lg bg-pink-600 hover:bg-pink-700"
            data-testid="button-open-merge"
          >
            <GitMerge className="w-5 h-5 mr-2" />
            Merge Mythic Pets
          </Button>
        </div>
      )}

      <Dialog open={mergeDialogOpen} onOpenChange={(open) => { 
        setMergeDialogOpen(open); 
        if (!open) { setMergePet1(null); setMergePet2(null); }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif flex items-center gap-2">
              <GitMerge className="w-5 h-5 text-pink-500" />
              Merge Mythic Pets
            </DialogTitle>
            <DialogDescription>
              Combine two mythic pets to create a powerful new egg with combined elements and boosted stats.
              Cost: 1,000,000,000 Gold
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between p-3 rounded-md bg-yellow-500/10 border border-yellow-500/20">
              <span className="text-sm font-medium flex items-center gap-2">
                <Coins className="w-4 h-4 text-yellow-500" />
                Your Gold
              </span>
              <span className={`font-mono font-bold ${account.gold >= 1000000000 ? 'text-green-500' : 'text-red-500'}`}>
                {account.gold.toLocaleString()}
              </span>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium mb-2 block">First Mythic Pet</label>
                <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                  {mythicPets.filter(p => p.id !== mergePet2?.id).map(pet => (
                    <Button
                      key={pet.id}
                      variant={mergePet1?.id === pet.id ? "default" : "outline"}
                      size="sm"
                      onClick={() => setMergePet1(pet)}
                      className="justify-start"
                      data-testid={`button-select-pet1-${pet.id}`}
                    >
                      {pet.name}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Second Mythic Pet</label>
                <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                  {mythicPets.filter(p => p.id !== mergePet1?.id).map(pet => (
                    <Button
                      key={pet.id}
                      variant={mergePet2?.id === pet.id ? "default" : "outline"}
                      size="sm"
                      onClick={() => setMergePet2(pet)}
                      className="justify-start"
                      data-testid={`button-select-pet2-${pet.id}`}
                    >
                      {pet.name}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            {mergePet1 && mergePet2 && (
              <div className="p-3 rounded-lg bg-pink-500/10 border border-pink-500/30">
                <p className="text-sm font-medium text-pink-400 mb-2">Combined Elements:</p>
                <div className="flex flex-wrap gap-1">
                  {Array.from(new Set([
                    ...(mergePet1.elements ?? [mergePet1.element]),
                    ...(mergePet2.elements ?? [mergePet2.element])
                  ])).map((elem: string) => (
                    <Badge key={elem} variant="outline" className={`text-xs ${elementColors[elem] || ''}`}>
                      {elem}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setMergeDialogOpen(false); setMergePet1(null); setMergePet2(null); }}>
              Cancel
            </Button>
            <Button 
              onClick={handleMerge} 
              disabled={isMerging || !mergePet1 || !mergePet2 || account.gold < 1000000000}
              className="bg-pink-600 hover:bg-pink-700"
              data-testid="button-confirm-merge"
            >
              {isMerging ? "Merging..." : "Merge (1B Gold)"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!feedDialog} onOpenChange={() => { setFeedDialog(null); setSelectedFood(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif">Feed {feedDialog?.name}</DialogTitle>
            <DialogDescription>
              Use your Pet EXP or buy food with gold to increase your pet's experience.
            </DialogDescription>
          </DialogHeader>
          {feedDialog && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center justify-between p-3 rounded-md bg-yellow-500/10 border border-yellow-500/20">
                  <span className="text-sm font-medium">Gold</span>
                  <span className="font-mono font-bold text-yellow-500">{(account.gold || 0).toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-md bg-purple-500/10 border border-purple-500/20">
                  <span className="text-sm font-medium">Pet EXP</span>
                  <span className="font-mono font-bold text-purple-500">{(account.petExp || 0).toLocaleString()}</span>
                </div>
              </div>

              <div className="space-y-2 p-3 rounded-md bg-purple-500/10 border border-purple-500/20">
                <span className="text-sm font-medium text-purple-400">Use Pet EXP</span>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={account.petExp || 0}
                    value={expFeedAmount}
                    onChange={(e) => setExpFeedAmount(Math.min(Number(e.target.value) || 0, account.petExp || 0))}
                    className="flex-1"
                    data-testid="input-pet-exp-amount"
                  />
                  <Button
                    size="sm"
                    onClick={handleFeedWithExp}
                    disabled={isFeeding || expFeedAmount <= 0 || expFeedAmount > (account.petExp || 0)}
                    className="bg-purple-600 hover:bg-purple-700"
                    data-testid="button-feed-with-exp"
                  >
                    Feed {expFeedAmount.toLocaleString()} EXP
                  </Button>
                </div>
              </div>

              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">Or buy food</span>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-sm font-medium">Pet Food Shop</span>
                <div className="grid grid-cols-2 gap-2">
                  {petFoodItems.map((food) => {
                    const canAfford = (account.gold || 0) >= food.price;
                    return (
                      <Card 
                        key={food.id} 
                        className={`cursor-pointer transition-all ${selectedFood?.id === food.id ? 'ring-2 ring-primary' : ''} ${!canAfford ? 'opacity-50' : 'hover-elevate'}`}
                        onClick={() => canAfford && setSelectedFood(food)}
                        data-testid={`card-food-${food.id}`}
                      >
                        <CardContent className="p-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium text-sm">{food.name}</p>
                              <p className="text-xs text-green-500">+{food.exp.toLocaleString()} EXP</p>
                            </div>
                            <Badge variant="outline" className="text-yellow-500">
                              <Coins className="w-3 h-3 mr-1" />
                              {food.price.toLocaleString()}
                            </Badge>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>

              {selectedFood && (
                <div className="text-center text-sm text-muted-foreground p-2 bg-muted/50 rounded-md">
                  Feed {feedDialog.name} with {selectedFood.name} for {selectedFood.exp.toLocaleString()} EXP
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setFeedDialog(null); setSelectedFood(null); }}>Cancel</Button>
            <Button 
              onClick={() => selectedFood && handleFeed(selectedFood)} 
              disabled={isFeeding || !selectedFood}
              data-testid="button-confirm-feed"
            >
              {isFeeding ? "Feeding..." : selectedFood ? `Buy & Feed (${selectedFood.price.toLocaleString()} Gold)` : "Select Food"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!trainStatDialog} onOpenChange={(open) => !open && setTrainStatDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              Train {trainStatDialog?.name}'s Stats
            </DialogTitle>
            <DialogDescription>
              Spend Soul Shards to permanently increase your pet's stats. Cost: 10 Soul Shards per stat point.
            </DialogDescription>
          </DialogHeader>
          {trainStatDialog && (
            <div className="space-y-4 py-4">
              <div className="flex items-center justify-between p-3 rounded-md bg-purple-500/10 border border-purple-500/20">
                <span className="text-sm font-medium flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  Soul Shards
                </span>
                <span className="font-mono font-bold text-purple-400">{(account?.soulShards || 0).toLocaleString()}</span>
              </div>

              <div className="space-y-2">
                {(["Str", "Spd", "Luck", "ElementalPower"] as const).map((stat) => {
                  const statValue = (trainStatDialog.stats as any)?.[stat] || 0;
                  const statLabels: Record<string, string> = {
                    Str: "Strength",
                    Spd: "Speed", 
                    Luck: "Luck",
                    ElementalPower: "Elemental"
                  };
                  const statIcons: Record<string, React.ReactNode> = {
                    Str: <Zap className="w-4 h-4 text-red-400" />,
                    Spd: <Target className="w-4 h-4 text-blue-400" />,
                    Luck: <Clover className="w-4 h-4 text-green-400" />,
                    ElementalPower: <Flame className="w-4 h-4 text-orange-400" />
                  };
                  
                  return (
                    <div key={stat} className="flex items-center gap-2 p-2 rounded-md bg-secondary/30">
                      <div className="shrink-0">{statIcons[stat]}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-muted-foreground">{statLabels[stat]}</span>
                          <span className="font-mono font-bold text-sm">{statValue}</span>
                        </div>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        {[1, 10, 100, 10_000].map(amt => {
                          const cost = amt * 10;
                          const canAfford = (account?.soulShards || 0) >= cost;
                          return (
                            <Button
                              key={amt}
                              size="sm"
                              variant={canAfford ? "secondary" : "ghost"}
                              className="h-6 px-2 text-xs font-mono"
                              disabled={!canAfford || isTrainingPetStat}
                              onClick={() => handleTrainPetStat(stat, amt)}
                              title={`+${amt} ${statLabels[stat]} (${cost} Soul Shards)`}
                            >
                              +{amt}
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setTrainStatDialog(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!bondDialog} onOpenChange={() => setBondDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif">Bond with {bondDialog?.name}</DialogTitle>
            <DialogDescription>
              Strengthen your bond using Soul Gins. Every 10 bond levels grants stat bonuses!
            </DialogDescription>
          </DialogHeader>
          {bondDialog && (
            <div className="space-y-4 py-4">
              <div className="flex items-center justify-between p-3 rounded-md bg-pink-500/10 border border-pink-500/20">
                <span className="text-sm font-medium flex items-center gap-2">
                  <Heart className="w-4 h-4 text-pink-400" />
                  Current Bond Level
                </span>
                <span className="font-mono font-bold text-pink-400">{bondDialog.bondLevel || 0}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-md bg-purple-500/10 border border-purple-500/20">
                <span className="text-sm font-medium flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  Soul Gins
                </span>
                <span className="font-mono font-bold text-purple-400">{(account?.soulGins || 0).toLocaleString()}</span>
              </div>
              <p className="text-xs text-muted-foreground">Cost: 100 Soul Gins per bond interaction</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setBondDialog(null)}>Cancel</Button>
            <Button 
              onClick={() => bondDialog && handleBond(bondDialog)}
              disabled={isBonding || (account?.soulGins || 0) < 100}
            >
              <Heart className="w-4 h-4 mr-1" />
              {isBonding ? "Bonding..." : "Bond (100 Soul Gins)"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!rebirthDialog} onOpenChange={() => setRebirthDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif">Rebirth {rebirthDialog?.name}</DialogTitle>
            <DialogDescription>
              Transform your mythic pet back into an egg with bonus stats! Each rebirth grants +10% permanent stat bonus.
            </DialogDescription>
          </DialogHeader>
          {rebirthDialog && (
            <div className="space-y-4 py-4">
              <div className="p-3 rounded-md bg-purple-500/10 border border-purple-500/20">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Current Rebirth Count</span>
                  <span className="font-mono font-bold text-purple-400">{rebirthDialog.rebirthCount || 0}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Next rebirth will grant: +{(rebirthDialog.rebirthCount || 0) + 1}0% stat bonus
                </p>
              </div>
              <div className="p-3 rounded-md bg-yellow-500/10 border border-yellow-500/20">
                <p className="text-sm">
                  Cost: <span className="font-bold text-yellow-400">500,000,000 Gold</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Your gold: {account?.gold.toLocaleString()}
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setRebirthDialog(null)}>Cancel</Button>
            <Button 
              className="bg-gradient-to-r from-purple-600 to-pink-600"
              onClick={() => rebirthDialog && handleRebirth(rebirthDialog)}
              disabled={isRebirthing || (account?.gold || 0) < 500000000}
            >
              <ArrowLeftRight className="w-4 h-4 mr-1" />
              {isRebirthing ? "Rebirthing..." : "Confirm Rebirth"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!personalityDialog} onOpenChange={() => setPersonalityDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif">Set Personality for {personalityDialog?.name}</DialogTitle>
            <DialogDescription>
              Choose a personality that defines how your pet behaves and interacts.
            </DialogDescription>
          </DialogHeader>
          {personalityDialog && (
            <div className="grid grid-cols-2 gap-2 py-4">
              {["loyal", "playful", "fierce", "calm", "mysterious"].map(personality => (
                <Button
                  key={personality}
                  variant={personalityDialog.personality === personality ? "default" : "outline"}
                  className="capitalize"
                  onClick={() => handleSetPersonality(personalityDialog, personality)}
                >
                  {personality}
                </Button>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPersonalityDialog(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!skinDialog} onOpenChange={() => setSkinDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif flex items-center gap-2">
              <Palette className="w-5 h-5" />
              Skins for {skinDialog?.name}
            </DialogTitle>
            <DialogDescription>
              Choose a cosmetic skin for your pet. Some skins cost gold to apply.
            </DialogDescription>
          </DialogHeader>
          {skinDialog && (
            <div className="space-y-4 py-4">
              <div className="flex items-center justify-between p-3 rounded-md bg-yellow-500/10 border border-yellow-500/20">
                <span className="text-sm font-medium flex items-center gap-2">
                  <Coins className="w-4 h-4 text-yellow-500" />
                  Your Gold
                </span>
                <span className="font-mono font-bold text-yellow-500">{(account?.gold || 0).toLocaleString()}</span>
              </div>
              <div className="text-xs text-muted-foreground">
                Current Skin: <span className="capitalize font-medium">{skinDialog.skin || "default"}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {petSkins.map(skin => {
                  const isCurrentSkin = skinDialog.skin === skin.id || (!skinDialog.skin && skin.id === "default");
                  const canAfford = skin.cost === 0 || (account?.gold || 0) >= skin.cost || isCurrentSkin;
                  return (
                    <Button
                      key={skin.id}
                      variant={isCurrentSkin ? "default" : "outline"}
                      className="flex flex-col items-center py-3 h-auto"
                      disabled={isSettingSkin || (!canAfford && !isCurrentSkin)}
                      onClick={() => handleSetSkin(skinDialog, skin.id)}
                    >
                      <span className="font-medium">{skin.name}</span>
                      {skin.cost > 0 && !isCurrentSkin && (
                        <span className="text-xs text-yellow-500">{skin.cost.toLocaleString()} gold</span>
                      )}
                      {isCurrentSkin && <span className="text-xs text-green-400">Equipped</span>}
                    </Button>
                  );
                })}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setSkinDialog(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!renameDialog} onOpenChange={(open) => { if (!open) setRenameDialog(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif flex items-center gap-2">
              <Pencil className="w-5 h-5" />
              Rename {renameDialog?.name}
            </DialogTitle>
            <DialogDescription>
              A name-scribe will rename your pet for {PET_RENAME_COST.toLocaleString()} gold.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between p-3 rounded-md bg-yellow-500/10 border border-yellow-500/20">
              <span className="text-sm font-medium flex items-center gap-2">
                <Coins className="w-4 h-4 text-yellow-500" />
                Your Gold
              </span>
              <span className={`font-mono font-bold ${(account?.gold || 0) >= PET_RENAME_COST ? "text-green-500" : "text-red-500"}`}>
                {(account?.gold || 0).toLocaleString()}
              </span>
            </div>
            <Input
              value={renameName}
              onChange={(e) => setRenameName(e.target.value)}
              maxLength={20}
              placeholder="New pet name"
              data-testid="input-pet-name"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameDialog(null)}>Cancel</Button>
            <Button
              onClick={handleRenamePet}
              disabled={
                isRenaming ||
                renameName.trim().length < 2 ||
                renameName.trim() === renameDialog?.name ||
                (account?.gold || 0) < PET_RENAME_COST
              }
              data-testid="button-confirm-rename"
            >
              {isRenaming ? "Renaming..." : `Rename (${PET_RENAME_COST.toLocaleString()}g)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!mercenaryDialog} onOpenChange={() => setMercenaryDialog(null)}>
        <DialogContent className="max-w-md bg-[#1a1a2e] border-blue-500/30">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-blue-400 font-serif">
              <Swords className="w-5 h-5" />
              Pet Mercenary Mission: {mercenaryDialog?.name}
            </DialogTitle>
            <DialogDescription className="text-blue-100/70">
              Loan your pet as a mercenary to earn passive gold income. Your pet will be unavailable for combat until the mission ends.
            </DialogDescription>
          </DialogHeader>
          {mercenaryDialog && (
            <div className="space-y-6 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-blue-300">Mission Duration (Hours)</label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="1"
                    max="24"
                    step="1"
                    value={mercenaryDuration}
                    onChange={(e) => setMercenaryDuration(parseInt(e.target.value))}
                    className="flex-1 accent-blue-500"
                  />
                  <span className="font-mono font-bold text-lg text-blue-400 min-w-[3rem] text-center">
                    {mercenaryDuration}h
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-blue-200">Estimated Reward:</span>
                  <span className="font-mono font-bold text-yellow-500 flex items-center gap-1">
                    <Coins className="w-4 h-4" />
                    {(mercenaryDuration * (PET_MERCENARY_FEES[mercenaryDialog.tier] || 5)).toLocaleString()} Gold
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs text-blue-100/50">
                  <span>Mission End:</span>
                  <span>{new Date(Date.now() + mercenaryDuration * 60 * 60 * 1000).toLocaleString()}</span>
                </div>
              </div>

              <div className="text-xs text-blue-200/60 flex items-start gap-2 italic">
                <Sparkles className="w-3 h-3 mt-0.5 shrink-0" />
                <span>Income scales with pet tier. Fee: Normal=5g/hr, Super Rare=15, X=40, UMR=100, SSUMR=300</span>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" onClick={() => setMercenaryDialog(null)} className="text-blue-100/70 hover:text-blue-100">Cancel</Button>
            <Button 
              className="bg-blue-600 hover:bg-blue-700 text-white" 
              onClick={handleDeployMercenary}
              disabled={isDeployingMercenary}
            >
              {isDeployingMercenary ? "Deploying..." : "Start Mission"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </ZoneScene>
  );
}

const PET_MERCENARY_FEES: Record<string, number> = {
  "egg": 0,
  "baby": 5,
  "teen": 15,
  "adult": 40,
  "legend": 100,
  "mythic": 300
};
