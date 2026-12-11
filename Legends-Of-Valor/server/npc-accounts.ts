import { storage, evictAccountCache } from "./storage";
import { db } from "./db";
import { accounts, leaderboardCache } from "@shared/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

// NPC player configuration with power level (0 = weakest, 1 = strongest)
// Each NPC has a unique race (same rules as real players — max 2 per race)
//
// Roster: the four founding rivals plus ten rivals for every playable race,
// ranging from fresh recruits (powerLevel 0.05) to near-champions (0.95).
const FOUNDING_NPCS = [
  { username: "KiraThornwood", password: "npc_kira_2024", powerLevel: 1.0, race: "elf",       gender: "female" },
  { username: "VexBlackmoor",  password: "npc_vex_2024",  powerLevel: 0.7, race: "demon",     gender: "male"   },
  { username: "MagnusIronforge", password: "npc_magnus_2024", powerLevel: 0.4, race: "dwarf",   gender: "male"   },
  { username: "LyraStorm",     password: "npc_lyra_2024", powerLevel: 0.0, race: "elemental", gender: "female" },
];

// Ten gamer-style handles per race — no underscores, so rivals read like real
// players instead of labelled NPCs. The index also decides the NPC's rank in
// that race's ladder.
const RACE_NPC_HANDLES: Record<string, string[]> = {
  human:     ["SilentCedric", "LadyDaria", "Garr1ck", "HelenaRage", "EdricStorm", "FreyaBlade", "IsoldeVeil", "JorahGrim", "AldricNova", "BrienneWolfe"],
  elf:       ["AelireMoon", "CaelithVale", "ElowenFrost", "FaenorSky", "IlyanaStar", "LethariShade", "MaerwenDew", "NimrielSong", "SilvanThorn", "ThalionWind"],
  dwarf:     ["BalgarStone", "DagnirForge", "FaldurAxe", "GrimnaGold", "HjalmarDeep", "KorganIron", "MordraAnvil", "NorgrimCrag", "ThrainEmber", "UlfgarBeard"],
  orc:       ["GrokkaSmash", "UrzulBlood", "MograTusk", "ThrakkaRage", "GorshaMaw", "DurogSkull", "NakraFang", "VashkaWar", "ZorgaClaw", "KrugBane"],
  beastfolk: ["FenrikHowl", "KeshraPelt", "LupanStride", "MaelisClaw", "NokkaWhisker", "RhennaDusk", "SableFur", "TaviPounce", "VarekFang", "YennaTrail"],
  mystic:    ["ArcanusPrime", "CyraVeil", "ElidraRune", "FennickSpell", "IomarSeer", "LyssOracle", "MordainHex", "NephraMist", "OrinSigil", "SeleneStar"],
  fae:       ["AelithBloom", "BrinnaThorn", "CressidaGlade", "PetalDew", "ElspethMoss", "FernWhisper", "GossamerWing", "HollyBriar", "IvyCharm", "JuniperSong"],
  elemental: ["CinderStorm", "EmberWisp", "GaleForce", "GlacierSoul", "MagmaHeart", "MistralWind", "PyraFlare7", "RimeFrost", "TempestRage", "ZephyrDrift"],
  undead:    ["AshGrave", "BoneLord", "CryptaVeil", "DreadMoor", "ErebusDark", "GraveWyn", "HollowSoul", "MortisKing", "NecraBane", "OssuaryGrim"],
  demon:     ["AsmodeaSin", "BeltharFlame", "CrimsonPact", "DaevaWing", "FuroreRage", "GluttonMaw", "InfernaPyre", "MalgathHell", "PyreDemon", "VexisDark"],
  draconic:  ["AshWing", "DraktharScale", "EmberClaw", "FyrenaSky", "KaelisWing", "OnyxDrake", "PyralisFlame", "SableFang", "TalonStrike", "VharosWrath"],
  celestial: ["AureliaLight", "BrightSong", "CaelumSky", "DawnStar", "ElysiaGrace", "HaloWing", "LuminaRay", "SeraphBlade", "SolaraDawn", "ZenithStar"],
  aquatic:   ["BrineTide", "CoralReef", "DelphineWave", "FinnickDeep", "LagoonBlue", "MarinaPearl", "NereidSong", "RiptideRush", "TideCaller", "WaveCrash"],
  titan:     ["AtlasPeak", "BorinStone", "ColossusRise", "DuranCrag", "FerrumFist", "GraniteJaw", "HerculeaMight", "MountainHeart", "StoneWall", "ValdaForge"],
};

// Older roster names, kept only so existing NPC accounts can be renamed in
// place on startup instead of duplicated. Gen 2 was "Firstname_Surname",
// gen 1 was "Title_Firstname".
const LEGACY_FIRST_NAMES: Record<string, string[]> = {
  human:     ["Aldric", "Brienne", "Cedric", "Daria", "Edric", "Freya", "Garrick", "Helena", "Isolde", "Jorah"],
  elf:       ["Aelire", "Caelith", "Elowen", "Faenor", "Ilyana", "Lethari", "Maerwen", "Nimriel", "Silvan", "Thalion"],
  dwarf:     ["Balgar", "Dagnir", "Faldur", "Grimna", "Hjalmar", "Korgan", "Mordra", "Norgrim", "Thrain", "Ulfgar"],
  orc:       ["Grokka", "Urzul", "Mogra", "Thrakka", "Gorsha", "Durog", "Nakra", "Vashka", "Zorga", "Krug"],
  beastfolk: ["Fenrik", "Keshra", "Lupan", "Maelis", "Nokka", "Rhenna", "Sable", "Tavi", "Varek", "Yenna"],
  mystic:    ["Arcanus", "Cyra", "Elidra", "Fennick", "Iomar", "Lyss", "Mordain", "Nephra", "Orin", "Selene"],
  fae:       ["Aelith", "Brinna", "Cressida", "Dew", "Elspeth", "Fern", "Gossamer", "Holly", "Ivy", "Juniper"],
  elemental: ["Cinder", "Ember", "Gale", "Glacier", "Magma", "Mistral", "Pyra", "Rime", "Tempest", "Zephyr"],
  undead:    ["Ashgrave", "Bonelord", "Crypta", "Dreadmoor", "Erebus", "Gravewyn", "Hollow", "Mortis", "Necra", "Ossuary"],
  demon:     ["Asmodea", "Belthar", "Crimson", "Daeva", "Furore", "Glutton", "Inferna", "Malgath", "Pyre", "Vexis"],
  draconic:  ["Ashwing", "Drakthar", "Emberclaw", "Fyrena", "Kaelis", "Onyx", "Pyralis", "Sablefang", "Talon", "Vharos"],
  celestial: ["Aurelia", "Brightsong", "Caelum", "Dawnstar", "Elysia", "Halo", "Lumina", "Seraph", "Solara", "Zenith"],
  aquatic:   ["Brine", "Coral", "Delphine", "Finnick", "Lagoon", "Marina", "Nereid", "Riptide", "Tidecaller", "Wave"],
  titan:     ["Atlas", "Borin", "Colossus", "Duran", "Ferrum", "Granite", "Herculea", "Mountainheart", "Stonewall", "Valda"],
};

// Surnames per race, index-matched to the gen 2 first names above.
const LEGACY_SURNAMES: Record<string, string[]> = {
  human:     ["Ashford", "Briarwood", "Coldwell", "Dunmore", "Everly", "Fairholt", "Greystoke", "Harrow", "Ingram", "Jarrow"],
  elf:       ["Aldergrove", "Brightwater", "Elmshore", "Fernhollow", "Greenwood", "Hawthorne", "Larkspur", "Mistvale", "Nightingale", "Willowmere"],
  dwarf:     ["Anvil", "Blackforge", "Coppervein", "Deepdelver", "Emberhaft", "Goldbeard", "Ironvale", "Stonecrag", "Tunnelborn", "Whetstone"],
  orc:       ["Bearfang", "Bloodmane", "Cragjaw", "Duskhowl", "Grimtooth", "Ironhide", "Mudclaw", "Rageborn", "Scarback", "Wolfmaw"],
  beastfolk: ["Ashpelt", "Briarclaw", "Duskfur", "Embercoat", "Fawnley", "Greywhisker", "Hollander", "Kestrel", "Lynxford", "Mossback"],
  mystic:    ["Astralis", "Cinderwell", "Dreamweaver", "Evenstar", "Farsight", "Glimmerdale", "Hightower", "Moonvale", "Nightbloom", "Starling"],
  fae:       ["Bramblewood", "Cloverfield", "Dewhurst", "Elmsong", "Fernbrook", "Glimmerwood", "Honeymead", "Ivywood", "Juniper", "Larksong"],
  elemental: ["Ashfall", "Brightflame", "Cinderbrook", "Emberwind", "Frostvale", "Galewood", "Hailstone", "Mistral", "Stormhold", "Zephyrine"],
  undead:    ["Ashvale", "Bonemill", "Cryptwood", "Duskbane", "Ebonvale", "Graveholm", "Hollowell", "Mortlake", "Nightshade", "Tombstone"],
  demon:     ["Blackflame", "Cinderburn", "Darkhollow", "Emberwraith", "Fangborne", "Grimsbane", "Hellmoor", "Malvo", "Pyrebrand", "Vexley"],
  draconic:  ["Cinderpeak", "Drakemoor", "Coalridge", "Fyrelight", "Goldscale", "Ironwing", "Onyxvale", "Pyrewing", "Scaleworth", "Talonmoor"],
  celestial: ["Aurelian", "Songworth", "Cloudmere", "Dawnrise", "Elysian", "Goldenhalo", "Lightmere", "Moonrise", "Solworth", "Starfall"],
  aquatic:   ["Baywater", "Coralreef", "Deepwater", "Ebbtide", "Finnmark", "Harborlight", "Lagoona", "Mariner", "Reefwind", "Tidewell"],
  titan:     ["Anvilborn", "Boulderworth", "Cragmoor", "Deepstone", "Earthshaker", "Bedrock", "Highmoor", "Mountainwell", "Stonehelm", "Valdheim"],
};

// Gen 1 title prefixes, index-matched to the gen 2 first names above.
const LEGACY_PREFIXES = ["Adept", "Knight", "Warden", "Ranger", "Seer", "Champion", "Vanguard", "Sentinel", "Mystic", "Highlord"];

const RACE_NPCS = Object.entries(RACE_NPC_HANDLES).flatMap(([race, handles]) =>
  handles.map((handle, index) => ({
    username: handle,
    password: `npc_${handle.toLowerCase()}_2024`,
    powerLevel: Number((0.05 + (index / (handles.length - 1)) * 0.9).toFixed(2)),
    race,
    gender: index % 2 === 0 ? "female" : "male",
  })),
);

// Every name an existing NPC account may still carry, paired with its current
// handle. Used to rename old accounts in place so a roster change never leaves
// duplicates behind (gen 1 title names first, so the founding guild master keeps
// its account when both generations exist).
function legacyRenamePairs(): [legacy: string, current: string][] {
  const pairs: [string, string][] = [
    ["Guardian_Kira", "KiraThornwood"],
    ["Shadow_Vex", "VexBlackmoor"],
    ["Iron_Magnus", "MagnusIronforge"],
    ["Storm_Lyra", "LyraStorm"],
    ["Kira_Thornwood", "KiraThornwood"],
    ["Vex_Blackmoor", "VexBlackmoor"],
    ["Magnus_Ironforge", "MagnusIronforge"],
    ["Lyra_Storm", "LyraStorm"],
  ];

  for (const [race, handles] of Object.entries(RACE_NPC_HANDLES)) {
    handles.forEach((handle, index) => {
      const first = LEGACY_FIRST_NAMES[race][index];
      pairs.push([`${LEGACY_PREFIXES[index]}_${first}`, handle]);
      pairs.push([`${first}_${LEGACY_SURNAMES[race][index]}`, handle]);
    });
  }

  return pairs;
}

export const NPC_PLAYERS = [...FOUNDING_NPCS, ...RACE_NPCS];

export const NPC_GUILD_NAME = "The Eternal Watch";

// Check if account is an NPC
export function isNPCAccount(username: string): boolean {
  return NPC_PLAYERS.some(npc => npc.username === username);
}

// Rename NPC accounts created under an older roster to their current handles.
async function migrateLegacyNPCNames(): Promise<void> {
  let renamed = 0;

  for (const [legacy, current] of legacyRenamePairs()) {
    if (await storage.getAccountByUsername(current)) continue;
    const old = await storage.getAccountByUsername(legacy);
    if (!old) continue;

    await db.update(accounts).set({ username: current }).where(eq(accounts.id, old.id));
    evictAccountCache(old.id);
    renamed++;
    console.log(`[NPC] Renamed ${legacy} -> ${current}`);
  }

  // Cached leaderboards still carry the previous handles.
  if (renamed > 0) await db.delete(leaderboardCache);
}

// Remove duplicate NPC accounts left behind by an older roster generation.
async function removeStaleNPCDuplicates(): Promise<void> {
  const roster = new Set(NPC_PLAYERS.map(npc => npc.username));
  const guildMasterIds = new Set((await storage.getAllGuilds()).map(g => g.masterId));

  for (const [legacy] of legacyRenamePairs()) {
    if (roster.has(legacy)) continue;
    const stale = await storage.getAccountByUsername(legacy);
    if (!stale || guildMasterIds.has(stale.id)) continue;

    await storage.deleteAccount(stale.id);
    console.log(`[NPC] Removed stale NPC account: ${legacy}`);
  }
}

// Initialize NPC accounts and guild
export async function initializeNPCAccounts() {
  console.log("[NPC] Initializing NPC player accounts...");

  await migrateLegacyNPCNames();
  await removeStaleNPCDuplicates();
  
  const npcAccountIds: string[] = [];
  
  for (const npc of NPC_PLAYERS) {
    let account = await storage.getAccountByUsername(npc.username);
    
    if (!account) {
      const hashedPassword = await bcrypt.hash(npc.password, 10);
      account = await storage.createAccount({
        username: npc.username,
        password: hashedPassword,
        role: "player",
        race: npc.race as any,
        gender: npc.gender as any,
        gold: 100000,
        rubies: 1000,
        soulShards: 500,
        focusedShards: 100,
        trainingPoints: 10000,
        petExp: 0,
        runes: 100,
        pets: [],
        rank: "Novice",
        wins: 0,
        losses: 0,
        stats: { Str: 15, Def: 15, Spd: 15, Int: 15, Luck: 15, Pot: 0 },
        equipped: { weapon: null, armor: null, accessory1: null, accessory2: null },
        npcFloor: 1,
        npcLevel: 1,
      });
      console.log(`[NPC] Created NPC account: ${npc.username} (${npc.race})`);
    } else if (!account.race) {
      // Update existing NPC accounts that don't have a race set yet
      await db.update(accounts).set({ race: npc.race as any, gender: npc.gender as any }).where(eq(accounts.id, account.id));
      console.log(`[NPC] Updated race for ${npc.username}: ${npc.race}`);
    }
    
    npcAccountIds.push(account.id);
  }
  
  // Check if NPC guild exists
  const guilds = await storage.getAllGuilds();
  let npcGuild = guilds.find(g => g.name === NPC_GUILD_NAME);
  
  if (!npcGuild && npcAccountIds.length > 0) {
    // Create NPC guild with first NPC as master
    npcGuild = await storage.createGuild({
      name: NPC_GUILD_NAME,
      masterId: npcAccountIds[0],
    });
    console.log(`[NPC] Created NPC guild: ${NPC_GUILD_NAME}`);
  }

  // Keep the guild roster in sync — new rivals join even when the guild already exists.
  if (npcGuild) {
    const members = await storage.getGuildMembers(npcGuild.id);
    const memberIds = new Set(members.map(m => m.accountId));
    let added = 0;
    for (const id of npcAccountIds) {
      if (id === npcGuild.masterId || memberIds.has(id)) continue;
      await storage.addGuildMember({ guildId: npcGuild.id, accountId: id });
      added++;
    }
    if (added > 0) console.log(`[NPC] Added ${added} NPC(s) to ${NPC_GUILD_NAME}`);
  }
  
  console.log("[NPC] NPC initialization complete");
  
  // Scale NPC stats based on player stats range
  await scaleNPCStats();
  
  return { npcAccountIds, npcGuild };
}

// Scale NPC stats to match player power range
export async function scaleNPCStats() {
  try {
    // Get all non-NPC player accounts
    const allAccounts = await storage.getAllAccounts();
    const playerAccounts = allAccounts.filter(acc => !isNPCAccount(acc.username) && acc.role !== "admin");
    
    if (playerAccounts.length === 0) {
      console.log("[NPC] No players to scale against, using defaults");
      return;
    }
    
    // Calculate total power for each player (sum of all stats)
    const playerPowers = playerAccounts.map(acc => {
      const stats = acc.stats as any || {};
      return {
        account: acc,
        power: (stats.Str || 10) + (stats.Def || 10) + (stats.Spd || 10) + (stats.Int || 10) + (stats.Luck || 10),
      };
    });
    
    // Find min and max power
    const minPower = Math.min(...playerPowers.map(p => p.power));
    const maxPower = Math.max(...playerPowers.map(p => p.power));
    const powerRange = maxPower - minPower;
    
    console.log(`[NPC] Player power range: ${minPower} - ${maxPower}`);
    
    // Scale each NPC based on their power level
    for (const npc of NPC_PLAYERS) {
      const account = await storage.getAccountByUsername(npc.username);
      if (!account) continue;
      
      // Calculate target power for this NPC
      const targetPower = powerRange > 0 
        ? minPower + (powerRange * npc.powerLevel)
        : minPower;
      
      // Distribute power across stats (slightly varied for flavor)
      const baseStat = Math.floor(targetPower / 5);
      const newStats = {
        Str: Math.max(10, baseStat + Math.floor(Math.random() * 5)),
        Def: Math.max(10, baseStat + Math.floor(Math.random() * 5)),
        Spd: Math.max(10, baseStat + Math.floor(Math.random() * 5)),
        Int: Math.max(10, baseStat + Math.floor(Math.random() * 5)),
        Luck: Math.max(10, baseStat + Math.floor(Math.random() * 5)),
        Pot: 0,
      };
      
      await storage.updateAccount(account.id, { stats: newStats });
      console.log(`[NPC] Scaled ${npc.username} to power ${targetPower} (${npc.powerLevel * 100}%)`);
    }
    
    console.log("[NPC] NPC stats scaling complete");
  } catch (error) {
    console.error("[NPC] Failed to scale NPC stats:", error);
  }
}

// Auto-accept challenge for NPC
export async function autoAcceptNPCChallenge(challengeId: string) {
  const challenge = await storage.getChallenge(challengeId);
  if (!challenge) return false;
  
  const challenged = await storage.getAccount(challenge.challengedId);
  if (!challenged || !isNPCAccount(challenged.username)) return false;
  
  // NPCs always accept challenges
  await storage.updateChallengeStatus(challengeId, "accepted", new Date());
  
  console.log(`[NPC] ${challenged.username} auto-accepted challenge ${challengeId}`);
  return true;
}

// NPC progression - called periodically to make NPCs progress through NPC tower
export async function progressNPCAccounts() {
  for (const npc of NPC_PLAYERS) {
    const account = await storage.getAccountByUsername(npc.username);
    if (!account) continue;
    
    // Random chance to progress (simulate playing)
    const progressChance = Math.random();
    if (progressChance < 0.3) { // 30% chance each tick
      let newLevel = account.npcLevel + 1;
      let newFloor = account.npcFloor;
      
      if (newLevel > 100) {
        newLevel = 1;
        newFloor = Math.min(newFloor + 1, 50);
      }
      
      // NPCs don't progress past floor 25 to keep them beatable
      if (newFloor <= 25) {
        await storage.updateNpcProgress(account.id, newFloor, newLevel);
        
        // Small chance to gain training points
        if (Math.random() < 0.2) {
          await storage.updateAccount(account.id, {
            trainingPoints: account.trainingPoints + Math.floor(Math.random() * 100) + 10,
          });
        }
      }
    }
  }
}

// Start NPC progression loop (runs every 5 minutes)
let npcProgressionInterval: NodeJS.Timeout | null = null;

export function startNPCProgressionLoop() {
  if (npcProgressionInterval) return;
  
  npcProgressionInterval = setInterval(() => {
    progressNPCAccounts().catch(err => {
      console.error("[NPC] Progression error:", err);
    });
  }, 5 * 60 * 1000); // Every 5 minutes
  
  console.log("[NPC] Started NPC progression loop");
}

export function stopNPCProgressionLoop() {
  if (npcProgressionInterval) {
    clearInterval(npcProgressionInterval);
    npcProgressionInterval = null;
  }
}
