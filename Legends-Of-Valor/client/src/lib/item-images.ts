import type { Item } from "@shared/schema";

// Every item draws from a small set of hand-painted class illustrations so each
// weapon, suit of armour and trinket in the catalogue has real artwork.
const CLASS_ART: { file: string; type: string; match: RegExp }[] = [
  { file: "axe", type: "weapon", match: /axe|cleaver|halberd/i },
  { file: "hammer", type: "weapon", match: /hammer|mace|maul|club|gauntlet/i },
  { file: "spear", type: "weapon", match: /spear|lance|pike|scythe|trident|glaive/i },
  { file: "bow", type: "weapon", match: /bow|harp|crossbow/i },
  { file: "dagger", type: "weapon", match: /dagger|fang|dirk|shiv|claw/i },
  { file: "staff", type: "weapon", match: /staff|wand|tome|codex|orb|grimoire|rod|scepter|harp/i },
  { file: "shield", type: "shield", match: /shield|buckler|aegis|bastion|rampart|guard/i },
  { file: "armor", type: "armor", match: /robe|plate|cloak|vest|mantle|boots|helm|armor|cuirass|mail/i },
  { file: "accessory", type: "accessory", match: /ring|amulet|pendant|jewel|band|necklace|stone|heart|talisman|charm/i },
  { file: "sword", type: "weapon", match: /sword|blade|saber|sabre|katana|edge|lance|reaper/i },
];

export function getItemImage(item: Pick<Item, "name" | "type">): string {
  const found = CLASS_ART.find(art => art.type === item.type && art.match.test(item.name))
    || CLASS_ART.find(art => art.type === item.type);
  return `/items/${found?.file || "sword"}.jpg`;
}
