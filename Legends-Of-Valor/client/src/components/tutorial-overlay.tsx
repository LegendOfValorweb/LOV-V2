import { useState } from "react";
import { useLocation } from "wouter";
import { useGame } from "@/lib/game-context";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronRight, X } from "lucide-react";

const TUTORIAL_STEPS = [
  {
    id: "welcome",
    title: "Welcome to Legends of Valor",
    icon: "⚔️",
    content: [
      "Legends of Valor is a browser RPG where you rise from Novice all the way to Mythical Legend across 15 ranks.",
      "14 unique races, turn-based combat, guild warfare, army raids, pets, fishing, crafting, and dozens of zones await.",
      "Use the bottom navigation bar to move between key areas quickly from anywhere in the game.",
    ],
    action: "Click Continue to learn about your race and starting stats.",
    highlight: null,
  },
  {
    id: "race",
    title: "Thy Race & Stats",
    icon: "🧬",
    content: [
      "Each race grants unique bonuses: Elves gain speed and magic, Orcs gain strength, Dwarves gain defense, Titans gain raw power.",
      "Your 5 base stats are: Strength (STR), Defense (DEF), Speed (SPD), Intelligence (INT), and Luck (LUK). Potency (POT) is a bonus stat from gear and pets.",
      "You start with 10 Training Points, 35,000 gold, and starter gear: Thunder Hammer, Shadow Cloak, and Lucky Ring.",
    ],
    action: "Do this: Open Inventory (🎒 icon in the left bar), equip your starter gear, then visit Base to spend Training Points.",
    highlight: "base",
  },
  {
    id: "navigation",
    title: "Finding Your Way",
    icon: "🧭",
    content: [
      "The bottom bar holds the main routes: Tower, Quests, Pets, Guild, Army, Base and the World Map.",
      "Every screen scrolls — if a panel looks cut off, scroll the page to reach the rest of it.",
      "The World Map is the hub: it lists every zone, dungeon and activity, with the level each one expects.",
      "Settings (⚙) in the HUD holds music, sound, and the option to replay this tutorial at any time.",
    ],
    action: "Do this: Open the World Map and read the zone list — that list is your map of everything the game offers.",
    highlight: null,
  },
  {
    id: "gear",
    title: "Equipment & Weapon Slots",
    icon: "🛡️",
    content: [
      "Equip a weapon, armour, a shield and two amulets in the Inventory screen. Every equipped item adds its stats to combat.",
      "The Base Weapon Locker unlocks extra weapon slots: level 1 gives 2 weapon slots and each further level adds 2 more (up to 8).",
      "Extra weapons are equipped in the same Character panel in your Inventory — tap the extra weapon slot to fill it.",
      "Quick Equip puts an item in the right slot automatically; tap an equipped slot to take the item off again.",
    ],
    action: "Do this: Upgrade the Weapon Locker in your Base, then fill the extra weapon slots in Inventory.",
    highlight: "base",
  },
  {
    id: "combat",
    title: "Turn-Based Combat",
    icon: "⚔️",
    content: [
      "Each turn choose Attack, Defend, or Spell. Defend blocks all damage when your DEF exceeds the enemy's ATK.",
      "Spells and CC effects (stun, freeze, silence) bypass defense entirely — time them wisely.",
      "Death is not permanent: you become a Ghost and lose some gold. Visit your Base or use a Revive Token to return.",
    ],
    action: "Do this: Tap ⚔ Tower in the bottom bar. Equip your gear first, then press Battle to start climbing.",
    highlight: "npc-battle",
  },
  {
    id: "npc_tower",
    title: "The Mystic Tower",
    icon: "🗼",
    content: [
      "100 floors × 100 levels each. Clear every level on a floor to advance — floor bosses drop powerful runes.",
      "Gold rewards scale with your rank. Auto-fight battles up to 100 times automatically while you are away.",
      "Soul Shards from the tower are used to upgrade skills and unlock special abilities.",
    ],
    action: "Do this: Tap ⚔ Tower in the bottom bar. The glowing green Start Here marker shows the best first destination.",
    highlight: "npc-battle",
  },
  {
    id: "materials",
    title: "Materials — Where To Find Them",
    icon: "⛏️",
    content: [
      "Gathering zones drop ore, wood and herbs: Mountain Caverns (iron, silver), Enchanted Forest (wood, herbs), Crystal Lake and the Coastal Village (fish and pearls).",
      "The Mining page and Ruby Mines produce iron ore, silver ore, mythril ore, chrono crystals and rubies — the same materials reforging and gem forging consume.",
      "Fishing supplies bait, fish and crafting materials; sell or cook the fish and keep the materials for the Workshop.",
      "Gems are forged in the Workshop from gathered materials (Raw Ruby + Iron Ore makes a Lesser Ruby of Wrath, for example).",
      "Crafting Materials and Mystic Shards also come from $Valor packs, guild dungeons and daily objectives if you would rather buy your way forward.",
    ],
    action: "Do this: Visit Mining and the Mountain Caverns, gather ore, then open Inventory → Workshop to see what you can forge.",
    highlight: null,
  },
  {
    id: "upgrades",
    title: "Upgrades: Reforge, Gems & Stats",
    icon: "⚒️",
    content: [
      "Reforging pushes a piece of gear from +0 to +10, multiplying that item's own stats at every level (materials + gold).",
      "Gems socket into reforged gear and multiply its stats further while adding damage, crit, guard or drain bonuses.",
      "Training Points buy base stats and gear stat boosts in Inventory — the +10,000 button spends a big batch in one tap when you can afford it.",
      "Pets train with Soul Shards and also offer +10,000 for a single big upgrade; your Training Points work the same way.",
    ],
    action: "Do this: Open Inventory, pick a weapon, and reforge it once. Then forge a gem in the Workshop and socket it.",
    highlight: "inventory",
  },
  {
    id: "base",
    title: "Your Base",
    icon: "🏰",
    content: [
      "Upgrade the Keep to unlock rooms: Storage, Weapon Locker, Rest Area, Workshop, Training Grounds, Vault, Defenses, Alchemy Lab, Barracks and Sanctum.",
      "The Weapon Locker unlocks extra weapon slots, Storage raises capacity, the Training Grounds train stats while you are offline, and the Vault earns interest on deposited gold.",
      "The Barracks needs Keep Tier 3 and Expert rank — it raises the army you raid with.",
    ],
    action: "Do this: Tap 🏰 Base, upgrade a room, and check the First Steps checklist for the fastest early power.",
    highlight: "base",
  },
  {
    id: "pets",
    title: "Pets, Birds & The Pet Arena",
    icon: "🐾",
    content: [
      "Pets hatch from eggs and grow through feeding, battles, and care. Equip your best pet before every fight.",
      "Each pet has an element — Fire, Water, Earth, etc. — that deals bonus damage against opposing elements.",
      "The Pet Arena runs 3v3 battles. Challenge another player, or use Start Practice Battle to fight an arena handler on your own.",
      "Practice bouts pay gold and pet EXP, so the arena is always worth visiting even with nobody else online.",
      "A bird companion provides passive DEF bonuses in all combat modes. Collect both a pet and a bird early.",
    ],
    action: "Do this: Visit Pet Training Grounds, then open the Pet Arena and win a practice bout.",
    highlight: "pets",
  },
  {
    id: "army",
    title: "Army & War Front",
    icon: "🪖",
    content: [
      "Upgrade your Base Keep to Tier 3 (Expert rank) to unlock the Barracks and raise a personal army.",
      "Train infantry, archers, cavalry, siege engines, and elite guards. Each troop type serves a different role in raids.",
      "Raid other players from the Raid tab. Every raid is recorded in the Reports tab: who you hit, the loot, and the blow-by-blow events.",
      "Your hero's stats power your army — STR boosts attack, INT boosts siege power, LUK improves hit rates.",
    ],
    action: "Do this: Tap 🪖 Army in the bottom bar, train troops, raid a target and read the report it creates.",
    highlight: "warfront",
  },
  {
    id: "quests_guild",
    title: "Quests, Rewards & Guilds",
    icon: "📜",
    content: [
      "The Quest Board generates daily quests scaled to your rank, and the starter ladder walks you from your first battle to the endgame.",
      "Accept a quest, finish its objective, then press Request Reward on the quest. The game checks your progress first — it will not send a request you have not earned.",
      "Admins review reward requests in the Admin panel and in their in-game Inbox, and the payout lands in your Inbox when it is approved.",
      "World Bosses appear server-wide. Everyone shares the damage pool; defeating one grants legendary loot for all.",
      "Guilds unlock dungeons, shared vaults, and cooperative buffs. Join one early for faster progression.",
    ],
    action: "Do this: Tap 📜 Quests, accept a quest, finish it, then use Request Reward — and join a Guild.",
    highlight: "guild",
  },
  {
    id: "valor_cosmetics",
    title: "$Valor, Rubies & Cosmetics",
    icon: "💎",
    content: [
      "$Valor is the premium currency, granted by admins. The $Valor Shop turns it into packs for materials, gems, pets, gear, cosmetics and more.",
      "Rubies are the in-game premium gem currency, spent in the Cosmetics Shop and Ruby Mines.",
      "The Cosmetics Shop sells character, pet, bird and base skins. Tap an owned skin to equip it; locked skins show their ruby price.",
      "Equipped character skins recolour your portrait everywhere in the game, and base skins change your Base artwork.",
    ],
    action: "Do this: Open the $Valor Shop to see the packs, then the Cosmetics Shop to equip a skin you own.",
    highlight: null,
  },
  {
    id: "complete",
    title: "Thy Adventure Begins!",
    icon: "🌟",
    content: [
      "You are now ready to face Legends of Valor. Use the bottom navigation bar to reach key areas at any time.",
      "Check your Home Base First Steps checklist — completing each objective is the fastest path to early power.",
      "Long-term goals: reach Mythical Legend, clear the tower, then Prestige and climb again with permanent bonuses.",
      "May fortune favor thee, brave adventurer!",
    ],
    action: "Do this: Tap 🏰 Base in the bottom bar to check your First Steps checklist and begin your journey.",
    highlight: null,
  },
];

interface TutorialOverlayProps {
  onComplete: () => void;
}

export default function TutorialOverlay({ onComplete }: TutorialOverlayProps) {
  const { account } = useGame();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [isCompleting, setIsCompleting] = useState(false);

  const current = TUTORIAL_STEPS[step];
  const isLast = step === TUTORIAL_STEPS.length - 1;
  const progress = ((step) / (TUTORIAL_STEPS.length - 1)) * 100;

  const handleNext = async () => {
    if (isLast) {
      await handleComplete();
    } else {
      setStep(s => s + 1);
    }
  };

  const handleComplete = async () => {
    if (isCompleting) return;
    setIsCompleting(true);
    try {
      if (account?.id) {
        await apiRequest("POST", `/api/ai/tutorial/${account.id}/complete`, {});
        queryClient.invalidateQueries({ queryKey: ["/api/ai/storyline", account.id] });
        queryClient.invalidateQueries({ queryKey: ["/api/ai/story-act", account.id] });
      }
    } catch (e) {
    } finally {
      onComplete();
      navigate("/base");
    }
  };

  const handleSkip = async () => {
    await handleComplete();
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 backdrop-blur-sm p-3">
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-gradient-to-br from-gray-950 via-gray-900 to-amber-950/30 border border-amber-500/40 rounded-2xl shadow-2xl">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl" />
        </div>

        <div className="relative p-6 md:p-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="border-amber-500/50 text-amber-400 text-xs">
                Step {step + 1} of {TUTORIAL_STEPS.length}
              </Badge>
              <span className="text-xs text-muted-foreground">Tutorial</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSkip}
              className="text-muted-foreground hover:text-foreground h-7 px-2 text-xs"
            >
              <X className="w-3 h-3 mr-1" />
              Skip
            </Button>
          </div>

          <Progress value={progress} className="h-1 mb-8 bg-gray-800" />

          <div className="text-center mb-6">
            <div className="text-6xl mb-4 filter drop-shadow-lg">{current.icon}</div>
            <h2 className="font-serif text-2xl md:text-3xl font-bold text-foreground mb-2">
              {current.title}
            </h2>
          </div>

          <div className="space-y-4 mb-6">
            {current.content.map((line, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="text-amber-400 mt-0.5 shrink-0">◆</span>
                <p className="text-sm md:text-base text-muted-foreground leading-relaxed">{line}</p>
              </div>
            ))}
          </div>

          {current.action && (
            <div className="mb-6 rounded-lg bg-amber-500/10 border border-amber-500/40 px-4 py-3">
              <p className="text-sm font-bold text-amber-300">{current.action}</p>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex gap-1.5 flex-wrap">
              {TUTORIAL_STEPS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setStep(i)}
                  className={`w-2 h-2 rounded-full transition-all duration-300 ${
                    i === step
                      ? "bg-amber-400 w-6"
                      : i < step
                      ? "bg-amber-600/60"
                      : "bg-gray-700"
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              {step > 0 && (
                <Button
                  variant="outline"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className="gap-1"
                >
                  Back
                </Button>
              )}
              <Button
                onClick={handleNext}
                disabled={isCompleting}
                className="bg-amber-600 hover:bg-amber-500 text-black font-semibold px-6 gap-2"
              >
                {isLast ? (
                  isCompleting ? "Starting..." : "Begin Adventure!"
                ) : (
                  <>Continue <ChevronRight className="w-4 h-4" /></>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
