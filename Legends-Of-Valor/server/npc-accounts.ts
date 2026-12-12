import { storage, evictAccountCache } from "./storage";
import { db } from "./db";
import { accounts, leaderboardCache, playerRanks, type Guild, type PlayerRank } from "@shared/schema";
import { expectedRankIndex } from "@shared/balance";
import { RANK_STAT_BONUS_PCT } from "@shared/power-calc";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

// NPC player configuration with power level (0 = weakest, 1 = strongest)
// Each NPC has a unique race (same rules as real players — max 2 per race)
//
// Roster: the four founding rivals plus ten rivals for every playable race,
// ranging from fresh recruits (powerLevel 0.05) to near-champions (0.95).
const FOUNDING_NPCS = [
  { username: "ZeroChill",      password: "npc_zerochill_2024",      powerLevel: 1.0, race: "elf",       gender: "female" },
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

// A rival's rank follows its tower progress, on the same curve the game uses
// for players and for tower guardians, so AI accounts rank up as they climb
// instead of sitting on Novice forever.
function rankForNpcProgress(floor: number, level: number): PlayerRank {
  const globalLevel = (Math.max(1, floor) - 1) * 100 + Math.max(1, level);
  return playerRanks[expectedRankIndex(globalLevel)];
}

// The rival ladder spans from a farmable noob to the strongest real player, so
// there is always someone worth fighting and someone who can still win. The band
// is anchored to the live player ladder, but it opens up even when every player
// happens to hold the same power (a fresh server), instead of collapsing the
// whole roster onto one identical stat block.
const NPC_NOOB_RATIO = 0.35;    // weakest rival: a genuine noob
const NPC_MIN_POWER = 15;       // never scale a rival below a token threat
const NPC_REFERENCE_POWER = 50; // 5 stats × 10 — the level-1 reference player

// Scale NPC stats to match player power range
export async function scaleNPCStats() {
  try {
    // Get all non-NPC player accounts
    const allAccounts = await storage.getAllAccounts();
    const playerAccounts = allAccounts.filter(acc => !isNPCAccount(acc.username) && acc.role !== "admin");

    // Effective power, rank bonus included, so rivals are measured on the same
    // scale combat uses. Rivals carry no gear, so base stats are the fair input.
    const playerPowers = playerAccounts.map(acc => {
      const stats = acc.stats as any || {};
      const base = (stats.Str || 10) + (stats.Def || 10) + (stats.Spd || 10) + (stats.Int || 10) + (stats.Luck || 10);
      return base * (1 + (RANK_STAT_BONUS_PCT[acc.rank ?? "Novice"] ?? 0) / 100);
    });

    const topPower = playerPowers.length ? Math.max(...playerPowers) : NPC_REFERENCE_POWER;
    const lowPower = playerPowers.length ? Math.min(...playerPowers) : NPC_REFERENCE_POWER;
    // No rival out-powers the strongest real player; the weakest is a noob. When
    // the ladder is compressed the band still opens to NPC_NOOB_RATIO of the top.
    const floorPower = Math.max(NPC_MIN_POWER, Math.min(lowPower, topPower * NPC_NOOB_RATIO));

    console.log(`[NPC] Player power range: ${Math.round(lowPower)} - ${Math.round(topPower)}; rival band ${Math.round(floorPower)} - ${Math.round(topPower)}`);

    // Scale each NPC across the band by its power level.
    for (const npc of NPC_PLAYERS) {
      const account = await storage.getAccountByUsername(npc.username);
      if (!account) continue;

      const targetPower = Math.round(floorPower + (topPower - floorPower) * npc.powerLevel);

      // Rank follows tower progress. Stats are budgeted before the rank bonus is
      // applied, so the finished (post-bonus) power still lands on the target.
      const rank = rankForNpcProgress(account.npcFloor, account.npcLevel);
      const rankMult = 1 + (RANK_STAT_BONUS_PCT[rank] ?? 0) / 100;
      const statBudget = targetPower / rankMult;

      // Spread the power evenly, then hand the leftover points out for flavor.
      // Deterministic per rival, so rescaling never reshuffles the same build.
      const baseStat = Math.max(1, Math.floor(statBudget / 5));
      const newStats = { Str: baseStat, Def: baseStat, Spd: baseStat, Int: baseStat, Luck: baseStat, Pot: 0 };
      const statKeys = ["Str", "Def", "Spd", "Int", "Luck"] as const;
      let leftover = Math.floor(statBudget) - baseStat * 5;
      let cursor = hashName(npc.username) % statKeys.length;
      while (leftover > 0) {
        newStats[statKeys[cursor % statKeys.length]]++;
        cursor++;
        leftover--;
      }

      await storage.updateAccount(account.id, { stats: newStats, rank });
      const total = newStats.Str + newStats.Def + newStats.Spd + newStats.Int + newStats.Luck;
      console.log(`[NPC] Scaled ${npc.username} to ${rank} with power ${total} (${Math.round(npc.powerLevel * 100)}% rival)`);
    }

    console.log("[NPC] NPC stats scaling complete");
  } catch (error) {
    console.error("[NPC] Failed to scale NPC stats:", error);
  }
}

// NPC progression - called periodically so rivals visibly keep playing
export async function progressNPCAccounts() {
  for (const npc of NPC_PLAYERS) {
    const account = await storage.getAccountByUsername(npc.username);
    if (!account) continue;
    
    // Rivals play most ticks: climb the tower, bank loot, win and lose fights.
    if (Math.random() > 0.75) continue;
    
    let newLevel = account.npcLevel + 1;
    let newFloor = account.npcFloor;
    
    if (newLevel > 100) {
      newLevel = 1;
      newFloor = Math.min(newFloor + 1, 50);
    }
    
    // NPCs don't progress past floor 25 to keep them beatable
    if (newFloor > 25) continue;
    
    await storage.updateNpcProgress(account.id, newFloor, newLevel);
    await storage.updateAccount(account.id, {
      trainingPoints: account.trainingPoints + Math.floor(Math.random() * 100) + 10,
      gold: account.gold + Math.floor(Math.random() * 500) + 50,
      wins: account.wins + (Math.random() < 0.6 ? 1 : 0),
      losses: account.losses + (Math.random() < 0.25 ? 1 : 0),
      // Rivals rank up with their tower climb, just like players do.
      rank: rankForNpcProgress(newFloor, newLevel),
    });
  }

  // Cached boards would otherwise hide the rivals' activity for up to a day.
  await db.delete(leaderboardCache);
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
