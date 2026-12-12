import { useQuery } from "@tanstack/react-query";
import {
  Bell, Candy, CandyCane, Cookie, Flame, Flower, Flower2, Ghost, Gift, Leaf,
  Moon, Skull, Snowflake, Sparkles, Sprout, Star, Sun, TreePine, type LucideIcon,
} from "lucide-react";
import { DEFAULT_MAP_THEME, MAP_THEMES, type MapThemeId } from "@shared/map-themes";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Check } from "lucide-react";

type Particle = { emoji: string; count: number; minSize: number; maxSize: number };
type Decoration = { emoji: string; x: number; y: number; size: number; rotate?: number };

type ThemeVisual = {
  background: React.CSSProperties;
  tint: string;
  particles: Particle[];
  decorations: Decoration[];
};

const MAP_THEME_VISUALS: Record<MapThemeId, ThemeVisual> = {
  classic: {
    background: {
      backgroundImage: "url('/maps/world_map.png')",
      backgroundSize: "cover",
      backgroundPosition: "center",
    },
    tint: "",
    particles: [],
    decorations: [],
  },
  christmas: {
    background: {
      backgroundImage:
        "radial-gradient(circle at 22% 18%, #eaf6ff 0%, transparent 52%), radial-gradient(circle at 78% 8%, #d8ecff 0%, transparent 46%), linear-gradient(180deg, #0c2036 0%, #1c4468 34%, #3f7299 66%, #cfe6f5 100%)",
    },
    tint: "bg-gradient-to-b from-sky-100/10 via-transparent to-white/25",
    particles: [{ emoji: "❄️", count: 26, minSize: 10, maxSize: 22 }],
    decorations: [
      { emoji: "🎄", x: 7, y: 68, size: 34 },
      { emoji: "🎄", x: 91, y: 80, size: 38, rotate: 8 },
      { emoji: "⛄", x: 20, y: 89, size: 30 },
      { emoji: "🎁", x: 72, y: 63, size: 24, rotate: -12 },
      { emoji: "🎁", x: 44, y: 91, size: 22, rotate: 9 },
      { emoji: "🦌", x: 58, y: 86, size: 30 },
      { emoji: "🔔", x: 41, y: 9, size: 22, rotate: -15 },
      { emoji: "⭐", x: 85, y: 13, size: 24 },
      { emoji: "🎅", x: 11, y: 33, size: 30 },
      { emoji: "🕯️", x: 94, y: 44, size: 20 },
      { emoji: "❄️", x: 30, y: 12, size: 18 },
      { emoji: "❄️", x: 66, y: 24, size: 16 },
    ],
  },
  halloween: {
    background: {
      backgroundImage:
        "radial-gradient(circle at 72% 22%, #4a1d6b 0%, transparent 58%), radial-gradient(circle at 18% 78%, #3a1030 0%, transparent 55%), linear-gradient(180deg, #09040f 0%, #1d0b2e 52%, #2d1030 100%)",
    },
    tint: "bg-gradient-to-b from-purple-950/40 via-transparent to-black/50",
    particles: [
      { emoji: "🍂", count: 14, minSize: 10, maxSize: 18 },
      { emoji: "🦇", count: 5, minSize: 12, maxSize: 20 },
    ],
    decorations: [
      { emoji: "🎃", x: 14, y: 74, size: 30 },
      { emoji: "🎃", x: 82, y: 30, size: 26, rotate: 10 },
      { emoji: "💀", x: 88, y: 62, size: 24 },
      { emoji: "🕯️", x: 10, y: 44, size: 20 },
      { emoji: "🕸️", x: 48, y: 14, size: 28 },
      { emoji: "🦇", x: 30, y: 20, size: 22 },
      { emoji: "🦇", x: 68, y: 9, size: 18, rotate: -12 },
      { emoji: "🌕", x: 60, y: 18, size: 34 },
    ],
  },
  spring: {
    background: {
      backgroundImage:
        "radial-gradient(circle at 28% 16%, #ffe9f3 0%, transparent 55%), radial-gradient(circle at 80% 12%, #fff6d6 0%, transparent 45%), linear-gradient(180deg, #7ec8ea 0%, #b6e3c6 58%, #f7e9c9 100%)",
    },
    tint: "bg-gradient-to-b from-pink-200/10 via-transparent to-emerald-200/20",
    particles: [{ emoji: "🌸", count: 18, minSize: 10, maxSize: 18 }],
    decorations: [
      { emoji: "🌸", x: 18, y: 70, size: 26 },
      { emoji: "🌸", x: 82, y: 28, size: 24 },
      { emoji: "🌸", x: 55, y: 10, size: 22 },
      { emoji: "🌷", x: 30, y: 88, size: 24 },
      { emoji: "🦋", x: 70, y: 55, size: 22, rotate: 12 },
      { emoji: "🌿", x: 91, y: 82, size: 26 },
      { emoji: "🌸", x: 8, y: 34, size: 20 },
    ],
  },
};

export const THEME_ICON_OVERRIDES: Record<MapThemeId, Record<string, LucideIcon>> = {
  classic: {},
  christmas: {
    castle: Gift, city: Bell, tower: TreePine, cave: Snowflake, ruins: Cookie,
    lab: CandyCane, mine: Candy, forest: TreePine, auction: Gift, guildhall: Star,
    questboard: Bell, valorshop: Gift, cosmetics: Sparkles, lake: Snowflake,
    portal: Snowflake, arena: CandyCane, petarena: Star, casino: Cookie,
    forge: Gift, sanctum: Cookie, warfront: Snowflake, shrine: Star,
    shadowrealm: Snowflake, colosseum: CandyCane, banner: Star, shop: Gift,
  },
  halloween: {
    castle: Ghost, city: Moon, tower: Skull, cave: Ghost, ruins: Moon, lab: Flame,
    forest: Moon, mine: Skull, auction: Moon, guildhall: Ghost, questboard: Skull,
    valorshop: Ghost, cosmetics: Sparkles, lake: Moon, portal: Ghost,
    halloflegends: Skull, casino: Skull, shrine: Flame,
  },
  spring: {
    castle: Flower2, city: Sun, tower: Sprout, cave: Leaf, ruins: Flower2,
    lab: Flower, forest: Leaf, mine: Sprout, auction: Sun, guildhall: Flower2,
    questboard: Sun, valorshop: Sparkles, cosmetics: Flower2, lake: Leaf,
    portal: Sun, shrine: Flower2, halloflegends: Sun,
  },
};

// Deterministic pseudo-random so particles don't jump on every re-render.
function seeded(index: number, salt: number): number {
  const x = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function useMapTheme() {
  const { data } = useQuery<{ theme: MapThemeId; themes: typeof MAP_THEMES }>({
    queryKey: ["/api/game-theme"],
    refetchInterval: 60_000,
  });
  return data?.theme ?? DEFAULT_MAP_THEME;
}

export function MapThemeBackdrop({ theme }: { theme: MapThemeId }) {
  const visual = MAP_THEME_VISUALS[theme] ?? MAP_THEME_VISUALS.classic;
  return (
    <>
      <div className="absolute inset-0" style={visual.background} />
      {visual.tint && <div className={`absolute inset-0 ${visual.tint}`} />}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        {visual.particles.map((particle) =>
          Array.from({ length: particle.count }).map((_, i) => {
            const size = particle.minSize + seeded(i, 1) * (particle.maxSize - particle.minSize);
            const duration = 9 + seeded(i, 2) * 11;
            return (
              <span
                key={`${particle.emoji}-${i}`}
                className="map-particle"
                style={{
                  left: `${seeded(i, 3) * 100}%`,
                  fontSize: `${size}px`,
                  animationDuration: `${duration}s`,
                  animationDelay: `${-seeded(i, 4) * duration}s`,
                  ["--map-drift" as any]: `${(seeded(i, 5) - 0.5) * 120}px`,
                }}
              >
                {particle.emoji}
              </span>
            );
          }),
        )}
        {visual.decorations.map((decor, i) => (
          <span
            key={`decor-${i}`}
            className="map-decoration"
            style={{
              left: `${decor.x}%`,
              top: `${decor.y}%`,
              fontSize: `${decor.size}px`,
              animationDelay: `${i * 0.7}s`,
              ["--map-rot" as any]: `${decor.rotate || 0}deg`,
            }}
          >
            {decor.emoji}
          </span>
        ))}
      </div>
    </>
  );
}

export function MapThemeDialog({
  open,
  onOpenChange,
  current,
  onSelect,
  saving,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  current: MapThemeId;
  onSelect: (theme: MapThemeId) => void;
  saving?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-900 border-amber-500/40 text-slate-100 max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-amber-300">Map Themes</DialogTitle>
          <DialogDescription className="text-slate-400">
            Choose the look of the world map. Every player sees the change.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2 py-2">
          {MAP_THEMES.map((theme) => (
            <button
              key={theme.id}
              onClick={() => onSelect(theme.id)}
              disabled={saving}
              className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                current === theme.id
                  ? "border-amber-400 bg-amber-500/10"
                  : "border-slate-700 bg-slate-800/60 hover:border-amber-500/60"
              }`}
              data-testid={`theme-option-${theme.id}`}
            >
              <span className="text-2xl">{theme.emoji}</span>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold text-amber-100">{theme.name}</span>
                <span className="block text-xs text-slate-400">{theme.description}</span>
              </span>
              {current === theme.id && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
            </button>
          ))}
        </div>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Close
        </Button>
      </DialogContent>
    </Dialog>
  );
}
