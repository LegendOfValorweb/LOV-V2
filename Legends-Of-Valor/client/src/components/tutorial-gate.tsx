import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useGame } from "@/lib/game-context";
import TutorialOverlay from "@/components/tutorial-overlay";

/**
 * Shows the guided tutorial for players who have not completed it yet,
 * wherever they land after logging in (Base, World Map, etc.).
 */
export default function TutorialGate() {
  const { account } = useGame();
  const [location] = useLocation();
  const [dismissed, setDismissed] = useState(false);

  const { data: storyline } = useQuery<any>({
    queryKey: ["/api/ai/storyline", account?.id],
    queryFn: async () => {
      if (!account?.id) return null;
      const res = await fetch(`/api/ai/storyline/${account.id}`);
      if (!res.ok) return null;
      return res.json();
    },
    enabled: !!account?.id,
    staleTime: 60000,
  });

  const hiddenRoute = location === "/" || location === "/admin";

  if (!account || hiddenRoute || dismissed) return null;
  if (!storyline || storyline.tutorialCompleted !== false) return null;

  return <TutorialOverlay onComplete={() => setDismissed(true)} />;
}
