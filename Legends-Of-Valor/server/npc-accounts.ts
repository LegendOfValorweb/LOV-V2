import { storage, evictAccountCache } from "./storage";
import { db } from "./db";
import { accounts, leaderboardCache, playerRanks, type Account, type Guild, type PlayerRank } from "@shared/schema";
import { LEVELS_PER_FLOOR, playerLevel, RANK_WINS_REQUIRED, RANK_FLOOR_REQUIRED } from "@shared/balance";
import { RANK_STAT_BONUS_PCT } from "@shared/power-calc";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

// NPC player configuration with power level (0 = weakest, 1 = strongest)
// Each NPC has a unique race (same rules as real players — max 2 per race)
//
// Roster: the four founding rivals plus ten rivals for every playable race,
// ranging from fresh recruits (powerLevel 0.05) to near-champions (0.95).
const FOUNDING_NPCS = [
  { username: "ZeroChill",      password: "npc_zerochill_2024",      powerLevel: 0.95, race: "elf",      gender: "female" },
  { username: "Rektangle",      password: "npc_rektangle_2024",      powerLevel: 0.7, race: "demon",     gender: "male"   },
  { username: "IronMike",       password: "npc_ironmike_2024",       powerLevel: 0.4, race: "dwarf",     gender: "male"   },
  { username: "MainCharacter",  password: "npc_maincharacter_2024",  powerLevel: 0.0, race: "elemental", gender: "female" },
];

// Ten handles per race, taken from the community name list: the mix of
// leetspeak, lowercase tags, numbers and underscores real players use, so the
// roster reads like a normal leaderboard. The index also decides the NPC's rank
// in that race's ladder.
const RACE_NPC_HANDLES: Record<string, string[]> = {
  human:     ["noobslayer", "Favion", "xXdarkxX", "mikeyplays", "Zyrex", "tryhard_tom", "lagg", "Kaelo", "yourmomsaimbot", "Brevik"],
  elf:       ["ezclap", "Jaxxon", "soggytoast", "Valkor", "n00bmaster69", "Teqzy", "ihateyou2", "Draven_", "Mxrcus", "potato_aim"],
  dwarf:     ["Zenko", "camper_carl", "Vixen", "Thorne", "afk_andy", "Rylo", "bigdaddy_k", "Nexon", "gg_ez", "Kyzer"],
  orc:       ["quickmaths", "Loxley", "sweatlord", "Dexo", "Crypt", "justhere4fun", "Mavrik", "trashcan", "Elyx", "oneshot"],
  beastfolk: ["Blaze_", "Tobz", "lowkey", "Orvyn", "shrekt", "Zaiden", "Pwnz", "Kuro", "mrnobody", "Fenrik"],
  mystic:    ["ratio", "Jolt", "dadgamer42", "Skyz", "Wrenn", "hotpocket", "Axil", "c4ndy", "Revan", "bigbrain"],
  fae:       ["Nyx", "Slayr", "tilted", "Cado", "Q_Q", "Marz", "unlucky", "Vexx", "dogwater", "Ashen"],
  elemental: ["timmy_2k", "Rook", "Zephyr_", "iBeast", "Kodiak", "smurf_alt", "Lynx", "badluckbrian", "Onyx_", "Haze"],
  undead:    ["rektyou", "Tyro", "l1l1l", "Soren", "pingspike", "Dax", "cheeseburger", "Vlad", "noscopekid", "Kairo"],
  demon:     ["bot_lobby", "Ember", "sadboi", "Tazz", "Hydra", "nolifer", "Jinx_", "Grimm", "Zed", "fatfinger"],
  draconic:  ["Cyra", "lootgoblin", "Arlo", "muted", "Kratos_jr", "Vanta", "lil_sweat", "Bane_", "Neko", "tbag_king"],
  celestial: ["Ryker", "casualdad", "Zorin", "whiff", "Hawke", "mrbeans_", "Pyro", "reportme", "Lucan", "Dusty"],
  aquatic:   ["heal_pls", "Kez", "goblin_mode", "Stryker", "no_u", "Juno", "bronze4life", "Rhett", "Tilt", "ratkid"],
  titan:     ["Mako", "spawnkilled", "Fynn", "yeet", "Cobalt", "Tovi", "clutchless", "Brixx", "sleepyjoe", "Quill"],
};

// Handles the previous roster generation used, index-matched to the roster
// above, so existing NPC accounts are renamed in place (keeping their progress
// and guild) instead of being duplicated.
const PREVIOUS_HANDLES: Record<string, string[]> = {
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

// The champion rival holds the top of the roster. He also keeps pace with the
// strongest real player's kill count (see progressNPCAccounts).
export const NPC_CHAMPION = "noobslayer";

// Per-handle power overrides for the default spread below.
const NPC_POWER_OVERRIDES: Record<string, number> = {
  [NPC_CHAMPION]: 1.0,
};

const RACE_NPCS = Object.entries(RACE_NPC_HANDLES).flatMap(([race, handles]) =>
  handles.map((handle, index) => ({
    username: handle,
    password: `npc_${handle.toLowerCase()}_2024`,
    powerLevel: NPC_POWER_OVERRIDES[handle]
      ?? Number((0.05 + (index / (handles.length - 1)) * 0.9).toFixed(2)),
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
    ["Guardian_Kira", "ZeroChill"],
    ["Shadow_Vex", "Rektangle"],
    ["Iron_Magnus", "IronMike"],
    ["Storm_Lyra", "MainCharacter"],
    ["Kira_Thornwood", "ZeroChill"],
    ["Vex_Blackmoor", "Rektangle"],
    ["Magnus_Ironforge", "IronMike"],
    ["Lyra_Storm", "MainCharacter"],
    ["KiraThornwood", "ZeroChill"],
    ["VexBlackmoor", "Rektangle"],
    ["MagnusIronforge", "IronMike"],
    ["LyraStorm", "MainCharacter"],
  ];

  for (const [race, handles] of Object.entries(RACE_NPC_HANDLES)) {
    handles.forEach((handle, index) => {
      const first = LEGACY_FIRST_NAMES[race][index];
      pairs.push([`${LEGACY_PREFIXES[index]}_${first}`, handle]);
      pairs.push([`${first}_${LEGACY_SURNAMES[race][index]}`, handle]);
      pairs.push([PREVIOUS_HANDLES[race][index], handle]);
    });
  }

  return pairs;
}

export const NPC_PLAYERS = [...FOUNDING_NPCS, ...RACE_NPCS];

// Rivals fill the real players' ladder in order: the strongest rival sits one
// rung under the strongest real player, and the roster steps down one rival at a
// time until it reaches the weakest real player (e.g. top player 100 → top rival
// 99 → 98 → 97 … → weakest player). The rung is the rival's share of the band.
const NPC_LADDER_RUNG: Record<string, number> = Object.fromEntries(
  [...NPC_PLAYERS]
    .sort((a, b) => b.powerLevel - a.powerLevel)
    .map((npc, index, roster) => [npc.username, (index + 1) / (roster.length + 1)]),
);

// Rivals are spread over many small guilds (max four each) so they look like
// independent player guilds instead of one obvious NPC block.
export const NPC_GUILD_SIZE = 4;
const GUILD_PREFIXES = ["Iron", "Shadow", "Crimson", "Frost", "Storm", "Obsidian"];
const GUILD_SUFFIXES = ["Vanguard", "Covenant", "Order", "Legion", "Wardens", "Syndicate"];
export const NPC_GUILD_NAMES = [
  "The Eternal Watch",
  ...GUILD_PREFIXES.flatMap(prefix => GUILD_SUFFIXES.map(suffix => `${prefix} ${suffix}`)),
].slice(0, Math.ceil(NPC_PLAYERS.length / NPC_GUILD_SIZE));

// Check if account is an NPC
export function isNPCAccount(username: string): boolean {
  return NPC_PLAYERS.some(npc => npc.username === username);
}

// ─── Rival personalities ──────────────────────────────────────────────────────
// Every rival gets a stable challenge style and a line of flavour, so encounters
// read like distinct players instead of identical stat blocks. The style drives
// the combat AI (see NPC_BEHAVIOR_MAP in combat-engine.ts) and the win bonus.
export type NpcStyle = "aggressive" | "defensive" | "trickster" | "balanced" | "boss";

const NPC_STYLE_PROFILES: Record<NpcStyle, { title: string; taunt: string; goldMultiplier: number }> = {
  aggressive: { title: "Berserker", taunt: "You'll be over before you blink.", goldMultiplier: 1.2 },
  defensive:  { title: "Bulwark",   taunt: "Hit me. I'll still be standing.", goldMultiplier: 1.1 },
  trickster:  { title: "Trickster", taunt: "You're already three steps behind.", goldMultiplier: 1.25 },
  balanced:   { title: "Duelist",   taunt: "Show me what you've got.", goldMultiplier: 1.0 },
  boss:       { title: "Champion",  taunt: "Nobody gets past me.", goldMultiplier: 1.5 },
};

// The founding four keep the behaviour they were designed around.
const FOUNDING_STYLES: Record<string, NpcStyle> = {
  ZeroChill: "trickster",
  Rektangle: "aggressive",
  IronMike: "defensive",
  MainCharacter: "boss",
};

const STYLE_ORDER: NpcStyle[] = ["aggressive", "defensive", "trickster", "balanced"];

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return h;
}

// Rivals keep their own hours instead of sitting in the game around the clock.
// Each handle has a fixed slot in an hourly cycle and stays online for most of
// it, so the roster always has some rivals around and some away.
const NPC_PRESENCE_CYCLE_MS = 60 * 60 * 1000;

/** Whether a rival is currently online. Real players are never passed here. */
export function isNpcOnline(username: string, now: number = Date.now()): boolean {
  const hash = hashName(username);
  // Between 55% and 85% of the cycle online, staggered per handle.
  const onlineShare = 0.55 + (hash % 31) / 100;
  const phase = ((now + (hash % NPC_PRESENCE_CYCLE_MS)) % NPC_PRESENCE_CYCLE_MS) / NPC_PRESENCE_CYCLE_MS;
  return phase < onlineShare;
}

/** Stable style, title, taunt and win bonus for a rival (real players get "balanced"). */
export function getNpcProfile(username: string): {
  isNpc: boolean;
  style: NpcStyle;
  title: string;
  taunt: string;
  goldMultiplier: number;
} {
  const isNpc = isNPCAccount(username);
  const style: NpcStyle = FOUNDING_STYLES[username]
    ?? (isNpc ? STYLE_ORDER[hashName(username) % STYLE_ORDER.length] : "balanced");
  const profile = NPC_STYLE_PROFILES[style];
  return { isNpc, style, title: profile.title, taunt: profile.taunt, goldMultiplier: profile.goldMultiplier };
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

// Place the roster into small rival guilds (max NPC_GUILD_SIZE each).
async function syncNPCGuilds(npcAccountIds: string[]): Promise<void> {
  const byName = new Map((await storage.getAllGuilds()).map(g => [g.name, g]));
  let changed = 0;

  // Resolve every rival guild first, so placing members can tell a rival guild
  // from a player guild.
  const planned: { guild: Guild; roster: string[] }[] = [];
  for (let i = 0; i < npcAccountIds.length; i += NPC_GUILD_SIZE) {
    const roster = npcAccountIds.slice(i, i + NPC_GUILD_SIZE);
    const name = NPC_GUILD_NAMES[Math.floor(i / NPC_GUILD_SIZE)];
    if (!name || roster.length === 0) continue;

    let guild = byName.get(name);
    if (!guild) {
      guild = await storage.createGuild({ name, masterId: roster[0] });
      byName.set(name, guild);
      changed++;
      console.log(`[NPC] Created NPC guild: ${name}`);
    }
    planned.push({ guild, roster });
  }
  const plannedGuildIds = new Set(planned.map(p => p.guild.id));

  for (const { guild, roster } of planned) {
    const members = new Set((await storage.getGuildMembers(guild.id)).map(m => m.accountId));
    for (const id of roster) {
      if (id === guild.masterId) {
        // The master is not a member row; drop any stale membership elsewhere.
        if (await storage.getGuildMember(id)) {
          await storage.removeGuildMember(id);
          changed++;
        }
        continue;
      }
      if (members.has(id)) continue;

      // A rival a player recruited into their guild stays there.
      const membership = await storage.getGuildMember(id);
      if (membership && !plannedGuildIds.has(membership.guildId)) continue;

      // An account can only hold one guild row, so leave the old guild first.
      if (membership) await storage.removeGuildMember(id);
      await storage.addGuildMember({ guildId: guild.id, accountId: id });
      changed++;
    }
  }

  // NPCs left in an old rival guild leave it; recruited rivals stay put.
  const npcIds = new Set(npcAccountIds);
  for (const guild of Array.from(byName.values())) {
    if (plannedGuildIds.has(guild.id) || !npcIds.has(guild.masterId)) continue;
    for (const member of await storage.getGuildMembers(guild.id)) {
      if (npcIds.has(member.accountId)) {
        await storage.removeGuildMember(member.accountId);
        changed++;
      }
    }
  }

  // Cached leaderboards still describe the old guild layout.
  if (changed > 0) await db.delete(leaderboardCache);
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
  
  await syncNPCGuilds(npcAccountIds);
  
  console.log("[NPC] NPC initialization complete");
  
  // Scale NPC stats based on player stats range
  await scaleNPCStats();
  
  return { npcAccountIds };
}

// ─── Rival ladder band ────────────────────────────────────────────────────────
// Rivals live inside the real players' ladder: the strongest rival sits one rung
// under the strongest real player (top player 100 → top rival 99) and the roster
// steps down 98, 97 … until it reaches the weakest real player. Tower progress
// follows the same band, so a rival can never out-climb or out-power the players
// it rivals.
const NPC_REFERENCE_POWER = 50; // 5 stats × 10 — the level-1 reference player
const NPC_MAX_FLOOR = 1000;     // rivals climb the full tower, up to floor 1000

interface LadderBand {
  minPower: number;
  maxPower: number;
  minLevel: number;
  maxLevel: number;
  maxRankIndex: number;
  /** Kill count of the strongest real player — the champion rival's pace. */
  topWins: number;
}

/**
 * Power in the same currency the challenge screen shows for every account:
 * the four attacking stats plus Pot, plus equipped gear and the equipped pet's
 * elemental power, then the rank bonus (mirrors calculatePlayerStrength).
 * Rivals hold no gear, so budgeting against their raw stats left the whole
 * ladder reading far below the players it rivals.
 */
async function displayedPower(account: Account): Promise<number> {
  const stats = (account.stats as any) || {};
  const statPower = (s: Record<string, unknown> | null | undefined) =>
    (Number(s?.Str) || 0) + (Number(s?.Spd) || 0) + (Number(s?.Int) || 0) + (Number(s?.Luck) || 0) + (Number(s?.Pot) || 0);

  let power = statPower(stats);

  const equipped = (account.equipped || {}) as Record<string, string | null | undefined>;
  if (Object.values(equipped).some(Boolean)) {
    const inventory = await storage.getInventoryByAccount(account.id);
    const used = new Set<string>();
    for (const equippedId of Object.values(equipped)) {
      if (!equippedId) continue;
      const item = inventory.find(i => i.id === equippedId && !used.has(i.id))
        ?? inventory.find(i => i.itemId === equippedId && !used.has(i.id));
      if (!item) continue;
      used.add(item.id);
      power += statPower(item.stats as Record<string, unknown>);
    }
  }

  if (account.equippedPetId) {
    const pet = await storage.getPet(account.equippedPetId);
    power += Number((pet?.stats as Record<string, unknown> | undefined)?.ElementalPower) || 0;
  }

  return Math.round(power * (1 + (RANK_STAT_BONUS_PCT[account.rank ?? "Novice"] ?? 0) / 100));
}

/** The real players' power and tower-progress range. Rivals are anchored to it. */
async function playerLadderBand(): Promise<LadderBand> {
  const allAccounts = await storage.getAllAccounts();
  const players = allAccounts.filter(acc => !isNPCAccount(acc.username) && acc.role === "player");

  // Fresh server: nobody has progressed yet, so every rival is a fresh recruit too.
  if (players.length === 0) {
    return { minPower: NPC_REFERENCE_POWER, maxPower: NPC_REFERENCE_POWER, minLevel: 1, maxLevel: 1, maxRankIndex: 0, topWins: 0 };
  }

  const powers = await Promise.all(players.map(displayedPower));
  const levels = players.map(playerLevel);
  const maxPower = Math.max(1, Math.max(...powers));
  // Early or thin servers can collapse the players' band to a single point,
  // which would give every rival identical stats. Widen it downward so the
  // roster still reads as a ladder (strongest rival just under the top player,
  // weakest at the bottom) instead of a wall of clones.
  const minPower = Math.min(
    Math.max(1, Math.min(...powers)),
    Math.max(1, maxPower - Math.max(25, Math.round(maxPower * 0.2))),
  );
  return {
    minPower,
    maxPower,
    minLevel: Math.max(1, Math.min(...levels)),
    maxLevel: Math.max(1, Math.max(...levels)),
    // No rival out-ranks the best real player on the server.
    maxRankIndex: Math.max(...players.map(acc => Math.max(0, playerRanks.indexOf(acc.rank as PlayerRank)))),
    // The champion rival matches this kill count instead of lagging behind it.
    topWins: Math.max(0, ...players.map(acc => acc.wins ?? 0)),
  };
}

/** Point inside a min..max band, by a rival's 0..1 power level. */
function bandPoint(min: number, max: number, share: number): number {
  return Math.round(min + (max - min) * share);
}

/**
 * A rival's rank follows the same ladder real players climb: every step needs
 * both its win count and its tower floor, so a rival cannot rank up on tower
 * progress alone, and it cannot skip a step it has not earned. Rivals also stop
 * at the best real player's rank, so none of them ever stands above the server.
 */
function rankForRival(wins: number, floor: number, maxRankIndex: number): PlayerRank {
  let index = 0;
  for (let i = 1; i < playerRanks.length && i <= maxRankIndex; i++) {
    if (wins < (RANK_WINS_REQUIRED[i] ?? 0) || floor < (RANK_FLOOR_REQUIRED[i] ?? 1)) break;
    index = i;
  }
  return playerRanks[index];
}

// Scale NPC stats to match the real players' power range
export async function scaleNPCStats() {
  try {
    const band = await playerLadderBand();
    let changed = false;
    console.log(`[NPC] Player power range: ${Math.round(band.minPower)} - ${Math.round(band.maxPower)}; rivals spread across that same band`);

    // Scale each NPC across the band by its power level.
    for (const npc of NPC_PLAYERS) {
      const account = await storage.getAccountByUsername(npc.username);
      if (!account) continue;

      // This rival's step on the ladder: the strongest sits just under the
      // strongest real player, then the roster steps down one rival at a time
      // until it reaches the weakest real player.
      const rung = NPC_LADDER_RUNG[npc.username] ?? 0.5;
      // Integer stats round the top rung up, so cap it one point under the
      // strongest player: 100 → 99, never a tie at the top of the ladder.
      const ceiling = band.maxPower - 1 >= band.minPower ? band.maxPower - 1 : band.maxPower;
      const targetPower = Math.max(band.minPower, Math.min(ceiling, bandPoint(band.maxPower, band.minPower, rung)));

      // Rank comes from the ladder the rival has actually earned. Rivals hold no
      // gear, so only the four attacking stats (plus Pot) count toward the power
      // the roster shows; budget those so the finished, post-bonus number lands
      // on the target, then give Def its usual ~5% share.
      const rank = rankForRival(account.wins, account.npcFloor, band.maxRankIndex);
      const rankMult = 1 + (RANK_STAT_BONUS_PCT[rank] ?? 0) / 100;
      const countedBudget = Math.max(4, Math.floor(targetPower / rankMult));
      const perStat = Math.max(1, Math.floor(countedBudget / 4));
      const newStats = {
        Str: perStat,
        Def: Math.max(1, Math.round(perStat / 4.75)),
        Spd: perStat,
        Int: perStat,
        Luck: perStat,
        Pot: 0,
      };

      // Hand the leftover points out for flavor. Deterministic per rival, so
      // rescaling never reshuffles the same build.
      const countedKeys = ["Str", "Spd", "Int", "Luck"] as const;
      const statKeys = ["Str", "Def", "Spd", "Int", "Luck"] as const;
      let leftover = countedBudget - perStat * 4;
      let cursor = hashName(npc.username) % countedKeys.length;
      while (leftover > 0) {
        newStats[countedKeys[cursor % countedKeys.length]]++;
        cursor++;
        leftover--;
      }

      const currentStats = (account.stats as any) || {};
      const unchanged = account.rank === rank && statKeys.every(key => currentStats[key] === newStats[key]);

      if (!unchanged) {
        await storage.updateAccount(account.id, { stats: newStats, rank });
        changed = true;
        const total = newStats.Str + newStats.Def + newStats.Spd + newStats.Int + newStats.Luck;
        console.log(`[NPC] Scaled ${npc.username} to ${rank} with power ${total} (${Math.round(npc.powerLevel * 100)}% rival)`);
      }
    }

    // Cached boards would otherwise show the old ranks and power for a day.
    if (changed) await db.delete(leaderboardCache);
    console.log("[NPC] NPC stats scaling complete");
  } catch (error) {
    console.error("[NPC] Failed to scale NPC stats:", error);
  }
}

// NPC progression - called periodically so rivals visibly keep playing.
// Rivals climb the same ladder real players do, one tower step at a time, and
// stop at their place inside the real players' band instead of lapping them.
export async function progressNPCAccounts() {
  const band = await playerLadderBand();
  let changed = false;

  for (const npc of NPC_PLAYERS) {
    const account = await storage.getAccountByUsername(npc.username);
    if (!account) continue;

    // Where this rival belongs on the real players' ladder.
    const targetLevel = bandPoint(band.minLevel, band.maxLevel, npc.powerLevel);
    const currentLevel = playerLevel(account);
    let newFloor = account.npcFloor;
    let newLevel = account.npcLevel;
    let newWins = account.wins;

    if (currentLevel > targetLevel) {
      // The real ladder moved back (prestige or a reset), so pull the rival back
      // down: it never stands ahead of the players it rivals.
      newFloor = Math.floor((targetLevel - 1) / LEVELS_PER_FLOOR) + 1;
      newLevel = ((targetLevel - 1) % LEVELS_PER_FLOOR) + 1;
    } else if (currentLevel < targetLevel) {
      // Rivals play most ticks, but win one tower level per tick at most, so
      // they keep pace with real players instead of lapping them.
      if (Math.random() > 0.6) continue;

      newLevel = account.npcLevel + 1;
      if (newLevel > LEVELS_PER_FLOOR) {
        newLevel = 1;
        newFloor = account.npcFloor + 1;
      }
      if (newFloor > NPC_MAX_FLOOR) continue;
      newWins = account.wins + 1;
    }

    // A rival's record never runs ahead of the tower it actually holds: one win
    // per tower level, exactly like a real player who keeps climbing. The
    // champion rival is the exception — he tracks the top player's kill count.
    const levelAfter = (newFloor - 1) * LEVELS_PER_FLOOR + newLevel;
    newWins = npc.username === NPC_CHAMPION
      ? Math.max(newWins, band.topWins)
      : Math.min(newWins, levelAfter);
    // Rivals rank up on the player ladder: wins AND floor, one step at a time.
    const rank = rankForRival(newWins, newFloor, band.maxRankIndex);

    if (newFloor === account.npcFloor && newLevel === account.npcLevel
      && newWins === account.wins && rank === account.rank) {
      continue; // settled: at its place in the band, with a record to match
    }

    await storage.updateNpcProgress(account.id, newFloor, newLevel);
    await storage.updateAccount(account.id, {
      trainingPoints: account.trainingPoints + Math.floor(Math.random() * 100) + 10,
      gold: account.gold + Math.floor(Math.random() * 500) + 50,
      wins: newWins,
      losses: account.losses + (Math.random() < 0.25 ? 1 : 0),
      rank,
    });
    changed = true;
  }

  // Cached boards would otherwise hide the rivals' activity for up to a day.
  if (changed) await db.delete(leaderboardCache);
}

// Rivals join the server-wide world boss fight like everyone else: online
// rivals take a swing whenever a boss is active, using the same damage formula
// real players do, until their attacks on that boss run out.
const NPC_BOSS_ATTACKS_PER_TICK = 12;
let npcBossCursor = 0;

export async function npcAttackWorldBoss(): Promise<void> {
  try {
    const { getActiveWorldBoss, recordBossDamage, MAX_ATTACKS_PER_BOSS, getPlayerBossAttackCount } =
      await import("./world-boss");
    const boss = await getActiveWorldBoss();
    if (!boss) return;

    const allAccounts = await storage.getAllAccounts();
    const online = allAccounts.filter(
      (account) => account.role === "player" && isNPCAccount(account.username) && isNpcOnline(account.username),
    );
    if (online.length === 0) return;

    // Rotate through the online roster so every rival gets a turn to hit the
    // boss instead of the same few attacking every tick.
    const start = (npcBossCursor++ * NPC_BOSS_ATTACKS_PER_TICK) % online.length;
    const picked = Array.from(
      { length: Math.min(NPC_BOSS_ATTACKS_PER_TICK, online.length) },
      (_, i) => online[(start + i) % online.length],
    );

    for (const npc of picked) {
      const used = await getPlayerBossAttackCount(boss.id, npc.id);
      if (used >= MAX_ATTACKS_PER_BOSS) continue;

      const stats = (npc.stats as any) || {};
      const rankMult = 1 + (RANK_STAT_BONUS_PCT[npc.rank ?? "Novice"] ?? 0) / 100;
      const damage = Math.max(1, Math.floor(
        ((Number(stats.Str) || 0) + (Number(stats.Int) || 0) * 0.5 + (Number(stats.Luck) || 0) * 0.25) * rankMult,
      ));
      await recordBossDamage(boss.id, npc.id, damage);
    }
  } catch (err) {
    console.error("[NPC] World boss attack error:", err);
  }
}

// Start NPC progression loop (runs every 2 minutes)
let npcProgressionInterval: NodeJS.Timeout | null = null;
let npcTicks = 0;

export function startNPCProgressionLoop() {
  if (npcProgressionInterval) return;
  
  const tick = () => {
    progressNPCAccounts().catch(err => {
      console.error("[NPC] Progression error:", err);
    });
    npcAttackWorldBoss().catch(err => {
      console.error("[NPC] World boss attack error:", err);
    });
    // Re-apply the power ceiling now and then so rivals never creep past the
    // strongest real player as the ladder grows.
    if (++npcTicks % 15 === 0) {
      scaleNPCStats().catch(err => {
        console.error("[NPC] Scaling error:", err);
      });
    }
  };
  
  npcProgressionInterval = setInterval(tick, 2 * 60 * 1000); // Every 2 minutes
  tick();
  
  console.log("[NPC] Started NPC progression loop");
}

export function stopNPCProgressionLoop() {
  if (npcProgressionInterval) {
    clearInterval(npcProgressionInterval);
    npcProgressionInterval = null;
  }
}
