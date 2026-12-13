import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { useGame } from "@/lib/game-context";
import { SettingsPanel } from "@/components/settings-panel";
import { DailyLoginModal } from "@/components/daily-login-modal";
import { useToast } from "@/hooks/use-toast";
import { characterSkinArtwork } from "@/lib/skins-data";
import { AscensionCutscene } from "@/components/ascension-cutscene";

const RANK_LEVELS: Record<string, number> = {
  "Novice": 1, "Apprentice": 2, "Initiate": 3, "Journeyman": 4,
  "Adept": 5, "Expert": 6, "Master": 7, "Grandmaster": 8,
  "Champion": 9, "Overlord": 10, "Sovereign": 11, "Ascendant": 12,
  "Legend": 13, "Mythic": 14, "Mythical Legend": 15,
};

const RANK_COLORS: Record<string, { badge: string; name: string }> = {
  "Novice":          { badge: "hsl(0 0% 55%)",    name: "hsl(0 0% 65%)" },
  "Apprentice":      { badge: "hsl(142 60% 42%)",  name: "hsl(142 50% 55%)" },
  "Initiate":        { badge: "hsl(210 70% 52%)",  name: "hsl(210 60% 65%)" },
  "Journeyman":      { badge: "hsl(196 70% 48%)",  name: "hsl(196 60% 62%)" },
  "Adept":           { badge: "hsl(271 60% 52%)",  name: "hsl(271 50% 68%)" },
  "Expert":          { badge: "hsl(28 80% 52%)",   name: "hsl(28 70% 65%)" },
  "Master":          { badge: "hsl(0 70% 52%)",    name: "hsl(0 60% 65%)" },
  "Grandmaster":     { badge: "hsl(45 90% 52%)",   name: "hsl(45 80% 62%)" },
  "Champion":        { badge: "hsl(51 100% 55%)",  name: "hsl(51 90% 68%)" },
  "Overlord":        { badge: "hsl(350 80% 52%)",  name: "hsl(350 70% 65%)" },
  "Sovereign":       { badge: "hsl(185 80% 50%)",  name: "hsl(185 70% 63%)" },
  "Ascendant":       { badge: "hsl(0 0% 90%)",     name: "hsl(0 0% 95%)" },
  "Legend":          { badge: "hsl(45 100% 58%)",  name: "hsl(45 100% 72%)" },
  "Mythic":          { badge: "hsl(300 80% 55%)",  name: "hsl(300 70% 68%)" },
  "Mythical Legend": { badge: "hsl(51 100% 62%)",  name: "hsl(51 100% 78%)" },
};

const ZONE_NAMES: Record<string, string> = {
  "/world-map": "World Map",
  "/inbox": "Inbox",
  "/shop": "General Shop",
  "/inventory": "Inventory",
  "/events": "Events Hall",
  "/challenges": "Challenge Board",
  "/pets": "Pet Sanctuary",
  "/npc-battle": "Mystic Tower",
  "/leaderboard": "Hall of Fame",
  "/quests": "Quest Board",
  "/guild": "Guild Hall",
  "/skills": "Skill Chamber",
  "/trading": "Trading Post",
  "/ai-chat": "Game Master",
  "/coop": "Co-op Story",
  "/birds": "Aviary",
  "/fishing": "Crystal Lake",
  "/base": "Home Base",
  "/pet-arena": "Pet Arena",
  "/achievements": "Trophy Hall",
  "/valor-shop": "Valor Shop",
  "/cosmetics-shop": "Cosmetics",
  "/tournaments": "Tournament Grounds",
  "/pet-shop": "Mystic Egg Emporium",
  "/mining": "Mountain Caverns",
  "/ruby-mines": "Ruby Mines",
  "/hell-zone": "Hell Zone",
  "/valorpedia": "Valorpedia",
  "/reputation": "Faction Reputation",
  "/honour-hall": "Honour Hall",
  "/admin": "Admin Console",
  "/barracks": "War Front",
  "/artifacts": "Artifact",
  "/skill-tree": "Skill Sanctum",
  "/skill-workshop": "Skill Workshop",
  "/dimensions": "Dimension Portals",
  "/shadow-echoes": "Shadow Realm",
  "/prestige": "Hall of Legends",
  "/traits": "Trait Shrine",
  "/ancient-ruins": "Ancient Ruins",
  "/enchanted-forest": "Enchanted Forest",
  "/quest-board": "Quest Board",
  "/christmas": "Winter Village",
  "/casino": "The Golden Den",
  "/research-lab": "Research Lab",
  "/black-market": "Black Market",
  "/combat-log": "Combat Log",
};

interface PetData {
  id: string;
  name: string;
  element: string;
  tier: string;
  stats: { Str: number; Spd: number; Luck: number; ElementalPower: number };
  isFainted: boolean;
}

interface BirdData {
  id: string;
  name: string;
  tier: string;
  stats: { Def: number; Spd: number };
}

function formatNumber(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return n.toLocaleString();
}

interface GhostStatePanelProps {
  accountId: string;
  reviveTokens: number;
  onResolved: () => void;
}

function GhostStatePanel({ accountId, reviveTokens, onResolved }: GhostStatePanelProps) {
  const [loading, setLoading] = useState<"respawn" | "revive" | null>(null);
  const [error, setError] = useState("");
  const { toast } = useToast();

  const handleRespawn = async () => {
    setLoading("respawn");
    setError("");
    try {
      const res = await fetch(`/api/accounts/${accountId}/respawn`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Respawn failed"); return; }
      toast({ title: "Respawned", description: data.message, duration: 5000 });
      onResolved();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(null);
    }
  };

  const handleRevive = async () => {
    setLoading("revive");
    setError("");
    try {
      const res = await fetch(`/api/accounts/${accountId}/revive`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Revive failed"); return; }
      toast({ title: "Revived!", description: data.message, duration: 5000 });
      onResolved();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="ghost-state-modal-overlay">
      <div className="ghost-state-modal">
        <div className="ghost-state-icon">👻</div>
        <h2 className="ghost-state-title">You Have Fallen</h2>
        <p className="ghost-state-subtitle">You are in Ghost State. Choose how to return:</p>
        {error && <p className="ghost-state-error">{error}</p>}
        <div className="ghost-state-buttons">
          <button
            className="ghost-respawn-btn"
            onClick={handleRespawn}
            disabled={loading !== null}
          >
            {loading === "respawn" ? "Respawning..." : "⚰ Respawn at Base"}
          </button>
          {reviveTokens > 0 && (
            <button
              className="ghost-revive-btn"
              onClick={handleRevive}
              disabled={loading !== null}
            >
              {loading === "revive" ? "Reviving..." : `✦ Use Revive Token (${reviveTokens} left)`}
            </button>
          )}
        </div>
        <p className="ghost-state-note">Respawning applies a 20% weakness debuff for 5 minutes.</p>
      </div>
    </div>
  );
}

export function GameHUD() {
  const [location, navigate] = useLocation();
  const { account, logout, refetchAccount } = useGame();
  const { toast } = useToast();
  const [energyData, setEnergyData] = useState<{ energy: number; maxEnergy: number } | null>(null);
  const [activePet, setActivePet] = useState<PetData | null>(null);
  const [activeBird, setActiveBird] = useState<BirdData | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [combatCooldown, setCombatCooldown] = useState(0);
  const [activeQuests, setActiveQuests] = useState<{ id: string; status: string; quest?: { title: string } }[]>([]);
  const [questTrackerOpen, setQuestTrackerOpen] = useState(false);
  const [unreadInbox, setUnreadInbox] = useState(0);
  const [ascensionCutsceneOpen, setAscensionCutsceneOpen] = useState(false);

  const isVisible = location !== "/" && location !== "/admin" && !!account;
  const accountId = account?.id;
  const accountRole = account?.role;
  const equippedPetId = account?.equippedPetId;

  useEffect(() => {
    if (!isVisible || !accountId || accountRole !== "player") return;
    const fetchEnergy = async () => {
      try {
        const res = await fetch(`/api/accounts/${accountId}/energy`);
        if (res.ok) {
          const data = await res.json();
          setEnergyData({ energy: data.energy, maxEnergy: data.maxEnergy });
        }
      } catch {}
    };
    fetchEnergy();
    const interval = setInterval(fetchEnergy, 30000);
    return () => clearInterval(interval);
  }, [isVisible, accountId, accountRole]);

  useEffect(() => {
    if (!isVisible || !accountId) {
      setActivePet(null);
      return;
    }
    if (!equippedPetId) {
      setActivePet(null);
      return;
    }
    const fetchPet = async () => {
      try {
        const res = await fetch(`/api/accounts/${accountId}/pets`);
        if (res.ok) {
          const pets: PetData[] = await res.json();
          const equipped = pets.find(p => p.id === equippedPetId);
          setActivePet(equipped || null);
        }
      } catch {}
    };
    fetchPet();
  }, [isVisible, accountId, equippedPetId]);

  useEffect(() => {
    if (!isVisible || !accountId) return;
    const fetchBird = async () => {
      try {
        const res = await fetch(`/api/accounts/${accountId}/birds`);
        if (res.ok) {
          const birds: BirdData[] = await res.json();
          setActiveBird(birds.length > 0 ? birds[0] : null);
        }
      } catch {}
    };
    fetchBird();
  }, [isVisible, accountId]);

  useEffect(() => {
    setMenuOpen(false);
    setQuestTrackerOpen(false);
  }, [location]);

  useEffect(() => {
    if (!isVisible || !accountId || accountRole !== "player") return;
    const fetchQuests = async () => {
      try {
        const res = await fetch(`/api/accounts/${accountId}/quests`);
        if (res.ok) {
          const data = await res.json();
          setActiveQuests(data.filter((q: any) => q.status === "pending" || q.status === "in_progress"));
        }
      } catch {}
    };
    fetchQuests();
    const id = setInterval(fetchQuests, 60000);
    return () => clearInterval(id);
  }, [isVisible, accountId, accountRole]);

  useEffect(() => {
    if (!isVisible || !accountId) { setUnreadInbox(0); return; }
    const fetchUnreadInbox = async () => {
      try {
        const res = await fetch(`/api/accounts/${accountId}/inbox/unread-count`);
        if (res.ok) {
          const data = await res.json();
          setUnreadInbox(data.unread ?? 0);
        }
      } catch {}
    };
    fetchUnreadInbox();
    const id = setInterval(fetchUnreadInbox, 60000);
    return () => clearInterval(id);
  }, [isVisible, accountId, location]);

  useEffect(() => {
    if (!account?.lastCombatTime) { setCombatCooldown(0); return; }
    const tick = () => {
      const elapsed = Date.now() - new Date(account.lastCombatTime!).getTime();
      const remaining = Math.max(0, 30 - Math.floor(elapsed / 1000));
      setCombatCooldown(remaining);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [account?.lastCombatTime]);

  useEffect(() => {
    if (!accountId) return;
    const src = new EventSource(`/api/player/events?playerId=${accountId}`);

    src.addEventListener("serverAchievement", (e) => {
      try {
        const d = JSON.parse(e.data);
        toast({
          title: "⚜ Server First!",
          description: `${d.holderUsername} (${d.holderRace || "?"}) claimed: ${d.displayName}`,
          duration: 8000,
        });
      } catch {}
    });

    src.addEventListener("serverAchievementClaimed", (e) => {
      try {
        const d = JSON.parse(e.data);
        toast({
          title: "⚜ You claimed a Server First!",
          description: d.displayNames?.[0] || "Achievement unlocked!",
          duration: 10000,
        });
      } catch {}
    });

    src.addEventListener("inbox_message", () => {
      setUnreadInbox((n) => n + 1);
    });

    src.addEventListener("artifactGranted", (e) => {
      try {
        const d = JSON.parse(e.data);
        toast({
          title: "🔮 Artifact Bound!",
          description: d.message || `${d.name} has chosen you.`,
          duration: 12000,
        });
        refetchAccount();
      } catch {}
    });

    src.addEventListener("rankUp", (e) => {
      try {
        const d = JSON.parse(e.data);
        toast({
          title: "🏆 Rank Up!",
          description: d.message || `You have been promoted to ${d.newRank}!`,
          duration: 12000,
        });
        refetchAccount();
        // First time reaching Mythical Legend ★1: play the ascension cinematic once.
        if (d.newRank === "Mythical Legend ★1" && accountId) {
          const seenKey = `lov:cutscene:mythical-star1:${accountId}`;
          if (!localStorage.getItem(seenKey)) {
            localStorage.setItem(seenKey, "1");
            setAscensionCutsceneOpen(true);
          }
        }
      } catch {}
    });

    src.onerror = () => { src.close(); };
    return () => { src.close(); };
  }, [accountId, toast, refetchAccount]);

  const handleLogout = useCallback(() => {
    if (combatCooldown > 0) return;
    setMenuOpen(false);
    setSettingsOpen(false);
    logout();
  }, [combatCooldown, logout]);

  const handleSettingsToggle = useCallback(() => {
    setSettingsOpen(o => !o);
    setMenuOpen(false);
  }, []);

  const navigateTo = useCallback((path: string) => {
    setMenuOpen(false);
    navigate(path);
  }, [navigate]);

  if (!isVisible || !account) return null;

  const zoneName = ZONE_NAMES[location] || "Unknown Zone";
  const rankLevel = RANK_LEVELS[account.rank] || 1;
  const energy = energyData?.energy ?? account.energy ?? 50;
  const maxEnergy = energyData?.maxEnergy ?? account.maxEnergy ?? 50;
  const energyPercent = Math.min(100, (energy / maxEnergy) * 100);

  const getPortraitPath = () => {
    const basePortrait = account.portrait
      ? account.portrait.startsWith('skins/')
        ? `/${account.portrait}.png`
        : account.portrait.includes('/')
          ? account.portrait
          : `/portraits/${account.portrait}.png`
      : account.race && account.gender
        ? `/portraits/${account.race}_${account.gender}.png`
        : '/portraits/human_male.png';
    return characterSkinArtwork(account.equippedCharacterSkin, basePortrait).src;
  };

  const portraitFilter = characterSkinArtwork(account.equippedCharacterSkin, '').filter;

  return (
    <div className="game-hud">
      <AscensionCutscene
        open={ascensionCutsceneOpen}
        onClose={() => setAscensionCutsceneOpen(false)}
      />
      <div className="hud-top-bar">
        <div className="hud-zone-info">
          <span className="hud-zone-icon">⚔</span>
          <span className="hud-zone-name">{zoneName}</span>
        </div>
        <div className="hud-currencies">
          <div className="hud-currency" title="Gold">
            <span className="hud-currency-icon hud-icon-gold">⬤</span>
            <span className="hud-currency-value">{formatNumber(account.gold || 0)}</span>
          </div>
          <div className="hud-currency" title="Rubies">
            <span className="hud-currency-icon hud-icon-ruby">◆</span>
            <span className="hud-currency-value">{formatNumber(account.rubies || 0)}</span>
          </div>
          <div className="hud-currency" title="$Valor">
            <span className="hud-currency-icon hud-icon-valor">$V</span>
            <span className="hud-currency-value">{formatNumber(account.valorTokens || 0)}</span>
          </div>
          <div className="hud-currency" title="Energy">
            <span className="hud-currency-icon hud-icon-energy">⚡</span>
            <span className="hud-currency-value">{energy}/{maxEnergy}</span>
          </div>
        </div>
      </div>

      <div className="hud-left-strip">
        <button
          className={`hud-icon-btn ${location === '/world-map' ? 'hud-icon-active' : ''}`}
          onClick={() => navigateTo("/world-map")}
          title="World Map"
        >
          <span className="hud-icon-sprite">🗺</span>
        </button>
        <button
          className={`hud-icon-btn ${location === '/inventory' ? 'hud-icon-active' : ''}`}
          onClick={() => navigateTo("/inventory")}
          title="Inventory"
        >
          <span className="hud-icon-sprite">🎒</span>
        </button>
        <button
          className={`hud-icon-btn ${location === '/inbox' ? 'hud-icon-active' : ''}`}
          onClick={() => navigateTo("/inbox")}
          title={unreadInbox > 0 ? `Inbox (${unreadInbox} unread)` : "Inbox"}
          style={{ position: "relative" }}
        >
          <span className="hud-icon-sprite">✉</span>
          {unreadInbox > 0 && (
            <span style={{
              position: "absolute", top: 2, right: 2, background: "hsl(0 80% 55%)",
              borderRadius: "50%", minWidth: 10, height: 10, padding: "0 2px",
              fontSize: "0.45rem", display: "flex", alignItems: "center",
              justifyContent: "center", color: "#fff", fontWeight: 700,
            }}>{unreadInbox > 9 ? "9+" : unreadInbox}</span>
          )}
        </button>
        <button
          className={`hud-icon-btn ${location === '/skills' ? 'hud-icon-active' : ''}`}
          onClick={() => navigateTo("/skills")}
          title="Skills"
        >
          <span className="hud-icon-sprite">📖</span>
        </button>
        <button
          className={`hud-icon-btn ${location === '/quests' ? 'hud-icon-active' : ''}`}
          onClick={() => { setQuestTrackerOpen(o => !o); setMenuOpen(false); }}
          title={activeQuests.length > 0 ? `Quests (${activeQuests.length} active)` : "Quests"}
          style={{ position: "relative" }}
        >
          <span className="hud-icon-sprite">📜</span>
          {activeQuests.length > 0 && (
            <span style={{
              position: "absolute", top: 2, right: 2, background: "hsl(45 90% 55%)",
              borderRadius: "50%", width: 10, height: 10, fontSize: "0.45rem",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#000", fontWeight: 700,
            }}>{activeQuests.length}</span>
          )}
        </button>
        <button
          className={`hud-icon-btn ${menuOpen ? 'hud-icon-active' : ''}`}
          onClick={() => { setMenuOpen(!menuOpen); setSettingsOpen(false); }}
          title="More..."
        >
          <span className="hud-icon-sprite">☰</span>
        </button>
        <button
          className={`hud-icon-btn ${settingsOpen ? 'hud-icon-active' : ''}`}
          onClick={handleSettingsToggle}
          title="Settings & Guide"
        >
          <span className="hud-icon-sprite">⚙</span>
        </button>
      </div>

      {menuOpen && (
        <div className="hud-menu-popup">
          <div className="hud-menu-grid">
            <button className="hud-menu-item" onClick={() => navigateTo("/inbox")}>
              <span>✉</span><span>Inbox{unreadInbox > 0 ? ` (${unreadInbox})` : ""}</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/inventory")}>
              <span>🎒</span><span>Inventory</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/artifacts")}>
              <span>🔮</span><span>Artifact</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/skills")}>
              <span>📖</span><span>Skills</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/base")}>
              <span>🏰</span><span>Base</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/shop")}>
              <span>🛒</span><span>Shop</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/pets")}>
              <span>🐾</span><span>Pets</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/birds")}>
              <span>🦅</span><span>Birds</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/guild")}>
              <span>⚜</span><span>Guild</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/coop")}>
              <span>🤺</span><span>Co-op</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/trading")}>
              <span>🤝</span><span>Trade</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/fishing")}>
              <span>🎣</span><span>Fish</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/mining")}>
              <span>⛏</span><span>Mine</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/leaderboard")}>
              <span>🏆</span><span>Ranks</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/achievements")}>
              <span>🎖</span><span>Achieve</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/honour-hall")}>
              <span>⚜</span><span>Honour</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/valorpedia")}>
              <span>📚</span><span>Pedia</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/reputation")}>
              <span>🏅</span><span>Rep</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/tournaments")}>
              <span>⚔</span><span>Tourney</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/events")}>
              <span>📅</span><span>Events</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/challenges")}>
              <span>🎯</span><span>Bounties</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/black-market")}>
              <span>💀</span><span>Black Mkt</span>
            </button>
            <button className="hud-menu-item" onClick={() => navigateTo("/combat-log")}>
              <span>📋</span><span>Battle Log</span>
            </button>
            {account.role === "admin" && (
              <button className="hud-menu-item" onClick={() => navigateTo("/admin")}>
                <span>🔧</span><span>Admin</span>
              </button>
            )}
            <button
              className={`hud-menu-item ${combatCooldown > 0 ? 'opacity-60 cursor-not-allowed' : 'text-red-400 hover:text-red-300'}`}
              onClick={handleLogout}
              title={combatCooldown > 0 ? `Cannot logout during combat (${combatCooldown}s)` : "Logout"}
            >
              <span>🚪</span>
              <span>{combatCooldown > 0 ? `${combatCooldown}s` : "Logout"}</span>
            </button>
          </div>
        </div>
      )}

      <div className="hud-bottom-left">
        <div className="hud-player-panel">
          <img
            src={getPortraitPath()}
            alt={account.username}
            className="hud-player-portrait"
            style={{ filter: portraitFilter }}
            onError={(e) => { (e.target as HTMLImageElement).src = "/portraits/human_male.png"; }}
          />
          <div className="hud-player-info">
            <div className="hud-player-name">
              {account.username}
              {account.vipUntil && new Date(account.vipUntil) > new Date() && (
                <span className="hud-vip-badge">VIP</span>
              )}
            </div>
            <div className="hud-player-rank">
              <span
                className="hud-rank-badge"
                style={{
                  background: `${RANK_COLORS[account.rank]?.badge || "hsl(271 50% 40%)"}22`,
                  borderColor: `${RANK_COLORS[account.rank]?.badge || "hsl(271 40% 50%)"}55`,
                  color: RANK_COLORS[account.rank]?.badge || "hsl(45 10% 95%)",
                }}
              >
                Lv.{rankLevel}
              </span>
              <span
                className="hud-rank-name"
                style={{ color: RANK_COLORS[account.rank]?.name || "hsl(45 10% 70%)" }}
              >
                {account.rank}
              </span>
            </div>
            <div className="hud-bar-container" title={`Energy: ${energy}/${maxEnergy}`}>
              <div className="hud-bar hud-bar-energy">
                <div className="hud-bar-fill" style={{ width: `${energyPercent}%` }} />
              </div>
              <span className="hud-bar-label">⚡ {energy}/{maxEnergy}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="hud-bottom-right">
        {activePet && (
          <div className="hud-companion-panel">
            <div className="hud-companion-icon" title={`${activePet.name} (${activePet.tier})`}>
              <span className="hud-companion-emoji">🐾</span>
              {activePet.isFainted && <span className="hud-fainted-overlay">💀</span>}
            </div>
            <div className="hud-companion-info">
              <span className="hud-companion-name">{activePet.name}</span>
              <span className="hud-companion-tier">{activePet.tier} · {activePet.element}</span>
            </div>
          </div>
        )}
        {activeBird && (
          <div className="hud-companion-panel">
            <div className="hud-companion-icon" title={`${activeBird.name} (${activeBird.tier})`}>
              <span className="hud-companion-emoji">🦅</span>
            </div>
            <div className="hud-companion-info">
              <span className="hud-companion-name">{activeBird.name}</span>
              <span className="hud-companion-tier">{activeBird.tier}</span>
            </div>
          </div>
        )}
        {!activePet && !activeBird && (
          <div className="hud-companion-panel hud-companion-empty">
            <span className="hud-companion-emoji">—</span>
            <span className="hud-companion-info-empty">No companion</span>
          </div>
        )}
      </div>

      {account.ghostState && (
        <GhostStatePanel
          accountId={account.id}
          reviveTokens={account.reviveTokens ?? 0}
          onResolved={() => { refetchAccount(); navigate("/base"); }}
        />
      )}

      {questTrackerOpen && (
        <div className="hud-quest-tracker">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: "0.85rem", color: "hsl(45 80% 65%)", fontWeight: 700 }}>
              📜 Active Quests
            </div>
            <button
              onClick={() => setQuestTrackerOpen(false)}
              style={{ background: "none", border: "none", color: "hsl(240 20% 50%)", cursor: "pointer", fontSize: "0.8rem", padding: 0 }}
            >✕</button>
          </div>
          {activeQuests.length === 0 ? (
            <div style={{ fontSize: "0.7rem", color: "hsl(240 20% 45%)", textAlign: "center", padding: "8px 0" }}>
              No active quests
              <br />
              <button
                onClick={() => { navigateTo("/quests"); setQuestTrackerOpen(false); }}
                style={{ marginTop: 6, padding: "3px 10px", background: "hsl(240 20% 18%)", border: "1px solid hsl(240 20% 28%)", borderRadius: 4, color: "hsl(45 60% 65%)", cursor: "pointer", fontFamily: "var(--font-serif)", fontSize: "0.65rem" }}
              >Browse Quests</button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {activeQuests.slice(0, 5).map(q => (
                <div key={q.id} style={{
                  padding: "6px 8px", background: "hsl(240 10% 14%)", borderRadius: 5,
                  border: "1px solid hsl(240 15% 22%)",
                }}>
                  <div style={{ fontSize: "0.7rem", color: "hsl(240 20% 80%)", fontFamily: "var(--font-serif)", lineHeight: 1.3 }}>
                    {q.quest?.title || "Quest"}
                  </div>
                  <div style={{ fontSize: "0.6rem", color: q.status === "in_progress" ? "hsl(142 60% 55%)" : "hsl(45 70% 55%)", marginTop: 2, textTransform: "uppercase" }}>
                    {q.status === "in_progress" ? "In Progress" : "Pending"}
                  </div>
                </div>
              ))}
              <button
                onClick={() => { navigateTo("/quests"); setQuestTrackerOpen(false); }}
                style={{ padding: "4px 0", background: "none", border: "1px solid hsl(45 40% 30% / 0.5)", borderRadius: 4, color: "hsl(45 60% 55%)", cursor: "pointer", fontFamily: "var(--font-serif)", fontSize: "0.65rem" }}
              >View All Quests →</button>
            </div>
          )}
        </div>
      )}

      {settingsOpen && (
        <SettingsPanel onClose={() => setSettingsOpen(false)} />
      )}

      <DailyLoginModal />

      <div className="hud-bottom-nav">
        <button
          className={`hud-nav-btn ${location === '/world-map' ? 'hud-nav-active' : ''}`}
          onClick={() => navigateTo("/world-map")}
        >
          <span className="hud-nav-icon">🗺</span>
          <span className="hud-nav-label">Map</span>
        </button>
        <button
          className={`hud-nav-btn ${location === '/npc-battle' ? 'hud-nav-active' : ''}`}
          onClick={() => navigateTo("/npc-battle")}
        >
          <span className="hud-nav-icon">🗼</span>
          <span className="hud-nav-label">Tower</span>
        </button>
        <button
          className={`hud-nav-btn ${location === '/base' ? 'hud-nav-active' : ''}`}
          onClick={() => navigateTo("/base")}
        >
          <span className="hud-nav-icon">🏰</span>
          <span className="hud-nav-label">Base</span>
        </button>
        <button
          className={`hud-nav-btn ${location === '/barracks' ? 'hud-nav-active' : ''}`}
          onClick={() => navigateTo("/barracks")}
        >
          <span className="hud-nav-icon">🪖</span>
          <span className="hud-nav-label">Army</span>
        </button>
        <button
          className={`hud-nav-btn ${location === '/quests' ? 'hud-nav-active' : ''}`}
          onClick={() => navigateTo("/quests")}
        >
          <span className="hud-nav-icon">📜</span>
          <span className="hud-nav-label">Quests</span>
          {activeQuests.length > 0 && (
            <span style={{
              position: "absolute", top: 4, right: "20%",
              background: "hsl(45 90% 55%)", borderRadius: "50%",
              width: 10, height: 10, fontSize: "0.42rem",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#000", fontWeight: 700,
            }}>{activeQuests.length}</span>
          )}
        </button>
        <button
          className={`hud-nav-btn ${menuOpen ? 'hud-nav-active' : ''}`}
          onClick={() => { setMenuOpen(!menuOpen); setSettingsOpen(false); }}
        >
          <span className="hud-nav-icon">☰</span>
          <span className="hud-nav-label">More</span>
        </button>
      </div>
    </div>
  );
}
