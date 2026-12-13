import { useEffect, useRef } from "react";

/**
 * Full-screen ascension cinematic played when a player reaches Mythical Legend ★1.
 * The clip is a rendered MP4 (client/public/cinematics/mythical-legend.mp4).
 */
export function AscensionCutscene({ open, onClose }: { open: boolean; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!open) return;
    const video = videoRef.current;
    if (video) {
      video.currentTime = 0;
      video.play().catch(() => {});
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black flex items-center justify-center"
      onClick={onClose}
      role="dialog"
      aria-label="Mythical Legend ascension cinematic"
    >
      <video
        ref={videoRef}
        src="/cinematics/mythical-legend.mp4"
        className="max-h-full max-w-full"
        autoPlay
        muted
        playsInline
        onEnded={onClose}
      />
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 rounded-lg border border-amber-500/60 bg-black/60 px-4 py-2 text-sm font-semibold text-amber-300 hover:bg-amber-900/40"
      >
        Skip ✕
      </button>
    </div>
  );
}
