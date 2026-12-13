// Hall of Legends (Honour Hall page) — Mystic Shard Wheel.
// Players pay gold per spin for a small chance at a Mystic Shard, the rarest
// ascension material (see starRankUpCost in shared/balance.ts).

/** Gold burned per spin. */
export const MYSTIC_WHEEL_COST = 1_000_000;

/** Slices drawn on the wheel; the winning slice is uniform over them. */
export const MYSTIC_WHEEL_SLICES = 100;

/** Slices that pay a shard — 3 of 100 slices = 3% chance per spin. */
export const MYSTIC_WHEEL_SHARD_SLICES: readonly number[] = [0, 33, 66];

/** Shards awarded by a winning slice. */
export const MYSTIC_WHEEL_SHARD_AMOUNT = 1;
