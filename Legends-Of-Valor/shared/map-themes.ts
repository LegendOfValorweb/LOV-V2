// World map themes — the admin picks one and every player's map changes.
// Visuals live in client/src/components/map-theme.tsx; this file is the
// shared contract between the API and the client.

export const MAP_THEMES = [
  {
    id: "classic",
    name: "Classic Realm",
    description: "The original painted world map.",
    emoji: "🗺️",
  },
  {
    id: "christmas",
    name: "Winter Festival",
    description: "Snowfall, decorated pines and gifts scattered across the realm.",
    emoji: "🎄",
  },
  {
    id: "halloween",
    name: "Haunted Harvest",
    description: "Pumpkins, bats and an eerie purple fog over the land.",
    emoji: "🎃",
  },
  {
    id: "spring",
    name: "Blossom Season",
    description: "Cherry blossoms drift over sunlit green meadows.",
    emoji: "🌸",
  },
] as const;

export type MapThemeId = (typeof MAP_THEMES)[number]["id"];

export const DEFAULT_MAP_THEME: MapThemeId = "classic";

export function isMapThemeId(value: unknown): value is MapThemeId {
  return typeof value === "string" && MAP_THEMES.some((t) => t.id === value);
}
