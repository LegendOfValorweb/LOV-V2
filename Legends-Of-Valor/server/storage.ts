import { accounts, inventoryItems, events, eventRegistrations, challenges, pets, leaderboardCache, quests, questAssignments, guilds, guildMembers, guildInvites, guildChat, guildVaultLogs, guildApplications, skillAuctions, skillBids, playerSkills, activityFeed, guildBattles, trades, tradeItems, tradeHistory, soulLinks, type Account, type InsertAccount, type InventoryItem, type InsertInventoryItem, type PlayerStats, type Equipped, type PlayerRank, type Event, type InsertEvent, type EventRegistration, type InsertEventRegistration, type Challenge, type InsertChallenge, type ChallengeStatus, type Pet, type InsertPet, type PetStats, type PetTier, type LeaderboardCache, type LeaderboardEntry, type Quest, type InsertQuest, type QuestAssignment, type InsertQuestAssignment, type QuestAssignmentStatus, type QuestRewards, type Guild, type InsertGuild, type GuildMember, type InsertGuildMember, type GuildInvite, type InsertGuildInvite, type GuildBank, type GuildRole, type GuildVaultLog, type InsertGuildVaultLog, type GuildApplication, type InsertGuildApplication, type GuildApplicationStatus, type SkillAuction, type InsertSkillAuction, type SkillBid, type InsertSkillBid, type PlayerSkill, type InsertPlayerSkill, type ActivityFeed, type InsertActivityFeed, type GuildBattle, type InsertGuildBattle, type GuildBattleStatus, type Trade, type InsertTrade, type TradeItem, type InsertTradeItem, type TradeStatus, type TradeHistory, type InsertTradeHistory, type SoulLink, type InsertSoulLink, type SoulLinkStatus, type GuildChatMessage, type InsertGuildChat, playerInbox, type PlayerInboxMessage, type InsertPlayerInbox } from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, asc, sql } from "drizzle-orm";
import type { Stats } from "@shared/schema";

export interface IStorage {
  getAccount(id: string): Promise<Account | undefined>;
  getAccountByUsername(username: string): Promise<Account | undefined>;
  createAccount(account: InsertAccount): Promise<Account>;
  updateAccountGold(id: string, gold: number): Promise<Account | undefined>;
  updateAccountStats(id: string, stats: PlayerStats): Promise<Account | undefined>;
  updateAccountEquipped(id: string, equipped: Equipped): Promise<Account | undefined>;
  updateAccountRank(id: string, rank: PlayerRank): Promise<Account | undefined>;
  updateAccountWins(id: string, wins: number): Promise<Account | undefined>;
  updateAccountLosses(id: string, losses: number): Promise<Account | undefined>;
  updateAccountResources(id: string, data: Partial<Pick<Account, "rubies" | "soulShards" | "focusedShards" | "pets" | "soulGins" | "beakCoins">>): Promise<Account | undefined>;
  updateAccount(id: string, data: Partial<Pick<Account, "gold" | "rubies" | "soulShards" | "focusedShards" | "trainingPoints" | "petExp" | "runes" | "pets" | "stats" | "equipped" | "rank" | "wins" | "losses" | "baseTier" | "baseSkin" | "trophies" | "soulGins" | "beakCoins" | "geneticTraits" | "artifactId" | "artifactSlots">>): Promise<Account | undefined>;
  capAccountResources(id: string): Promise<void>;
  
  getInventoryByAccount(accountId: string): Promise<InventoryItem[]>;
  getInventoryItem(id: string): Promise<InventoryItem | undefined>;
  updateInventoryItemStats(id: string, stats: Partial<Stats>): Promise<InventoryItem | undefined>;
  addToInventory(item: InsertInventoryItem): Promise<InventoryItem>;
  removeFromInventory(id: string): Promise<void>;
  
  getAllAccounts(): Promise<Account[]>;
  deleteAccount(id: string): Promise<void>;
  
  createEvent(event: InsertEvent): Promise<Event>;
  getEvent(id: string): Promise<Event | undefined>;
  getAllEvents(): Promise<Event[]>;
  deleteEvent(id: string): Promise<void>;
  
  registerForEvent(registration: InsertEventRegistration): Promise<EventRegistration>;
  unregisterFromEvent(eventId: string, accountId: string): Promise<void>;
  getEventRegistrations(eventId: string): Promise<EventRegistration[]>;
  getPlayerEventRegistrations(accountId: string): Promise<EventRegistration[]>;
  isRegisteredForEvent(eventId: string, accountId: string): Promise<boolean>;
  
  createChallenge(challenge: InsertChallenge): Promise<Challenge>;
  getChallenge(id: string): Promise<Challenge | undefined>;
  getChallengesForPlayer(accountId: string): Promise<Challenge[]>;
  getPendingChallenges(): Promise<Challenge[]>;
  getAcceptedChallenges(): Promise<Challenge[]>;
  updateChallengeStatus(id: string, status: ChallengeStatus, acceptedAt?: Date): Promise<Challenge | undefined>;
  setChallengeWinner(id: string, winnerId: string): Promise<Challenge | undefined>;
  updateChallengeCombatState(id: string, combatState: any): Promise<Challenge | undefined>;
  
  createPet(pet: InsertPet): Promise<Pet>;
  getPet(id: string): Promise<Pet | undefined>;
  getPetsByAccount(accountId: string): Promise<Pet[]>;
  getAllPets(): Promise<Pet[]>;
  updatePet(id: string, data: Partial<Pick<Pet, "name" | "tier" | "exp" | "stats" | "element" | "elements" | "accountId" | "bondLevel" | "rebirthCount" | "personality" | "skin">>): Promise<Pet | undefined>;
  deletePet(id: string): Promise<void>;
  
  updateLastActive(id: string): Promise<void>;
  updateNpcProgress(id: string, floor: number, level: number): Promise<Account | undefined>;
  
  // Leaderboard methods
  getLeaderboardCache(type: string): Promise<LeaderboardCache | undefined>;
  setLeaderboardCache(type: string, data: LeaderboardEntry[]): Promise<LeaderboardCache>;
  
  // Quest methods
  createQuest(quest: InsertQuest): Promise<Quest>;
  getQuest(id: string): Promise<Quest | undefined>;
  getAllQuests(): Promise<Quest[]>;
  updateQuestStatus(id: string, status: string): Promise<Quest | undefined>;
  deleteQuest(id: string): Promise<void>;
  
  createQuestAssignment(assignment: InsertQuestAssignment): Promise<QuestAssignment>;
  getQuestAssignment(id: string): Promise<QuestAssignment | undefined>;
  getQuestAssignmentsByQuest(questId: string): Promise<QuestAssignment[]>;
  getQuestAssignmentsByAccount(accountId: string): Promise<QuestAssignment[]>;
  updateQuestAssignmentStatus(id: string, status: QuestAssignmentStatus): Promise<QuestAssignment | undefined>;
  applyQuestRewards(accountId: string, rewards: QuestRewards): Promise<Account | undefined>;
  
  // Guild methods
  createGuild(guild: InsertGuild): Promise<Guild>;
  getGuild(id: string): Promise<Guild | undefined>;
  getGuildByName(name: string): Promise<Guild | undefined>;
  getAllGuilds(): Promise<Guild[]>;
  updateGuildBank(id: string, bank: GuildBank): Promise<Guild | undefined>;
  updateGuildDungeonProgress(id: string, floor: number, level: number): Promise<Guild | undefined>;
  deleteGuild(id: string): Promise<void>;
  
  addGuildMember(member: InsertGuildMember): Promise<GuildMember>;
  getGuildMember(accountId: string): Promise<GuildMember | undefined>;
  getGuildMembers(guildId: string): Promise<GuildMember[]>;
  removeGuildMember(accountId: string): Promise<void>;
  updateGuildMemberRole(accountId: string, role: GuildRole): Promise<GuildMember | undefined>;
  
  createGuildVaultLog(log: InsertGuildVaultLog): Promise<GuildVaultLog>;
  getGuildVaultLogs(guildId: string, limit?: number): Promise<GuildVaultLog[]>;
  
  createGuildInvite(invite: InsertGuildInvite): Promise<GuildInvite>;
  getGuildInvite(id: string): Promise<GuildInvite | undefined>;
  getGuildInvitesByAccount(accountId: string): Promise<GuildInvite[]>;
  getGuildInvitesByGuild(guildId: string): Promise<GuildInvite[]>;
  deleteGuildInvite(id: string): Promise<void>;

  createGuildApplication(application: InsertGuildApplication): Promise<GuildApplication>;
  getGuildApplication(id: string): Promise<GuildApplication | undefined>;
  getPendingGuildApplicationByApplicant(applicantId: string): Promise<GuildApplication | undefined>;
  getGuildApplicationsByGuild(guildId: string): Promise<GuildApplication[]>;
  updateGuildApplicationStatus(id: string, status: GuildApplicationStatus): Promise<GuildApplication | undefined>;
  deleteGuildApplication(id: string): Promise<void>;
  
  // Skill auction methods
  createSkillAuction(auction: InsertSkillAuction): Promise<SkillAuction>;
  getSkillAuction(id: string): Promise<SkillAuction | undefined>;
  getActiveAuction(): Promise<SkillAuction | undefined>;
  getQueuedAuctions(): Promise<SkillAuction[]>;
  updateSkillAuction(id: string, data: Partial<SkillAuction>): Promise<SkillAuction | undefined>;
  deleteSkillAuction(id: string): Promise<void>;
  
  createSkillBid(bid: InsertSkillBid): Promise<SkillBid>;
  getSkillBid(id: string): Promise<SkillBid | undefined>;
  getAuctionBids(auctionId: string): Promise<SkillBid[]>;
  getHighestBid(auctionId: string): Promise<SkillBid | undefined>;
  
  // Player skills methods
  addPlayerSkill(skill: InsertPlayerSkill): Promise<PlayerSkill>;
  getPlayerSkills(accountId: string): Promise<PlayerSkill[]>;
  getPlayerSkill(id: string): Promise<PlayerSkill | undefined>;
  updatePlayerSkill(id: string, data: Partial<PlayerSkill>): Promise<PlayerSkill | undefined>;
  getEquippedSkill(accountId: string): Promise<PlayerSkill | undefined>;
  
  // Activity feed methods
  createActivityFeed(activity: InsertActivityFeed): Promise<ActivityFeed>;
  getRecentActivities(limit?: number): Promise<ActivityFeed[]>;

  // Player inbox
  createInboxMessage(message: InsertPlayerInbox): Promise<PlayerInboxMessage>;
  createInboxMessageForPlayers(message: Omit<InsertPlayerInbox, "accountId">): Promise<number>;
  getInboxMessages(accountId: string): Promise<PlayerInboxMessage[]>;
  getUnreadInboxCount(accountId: string): Promise<number>;
  markInboxMessageRead(accountId: string, messageId: string): Promise<PlayerInboxMessage | undefined>;
  markAllInboxRead(accountId: string): Promise<void>;
  deleteInboxMessage(accountId: string, messageId: string): Promise<void>;
  
  // Guild battle methods
  createGuildBattle(battle: InsertGuildBattle): Promise<GuildBattle>;
  getGuildBattle(id: string): Promise<GuildBattle | undefined>;
  getGuildBattlesByGuild(guildId: string): Promise<GuildBattle[]>;
  getPendingGuildBattles(): Promise<GuildBattle[]>;
  getActiveGuildBattles(): Promise<GuildBattle[]>;
  updateGuildBattle(id: string, data: Partial<GuildBattle>): Promise<GuildBattle | undefined>;
  updateGuildWins(id: string, wins: number): Promise<Guild | undefined>;
  
  // Trade methods
  createTrade(trade: InsertTrade): Promise<Trade>;
  getTrade(id: string): Promise<Trade | undefined>;
  getTradesByAccount(accountId: string): Promise<Trade[]>;
  getPendingTradesForAccount(accountId: string): Promise<Trade[]>;
  updateTrade(id: string, data: Partial<Trade>): Promise<Trade | undefined>;
  addTradeItem(item: InsertTradeItem): Promise<TradeItem>;
  getTradeItems(tradeId: string): Promise<TradeItem[]>;
  removeTradeItem(id: string): Promise<void>;
  
  // Guild level methods
  updateGuildLevel(id: string, level: number): Promise<Guild | undefined>;
  getGuildChat(guildId: string, limit?: number): Promise<GuildChatMessage[]>;
  createGuildChatMessage(message: InsertGuildChat): Promise<GuildChatMessage>;

  createTradeHistory(entry: InsertTradeHistory): Promise<TradeHistory>;
  getTradeHistory(accountId: string, limit?: number): Promise<TradeHistory[]>;

  createSoulLink(link: InsertSoulLink): Promise<SoulLink>;
  getSoulLink(id: string): Promise<SoulLink | undefined>;
  getActiveSoulLinks(accountId: string): Promise<SoulLink[]>;
  updateSoulLink(id: string, data: Partial<SoulLink>): Promise<SoulLink | undefined>;
}

// ── In-process TTL cache ─────────────────────────────────────────────────────
// Dramatically reduces DB round-trips for the most-queried data. Short TTLs
// ensure data stays fresh; writes always populate the cache with fresh data.
const ACCT_TTL = 15_000;  // 15 s
const INV_TTL  = 20_000;  // 20 s

interface CE<T> { v: T; exp: number }
const _accId  = new Map<string, CE<Account>>();
const _accUsr = new Map<string, CE<Account>>();
const _inv    = new Map<string, CE<InventoryItem[]>>();

function cg<T>(m: Map<string, CE<T>>, k: string): T | undefined {
  const e = m.get(k);
  if (!e) return undefined;
  if (Date.now() > e.exp) { m.delete(k); return undefined; }
  return e.v;
}
function cs<T>(m: Map<string, CE<T>>, k: string, v: T, ttl: number): void {
  m.set(k, { v, exp: Date.now() + ttl });
}
function cacheAcct(a: Account): void {
  cs(_accId,  a.id,       a, ACCT_TTL);
  cs(_accUsr, a.username, a, ACCT_TTL);
}
function evictAcct(id: string): void {
  const e = _accId.get(id);
  if (e) _accUsr.delete(e.v.username);
  _accId.delete(id);
}
// Exported so routes.ts can evict after direct db.update calls (bypassing storage methods)
export function evictAccountCache(id: string): void { evictAcct(id); }
export function evictAllAccountCache(): void { _accId.clear(); _accUsr.clear(); }
/** Exported so routes.ts can evict after direct inventory db writes (gems, reforging). */
export function evictInventoryCache(accountId: string): void { _inv.delete(accountId); }
// ─────────────────────────────────────────────────────────────────────────────

export class DatabaseStorage implements IStorage {
  async getAccount(id: string): Promise<Account | undefined> {
    const cached = cg(_accId, id);
    if (cached) return cached;
    const [account] = await db.select().from(accounts).where(eq(accounts.id, id));
    if (account) cacheAcct(account);
    return account || undefined;
  }

  async getAccountByUsername(username: string): Promise<Account | undefined> {
    const cached = cg(_accUsr, username);
    if (cached) return cached;
    const [account] = await db.select().from(accounts).where(eq(accounts.username, username));
    if (account) cacheAcct(account);
    return account || undefined;
  }

  async createAccount(insertAccount: InsertAccount): Promise<Account> {
    const [account] = await db
      .insert(accounts)
      .values([insertAccount as any])
      .returning();
    
    // Assign a random pet to new players
    if (account.role === "player") {
      const { petElements } = await import("@shared/schema");
      const randomElement = petElements[Math.floor(Math.random() * petElements.length)];
      await db.insert(pets).values([{
        accountId: account.id,
        name: `${randomElement} Spirit`,
        element: randomElement,
        elements: [randomElement],
        tier: "egg",
        exp: 0,
        stats: { Str: 1, Spd: 1, Luck: 1, ElementalPower: 1 }
      } as any]);
    }
    
    return account;
  }

  async updateAccountGold(id: string, gold: number): Promise<Account | undefined> {
    const [account] = await db
      .update(accounts)
      .set({ gold })
      .where(eq(accounts.id, id))
      .returning();
    if (account) cacheAcct(account);
    return account || undefined;
  }

  async updateAccountStats(id: string, stats: PlayerStats): Promise<Account | undefined> {
    const [account] = await db
      .update(accounts)
      .set({ stats })
      .where(eq(accounts.id, id))
      .returning();
    if (account) cacheAcct(account);
    return account || undefined;
  }

  async updateAccountEquipped(id: string, equipped: Equipped): Promise<Account | undefined> {
    const [account] = await db
      .update(accounts)
      .set({ equipped })
      .where(eq(accounts.id, id))
      .returning();
    if (account) cacheAcct(account);
    return account || undefined;
  }

  async updateAccountRank(id: string, rank: PlayerRank): Promise<Account | undefined> {
    const [account] = await db
      .update(accounts)
      .set({ rank })
      .where(eq(accounts.id, id))
      .returning();
    if (account) cacheAcct(account);
    return account || undefined;
  }

  async updateAccountWins(id: string, wins: number): Promise<Account | undefined> {
    const [account] = await db
      .update(accounts)
      .set({ wins })
      .where(eq(accounts.id, id))
      .returning();
    if (account) cacheAcct(account);
    return account || undefined;
  }

  async updateAccountLosses(id: string, losses: number): Promise<Account | undefined> {
    const [account] = await db
      .update(accounts)
      .set({ losses })
      .where(eq(accounts.id, id))
      .returning();
    if (account) cacheAcct(account);
    return account || undefined;
  }

  async updateAccountResources(id: string, data: Partial<Pick<Account, "rubies" | "soulShards" | "focusedShards" | "pets" | "soulGins" | "beakCoins">>): Promise<Account | undefined> {
    const [account] = await db
      .update(accounts)
      .set(data)
      .where(eq(accounts.id, id))
      .returning();
    if (account) cacheAcct(account);
    return account || undefined;
  }

  async updateAccount(id: string, data: Partial<Pick<Account, "gold" | "rubies" | "soulShards" | "focusedShards" | "trainingPoints" | "petExp" | "runes" | "pets" | "stats" | "equipped" | "rank" | "wins" | "losses" | "pvpWins" | "pvpLosses" | "baseTier" | "baseSkin" | "trophies" | "soulGins" | "beakCoins" | "valorTokens" | "geneticTraits" | "artifactId" | "artifactSlots">>): Promise<Account | undefined> {
    const cap = (val: number | undefined) => val !== undefined ? Math.min(val, Number.MAX_SAFE_INTEGER) : undefined;
    const cappedData = {
      ...data,
      gold: cap(data.gold),
      rubies: cap(data.rubies),
      soulShards: cap(data.soulShards),
      focusedShards: cap(data.focusedShards),
      trainingPoints: cap(data.trainingPoints),
      petExp: cap(data.petExp),
      runes: cap(data.runes),
      valorTokens: cap(data.valorTokens),
    };
    // Remove undefined values
    Object.keys(cappedData).forEach(key => cappedData[key as keyof typeof cappedData] === undefined && delete cappedData[key as keyof typeof cappedData]);
    
    const [account] = await db
      .update(accounts)
      .set(cappedData)
      .where(eq(accounts.id, id))
      .returning();
    if (account) cacheAcct(account);
    return account || undefined;
  }

  async capAccountResources(id: string): Promise<void> {
    const MAX_SAFE = 9007199254740991;
    await db.execute(sql`
      UPDATE accounts SET
        gold = LEAST(gold, ${MAX_SAFE}),
        rubies = LEAST(rubies, ${MAX_SAFE}),
        soul_shards = LEAST(soul_shards, ${MAX_SAFE}),
        focused_shards = LEAST(focused_shards, ${MAX_SAFE}),
        training_points = LEAST(training_points, ${MAX_SAFE}),
        pet_exp = LEAST(pet_exp, ${MAX_SAFE}),
        runes = LEAST(runes, ${MAX_SAFE}),
        soul_gins = LEAST(soul_gins, ${MAX_SAFE}),
        beak_coins = LEAST(beak_coins, ${MAX_SAFE}),
        valor_tokens = LEAST(valor_tokens, ${MAX_SAFE}),
        bait = LEAST(bait, ${MAX_SAFE}),
        crafting_mats = LEAST(crafting_mats, ${MAX_SAFE}),
        mystic_shards = LEAST(mystic_shards, ${MAX_SAFE}),
        pet_eggs = LEAST(pet_eggs, ${MAX_SAFE}),
        rare_pet_eggs = LEAST(rare_pet_eggs, ${MAX_SAFE}),
        epic_pet_eggs = LEAST(epic_pet_eggs, ${MAX_SAFE}),
        mythic_pet_eggs = LEAST(mythic_pet_eggs, ${MAX_SAFE}),
        skin_tickets = LEAST(skin_tickets, ${MAX_SAFE}),
        rare_skin_tickets = LEAST(rare_skin_tickets, ${MAX_SAFE}),
        epic_skin_tickets = LEAST(epic_skin_tickets, ${MAX_SAFE}),
        mythic_skin_tickets = LEAST(mythic_skin_tickets, ${MAX_SAFE}),
        vault_gold = LEAST(vault_gold, ${MAX_SAFE}),
        mercenary_income_collected = LEAST(mercenary_income_collected, ${MAX_SAFE}),
        unity_coins = LEAST(unity_coins, ${MAX_SAFE})
      WHERE id = ${id}
    `);
    // The row was changed behind the cache's back; drop it so callers (and the
    // admin list) read the capped values instead of the stale oversized ones.
    evictAcct(id);
  }

  async getInventoryByAccount(accountId: string): Promise<InventoryItem[]> {
    const cached = cg(_inv, accountId);
    if (cached) return cached;
    const items = await db.select().from(inventoryItems).where(eq(inventoryItems.accountId, accountId));
    cs(_inv, accountId, items, INV_TTL);
    return items;
  }

  async getInventoryItem(id: string): Promise<InventoryItem | undefined> {
    const [item] = await db.select().from(inventoryItems).where(eq(inventoryItems.id, id));
    return item || undefined;
  }

  async updateInventoryItemStats(id: string, stats: Partial<Stats>): Promise<InventoryItem | undefined> {
    const [item] = await db
      .update(inventoryItems)
      .set({ stats })
      .where(eq(inventoryItems.id, id))
      .returning();
    if (item) _inv.delete(item.accountId);
    return item || undefined;
  }

  async addToInventory(insertItem: InsertInventoryItem): Promise<InventoryItem> {
    const [item] = await db
      .insert(inventoryItems)
      .values([insertItem as any])
      .returning();
    _inv.delete(insertItem.accountId); // invalidate so next read is fresh
    return item;
  }

  async removeFromInventory(id: string): Promise<void> {
    // Fetch accountId first so we can invalidate the right cache entry
    const [item] = await db
      .select({ accountId: inventoryItems.accountId })
      .from(inventoryItems)
      .where(eq(inventoryItems.id, id));
    await db.delete(inventoryItems).where(eq(inventoryItems.id, id));
    if (item) _inv.delete(item.accountId);
  }

  async getAllAccounts(): Promise<Account[]> {
    return db.select().from(accounts);
  }

  async deleteAccount(id: string): Promise<void> {
    evictAcct(id);
    await db.transaction(async (tx) => {
      // FKs to accounts are not ON DELETE CASCADE, so clear every referencing row first,
      // otherwise deleting any player with inventory/pets/history fails.
      const refs = await tx.execute(sql`
        select conrelid::regclass::text as tbl, a.attname as col
        from pg_constraint c
        join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
        where c.contype = 'f' and c.confrelid = 'accounts'::regclass
      `);
      const rows = ((refs as any).rows ?? []) as { tbl: string; col: string }[];
      for (const r of rows) {
        await tx.execute(sql`delete from ${sql.identifier(r.tbl)} where ${sql.identifier(r.col)} = ${id}`);
      }
      await tx.delete(accounts).where(eq(accounts.id, id));
    });
  }

  async createEvent(event: InsertEvent): Promise<Event> {
    const [newEvent] = await db.insert(events).values(event).returning();
    return newEvent;
  }

  async getEvent(id: string): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.id, id));
    return event || undefined;
  }

  async getAllEvents(): Promise<Event[]> {
    return db.select().from(events);
  }

  async deleteEvent(id: string): Promise<void> {
    await db.delete(events).where(eq(events.id, id));
  }

  async registerForEvent(registration: InsertEventRegistration): Promise<EventRegistration> {
    const [newRegistration] = await db.insert(eventRegistrations).values(registration).returning();
    return newRegistration;
  }

  async unregisterFromEvent(eventId: string, accountId: string): Promise<void> {
    await db.delete(eventRegistrations).where(
      and(
        eq(eventRegistrations.eventId, eventId),
        eq(eventRegistrations.accountId, accountId)
      )
    );
  }

  async getEventRegistrations(eventId: string): Promise<EventRegistration[]> {
    return db.select().from(eventRegistrations).where(eq(eventRegistrations.eventId, eventId));
  }

  async getPlayerEventRegistrations(accountId: string): Promise<EventRegistration[]> {
    return db.select().from(eventRegistrations).where(eq(eventRegistrations.accountId, accountId));
  }

  async isRegisteredForEvent(eventId: string, accountId: string): Promise<boolean> {
    const [registration] = await db.select().from(eventRegistrations).where(
      and(
        eq(eventRegistrations.eventId, eventId),
        eq(eventRegistrations.accountId, accountId)
      )
    );
    return !!registration;
  }

  async createChallenge(challenge: InsertChallenge): Promise<Challenge> {
    const [newChallenge] = await db.insert(challenges).values([challenge as any]).returning();
    return newChallenge;
  }

  async getChallenge(id: string): Promise<Challenge | undefined> {
    const [challenge] = await db.select().from(challenges).where(eq(challenges.id, id));
    return challenge || undefined;
  }

  async getChallengesForPlayer(accountId: string): Promise<Challenge[]> {
    return db.select().from(challenges).where(
      or(
        eq(challenges.challengerId, accountId),
        eq(challenges.challengedId, accountId)
      )
    );
  }

  async getAcceptedChallenges(): Promise<Challenge[]> {
    return db.select().from(challenges).where(eq(challenges.status, "accepted"));
  }

  async getPendingChallenges(): Promise<Challenge[]> {
    return db.select().from(challenges).where(eq(challenges.status, "pending"));
  }

  async updateChallengeStatus(id: string, status: ChallengeStatus, acceptedAt?: Date): Promise<Challenge | undefined> {
    const updateData: Partial<Challenge> = { status };
    if (acceptedAt) {
      updateData.acceptedAt = acceptedAt;
    }
    const [challenge] = await db.update(challenges).set(updateData).where(eq(challenges.id, id)).returning();
    return challenge || undefined;
  }

  async setChallengeWinner(id: string, winnerId: string): Promise<Challenge | undefined> {
    const [challenge] = await db.update(challenges).set({ 
      winnerId, 
      status: "completed" as ChallengeStatus,
      completedAt: new Date()
    }).where(eq(challenges.id, id)).returning();
    return challenge || undefined;
  }
  
  async updateChallengeCombatState(id: string, combatState: any): Promise<Challenge | undefined> {
    const [challenge] = await db.update(challenges).set({ 
      combatState
    }).where(eq(challenges.id, id)).returning();
    return challenge || undefined;
  }

  async createPet(pet: InsertPet): Promise<Pet> {
    const [newPet] = await db.insert(pets).values([pet as any]).returning();
    return newPet;
  }

  async getPet(id: string): Promise<Pet | undefined> {
    const [pet] = await db.select().from(pets).where(eq(pets.id, id));
    return pet || undefined;
  }

  async getPetsByAccount(accountId: string): Promise<Pet[]> {
    return db.select().from(pets).where(eq(pets.accountId, accountId));
  }

  async getAllPets(): Promise<Pet[]> {
    return db.select().from(pets);
  }

  async updatePet(id: string, data: Partial<Pick<Pet, "name" | "tier" | "exp" | "stats" | "element" | "elements" | "accountId" | "bondLevel" | "rebirthCount" | "personality" | "skin">>): Promise<Pet | undefined> {
    const [pet] = await db.update(pets).set(data).where(eq(pets.id, id)).returning();
    return pet || undefined;
  }

  async deletePet(id: string): Promise<void> {
    await db.delete(pets).where(eq(pets.id, id));
  }

  async updateLastActive(id: string): Promise<void> {
    await db.update(accounts).set({ lastActive: new Date() }).where(eq(accounts.id, id));
  }

  async updateNpcProgress(id: string, floor: number, level: number): Promise<Account | undefined> {
    const [account] = await db
      .update(accounts)
      .set({
        npcFloor: floor,
        npcLevel: level,
        // Keep the deepest floor ever reached — prestige resets npcFloor but not
        // this record, which powers the tower "skip ahead" option.
        highestNpcFloor: sql`GREATEST(${accounts.highestNpcFloor}, ${floor})`,
      })
      .where(eq(accounts.id, id))
      .returning();
    return account || undefined;
  }

  // Leaderboard methods
  async getLeaderboardCache(type: string): Promise<LeaderboardCache | undefined> {
    const [cache] = await db.select().from(leaderboardCache).where(eq(leaderboardCache.type, type));
    return cache || undefined;
  }

  async setLeaderboardCache(type: string, data: LeaderboardEntry[]): Promise<LeaderboardCache> {
    // Delete existing cache for this type
    await db.delete(leaderboardCache).where(eq(leaderboardCache.type, type));
    // Insert new cache
    const [cache] = await db.insert(leaderboardCache).values({
      type,
      data,
      refreshedAt: new Date(),
    }).returning();
    return cache;
  }

  // Quest methods
  async createQuest(quest: InsertQuest): Promise<Quest> {
    const [newQuest] = await db.insert(quests).values([quest as any]).returning();
    return newQuest;
  }

  async getQuest(id: string): Promise<Quest | undefined> {
    const [quest] = await db.select().from(quests).where(eq(quests.id, id));
    return quest || undefined;
  }

  async getAllQuests(): Promise<Quest[]> {
    return db.select().from(quests).orderBy(desc(quests.createdAt));
  }

  async updateQuestStatus(id: string, status: string): Promise<Quest | undefined> {
    const [quest] = await db.update(quests).set({ status: status as any }).where(eq(quests.id, id)).returning();
    return quest || undefined;
  }

  async deleteQuest(id: string): Promise<void> {
    await db.delete(quests).where(eq(quests.id, id));
  }

  async createQuestAssignment(assignment: InsertQuestAssignment): Promise<QuestAssignment> {
    const [newAssignment] = await db.insert(questAssignments).values([assignment as any]).returning();
    return newAssignment;
  }

  async getQuestAssignment(id: string): Promise<QuestAssignment | undefined> {
    const [assignment] = await db.select().from(questAssignments).where(eq(questAssignments.id, id));
    return assignment || undefined;
  }

  async getQuestAssignmentsByQuest(questId: string): Promise<QuestAssignment[]> {
    return db.select().from(questAssignments).where(eq(questAssignments.questId, questId));
  }

  async getQuestAssignmentsByAccount(accountId: string): Promise<QuestAssignment[]> {
    return db.select().from(questAssignments).where(eq(questAssignments.accountId, accountId));
  }

  async updateQuestAssignmentStatus(id: string, status: QuestAssignmentStatus): Promise<QuestAssignment | undefined> {
    const updateData: any = { status };
    if (status === "accepted") updateData.acceptedAt = new Date();
    if (status === "completed") updateData.completedAt = new Date();
    if (status === "rewarded") updateData.rewardedAt = new Date();
    
    const [assignment] = await db.update(questAssignments).set(updateData).where(eq(questAssignments.id, id)).returning();
    return assignment || undefined;
  }

  async applyQuestRewards(accountId: string, rewards: QuestRewards): Promise<Account | undefined> {
    const account = await this.getAccount(accountId);
    if (!account) return undefined;

    const cap = (val: number) => Math.min(val, Number.MAX_SAFE_INTEGER);

    const updateData: any = {};
    if (rewards.gold) updateData.gold = cap(account.gold + rewards.gold);
    if (rewards.rubies) updateData.rubies = cap((account.rubies || 0) + rewards.rubies);
    if (rewards.soulShards) updateData.soulShards = cap((account.soulShards || 0) + rewards.soulShards);
    if (rewards.focusedShards) updateData.focusedShards = cap((account.focusedShards || 0) + rewards.focusedShards);
    if (rewards.trainingPoints) updateData.trainingPoints = cap((account.trainingPoints || 0) + rewards.trainingPoints);
    if (rewards.runes) updateData.runes = cap((account.runes || 0) + rewards.runes);
    if (rewards.petExp) updateData.petExp = cap((account.petExp || 0) + rewards.petExp);

    if (Object.keys(updateData).length === 0) return account;

    const [updated] = await db.update(accounts).set(updateData).where(eq(accounts.id, accountId)).returning();
    return updated || undefined;
  }

  // Guild methods
  async createGuild(guild: InsertGuild): Promise<Guild> {
    const [newGuild] = await db.insert(guilds).values([guild as any]).returning();
    return newGuild;
  }

  async getGuild(id: string): Promise<Guild | undefined> {
    const [guild] = await db.select().from(guilds).where(eq(guilds.id, id));
    return guild || undefined;
  }

  async getGuildByName(name: string): Promise<Guild | undefined> {
    const [guild] = await db.select().from(guilds).where(eq(guilds.name, name));
    return guild || undefined;
  }

  async getAllGuilds(): Promise<Guild[]> {
    return db.select().from(guilds).orderBy(desc(guilds.createdAt));
  }

  async updateGuildBank(id: string, bank: GuildBank): Promise<Guild | undefined> {
    const [guild] = await db.update(guilds).set({ bank }).where(eq(guilds.id, id)).returning();
    return guild || undefined;
  }

  async updateGuildDungeonProgress(id: string, floor: number, level: number): Promise<Guild | undefined> {
    const [guild] = await db.update(guilds).set({ dungeonFloor: floor, dungeonLevel: level }).where(eq(guilds.id, id)).returning();
    return guild || undefined;
  }

  async deleteGuild(id: string): Promise<void> {
    await db.delete(guilds).where(eq(guilds.id, id));
  }

  async addGuildMember(member: InsertGuildMember): Promise<GuildMember> {
    const [newMember] = await db.insert(guildMembers).values([member as any]).returning();
    return newMember;
  }

  async getGuildMember(accountId: string): Promise<GuildMember | undefined> {
    const [member] = await db.select().from(guildMembers).where(eq(guildMembers.accountId, accountId));
    return member || undefined;
  }

  async getGuildMembers(guildId: string): Promise<GuildMember[]> {
    return db.select().from(guildMembers).where(eq(guildMembers.guildId, guildId));
  }

  async removeGuildMember(accountId: string): Promise<void> {
    await db.delete(guildMembers).where(eq(guildMembers.accountId, accountId));
  }

  async updateGuildMemberRole(accountId: string, role: GuildRole): Promise<GuildMember | undefined> {
    const [member] = await db.update(guildMembers).set({ role }).where(eq(guildMembers.accountId, accountId)).returning();
    return member || undefined;
  }

  async createGuildVaultLog(log: InsertGuildVaultLog): Promise<GuildVaultLog> {
    const [newLog] = await db.insert(guildVaultLogs).values([log as any]).returning();
    return newLog;
  }

  async getGuildVaultLogs(guildId: string, limit = 100): Promise<GuildVaultLog[]> {
    return db.select().from(guildVaultLogs)
      .where(eq(guildVaultLogs.guildId, guildId))
      .orderBy(desc(guildVaultLogs.createdAt))
      .limit(limit);
  }

  async createGuildInvite(invite: InsertGuildInvite): Promise<GuildInvite> {
    const [newInvite] = await db.insert(guildInvites).values([invite as any]).returning();
    return newInvite;
  }

  async getGuildInvite(id: string): Promise<GuildInvite | undefined> {
    const [invite] = await db.select().from(guildInvites).where(eq(guildInvites.id, id));
    return invite || undefined;
  }

  async getGuildInvitesByAccount(accountId: string): Promise<GuildInvite[]> {
    return db.select().from(guildInvites).where(eq(guildInvites.accountId, accountId));
  }

  async getGuildInvitesByGuild(guildId: string): Promise<GuildInvite[]> {
    return db.select().from(guildInvites).where(eq(guildInvites.guildId, guildId));
  }

  async deleteGuildInvite(id: string): Promise<void> {
    await db.delete(guildInvites).where(eq(guildInvites.id, id));
  }

  async createGuildApplication(application: InsertGuildApplication): Promise<GuildApplication> {
    const insert = { guildId: application.guildId, applicantId: application.applicantId, status: application.status as any };
    const [newApplication] = await db.insert(guildApplications).values(insert).returning();
    return newApplication;
  }

  async getGuildApplication(id: string): Promise<GuildApplication | undefined> {
    const [application] = await db.select().from(guildApplications).where(eq(guildApplications.id, id));
    return application || undefined;
  }

  async getPendingGuildApplicationByApplicant(applicantId: string): Promise<GuildApplication | undefined> {
    const [application] = await db.select().from(guildApplications).where(
      and(eq(guildApplications.applicantId, applicantId), eq(guildApplications.status, "pending"))
    );
    return application || undefined;
  }

  async getGuildApplicationsByGuild(guildId: string): Promise<GuildApplication[]> {
    return db.select().from(guildApplications).where(
      and(eq(guildApplications.guildId, guildId), eq(guildApplications.status, "pending"))
    ).orderBy(desc(guildApplications.createdAt));
  }

  async updateGuildApplicationStatus(id: string, status: GuildApplicationStatus): Promise<GuildApplication | undefined> {
    const [application] = await db.update(guildApplications).set({ status }).where(eq(guildApplications.id, id)).returning();
    return application || undefined;
  }

  async deleteGuildApplication(id: string): Promise<void> {
    await db.delete(guildApplications).where(eq(guildApplications.id, id));
  }

  // Skill auction methods
  async createSkillAuction(auction: InsertSkillAuction): Promise<SkillAuction> {
    const [newAuction] = await db.insert(skillAuctions).values([auction as any]).returning();
    return newAuction;
  }

  async getSkillAuction(id: string): Promise<SkillAuction | undefined> {
    const [auction] = await db.select().from(skillAuctions).where(eq(skillAuctions.id, id));
    return auction || undefined;
  }

  async getActiveAuction(): Promise<SkillAuction | undefined> {
    const [auction] = await db.select().from(skillAuctions).where(eq(skillAuctions.status, "active"));
    return auction || undefined;
  }

  async getQueuedAuctions(): Promise<SkillAuction[]> {
    return db.select().from(skillAuctions).where(eq(skillAuctions.status, "queued")).orderBy(asc(skillAuctions.createdAt));
  }

  async updateSkillAuction(id: string, data: Partial<SkillAuction>): Promise<SkillAuction | undefined> {
    const [auction] = await db.update(skillAuctions).set(data).where(eq(skillAuctions.id, id)).returning();
    return auction || undefined;
  }

  async deleteSkillAuction(id: string): Promise<void> {
    await db.delete(skillAuctions).where(eq(skillAuctions.id, id));
  }

  async createSkillBid(bid: InsertSkillBid): Promise<SkillBid> {
    const [newBid] = await db.insert(skillBids).values([bid as any]).returning();
    return newBid;
  }

  async getSkillBid(id: string): Promise<SkillBid | undefined> {
    const [bid] = await db.select().from(skillBids).where(eq(skillBids.id, id));
    return bid || undefined;
  }

  async getAuctionBids(auctionId: string): Promise<SkillBid[]> {
    return db.select().from(skillBids).where(eq(skillBids.auctionId, auctionId)).orderBy(desc(skillBids.amount));
  }

  async getHighestBid(auctionId: string): Promise<SkillBid | undefined> {
    const [bid] = await db.select().from(skillBids).where(eq(skillBids.auctionId, auctionId)).orderBy(desc(skillBids.amount)).limit(1);
    return bid || undefined;
  }

  // Player skills methods
  async addPlayerSkill(skill: InsertPlayerSkill): Promise<PlayerSkill> {
    const [newSkill] = await db.insert(playerSkills).values([skill as any]).returning();
    return newSkill;
  }

  async getPlayerSkills(accountId: string): Promise<PlayerSkill[]> {
    return db.select().from(playerSkills).where(eq(playerSkills.accountId, accountId));
  }

  async getPlayerSkill(id: string): Promise<PlayerSkill | undefined> {
    const [skill] = await db.select().from(playerSkills).where(eq(playerSkills.id, id));
    return skill || undefined;
  }

  async updatePlayerSkill(id: string, data: Partial<PlayerSkill>): Promise<PlayerSkill | undefined> {
    const [skill] = await db.update(playerSkills).set(data).where(eq(playerSkills.id, id)).returning();
    return skill || undefined;
  }

  async getEquippedSkill(accountId: string): Promise<PlayerSkill | undefined> {
    const [skill] = await db.select().from(playerSkills).where(and(eq(playerSkills.accountId, accountId), eq(playerSkills.isEquipped, true)));
    return skill || undefined;
  }

  // Activity feed methods
  async createActivityFeed(activity: InsertActivityFeed): Promise<ActivityFeed> {
    const [newActivity] = await db.insert(activityFeed).values([activity as any]).returning();
    return newActivity;
  }

  async getRecentActivities(limit: number = 50): Promise<ActivityFeed[]> {
    return db.select().from(activityFeed).orderBy(desc(activityFeed.createdAt)).limit(limit);
  }

  // Guild battle methods
  async createGuildBattle(battle: InsertGuildBattle): Promise<GuildBattle> {
    const [newBattle] = await db.insert(guildBattles).values([battle as any]).returning();
    return newBattle;
  }

  async getGuildBattle(id: string): Promise<GuildBattle | undefined> {
    const [battle] = await db.select().from(guildBattles).where(eq(guildBattles.id, id));
    return battle || undefined;
  }

  async getGuildBattlesByGuild(guildId: string): Promise<GuildBattle[]> {
    return db.select().from(guildBattles).where(
      or(eq(guildBattles.challengerGuildId, guildId), eq(guildBattles.challengedGuildId, guildId))
    ).orderBy(desc(guildBattles.createdAt));
  }

  async getPendingGuildBattles(): Promise<GuildBattle[]> {
    return db.select().from(guildBattles).where(eq(guildBattles.status, "pending")).orderBy(desc(guildBattles.createdAt));
  }

  async getActiveGuildBattles(): Promise<GuildBattle[]> {
    return db.select().from(guildBattles).where(
      or(eq(guildBattles.status, "accepted"), eq(guildBattles.status, "in_progress"))
    ).orderBy(desc(guildBattles.createdAt));
  }

  async updateGuildBattle(id: string, data: Partial<GuildBattle>): Promise<GuildBattle | undefined> {
    const [battle] = await db.update(guildBattles).set(data).where(eq(guildBattles.id, id)).returning();
    return battle || undefined;
  }

  async updateGuildWins(id: string, wins: number): Promise<Guild | undefined> {
    const [guild] = await db.update(guilds).set({ wins }).where(eq(guilds.id, id)).returning();
    return guild || undefined;
  }

  // Trade methods
  async createTrade(trade: InsertTrade): Promise<Trade> {
    const [newTrade] = await db.insert(trades).values([trade as any]).returning();
    return newTrade;
  }

  async getTrade(id: string): Promise<Trade | undefined> {
    const [trade] = await db.select().from(trades).where(eq(trades.id, id));
    return trade || undefined;
  }

  async getTradesByAccount(accountId: string): Promise<Trade[]> {
    return db.select().from(trades).where(
      or(eq(trades.initiatorId, accountId), eq(trades.recipientId, accountId))
    ).orderBy(desc(trades.createdAt));
  }

  async getPendingTradesForAccount(accountId: string): Promise<Trade[]> {
    return db.select().from(trades).where(
      and(
        or(eq(trades.initiatorId, accountId), eq(trades.recipientId, accountId)),
        eq(trades.status, "pending")
      )
    ).orderBy(desc(trades.createdAt));
  }

  async updateTrade(id: string, data: Partial<Trade>): Promise<Trade | undefined> {
    const [trade] = await db.update(trades).set(data).where(eq(trades.id, id)).returning();
    return trade || undefined;
  }

  async addTradeItem(item: InsertTradeItem): Promise<TradeItem> {
    const [newItem] = await db.insert(tradeItems).values([item as any]).returning();
    return newItem;
  }

  async getTradeItems(tradeId: string): Promise<TradeItem[]> {
    return db.select().from(tradeItems).where(eq(tradeItems.tradeId, tradeId));
  }

  async removeTradeItem(id: string): Promise<void> {
    await db.delete(tradeItems).where(eq(tradeItems.id, id));
  }

  // Guild level methods
  async updateGuildLevel(id: string, level: number): Promise<Guild | undefined> {
    const [guild] = await db.update(guilds).set({ level }).where(eq(guilds.id, id)).returning();
    return guild || undefined;
  }

  async getGuildChat(guildId: string, limit = 50): Promise<GuildChatMessage[]> {
    return db.select().from(guildChat)
      .where(eq(guildChat.guildId, guildId))
      .orderBy(desc(guildChat.createdAt))
      .limit(limit);
  }

  async createGuildChatMessage(message: InsertGuildChat): Promise<GuildChatMessage> {
    const [newMsg] = await db.insert(guildChat).values([message as any]).returning();
    return newMsg;
  }

  async createTradeHistory(entry: InsertTradeHistory): Promise<TradeHistory> {
    const [newEntry] = await db.insert(tradeHistory).values([entry as any]).returning();
    return newEntry;
  }

  async getTradeHistory(accountId: string, limit = 50): Promise<TradeHistory[]> {
    return db.select().from(tradeHistory)
      .where(or(eq(tradeHistory.initiatorId, accountId), eq(tradeHistory.recipientId, accountId)))
      .orderBy(desc(tradeHistory.completedAt))
      .limit(limit);
  }

  async createSoulLink(link: InsertSoulLink): Promise<SoulLink> {
    const [newLink] = await db.insert(soulLinks).values([link as any]).returning();
    return newLink;
  }

  async getSoulLink(id: string): Promise<SoulLink | undefined> {
    const [link] = await db.select().from(soulLinks).where(eq(soulLinks.id, id));
    return link || undefined;
  }

  async getActiveSoulLinks(accountId: string): Promise<SoulLink[]> {
    return db.select().from(soulLinks).where(
      and(
        or(eq(soulLinks.player1Id, accountId), eq(soulLinks.player2Id, accountId)),
        eq(soulLinks.status, "active")
      )
    );
  }

  async updateSoulLink(id: string, data: Partial<SoulLink>): Promise<SoulLink | undefined> {
    const [link] = await db.update(soulLinks).set(data).where(eq(soulLinks.id, id)).returning();
    return link || undefined;
  }

  // ─── Player inbox ───────────────────────────────────────────────────────────
  async createInboxMessage(message: InsertPlayerInbox): Promise<PlayerInboxMessage> {
    const [created] = await db.insert(playerInbox).values(message as any).returning();
    return created;
  }

  async createInboxMessageForPlayers(message: Omit<InsertPlayerInbox, "accountId">): Promise<number> {
    // NPC accounts never sign in, so admin mail only goes to real players.
    const result = await db.execute(sql`
      INSERT INTO player_inbox (account_id, title, body, category, from_name)
      SELECT id,
             ${message.title},
             ${message.body},
             ${message.category ?? "announcement"},
             ${message.fromName ?? "Legends of Valor"}
      FROM accounts
      WHERE role <> 'npc'
    `);
    return result.rowCount ?? 0;
  }

  async getInboxMessages(accountId: string): Promise<PlayerInboxMessage[]> {
    return db
      .select()
      .from(playerInbox)
      .where(eq(playerInbox.accountId, accountId))
      .orderBy(desc(playerInbox.createdAt));
  }

  async getUnreadInboxCount(accountId: string): Promise<number> {
    const [row] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(playerInbox)
      .where(and(eq(playerInbox.accountId, accountId), eq(playerInbox.isRead, false)));
    return row?.n ?? 0;
  }

  async markInboxMessageRead(accountId: string, messageId: string): Promise<PlayerInboxMessage | undefined> {
    const [updated] = await db
      .update(playerInbox)
      .set({ isRead: true })
      .where(and(eq(playerInbox.accountId, accountId), eq(playerInbox.id, messageId)))
      .returning();
    return updated;
  }

  async markAllInboxRead(accountId: string): Promise<void> {
    await db
      .update(playerInbox)
      .set({ isRead: true })
      .where(and(eq(playerInbox.accountId, accountId), eq(playerInbox.isRead, false)));
  }

  async deleteInboxMessage(accountId: string, messageId: string): Promise<void> {
    await db
      .delete(playerInbox)
      .where(and(eq(playerInbox.accountId, accountId), eq(playerInbox.id, messageId)));
  }
}

export const storage = new DatabaseStorage();
