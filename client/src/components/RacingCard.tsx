import { LOGO_URL, initials, storageUrl } from "@/lib/turn4";
import { Flame, MapPin, Trophy } from "lucide-react";
import type { Driver } from "@shared/types";

export type CardTheme = "classic" | "chrome" | "carbon" | "flames" | "retro" | "midnight";

export const CARD_THEMES: { key: CardTheme; label: string }[] = [
  { key: "classic", label: "Classic" },
  { key: "chrome", label: "Chrome" },
  { key: "carbon", label: "Carbon" },
  { key: "flames", label: "Flames" },
  { key: "retro", label: "Retro" },
  { key: "midnight", label: "Midnight" },
];

function themeStyles(theme: CardTheme, accent: string, secondary: string) {
  switch (theme) {
    case "chrome":
      return {
        background: "linear-gradient(135deg, #1a1f29 0%, #3a4252 40%, #11141b 60%, #4a5266 100%)",
        frame: "#cfd6e0",
        texture: "checkered",
      };
    case "carbon":
      return {
        background:
          "repeating-linear-gradient(45deg, #14171d 0px, #14171d 6px, #1c2029 6px, #1c2029 12px)",
        frame: accent,
        texture: "",
      };
    case "flames":
      return {
        background: `radial-gradient(circle at 50% 120%, ${accent} -10%, #2a0f06 45%, #0c0a0a 80%)`,
        frame: "#ff7a33",
        texture: "",
      };
    case "retro":
      return {
        background: `linear-gradient(180deg, #2a1656 0%, ${accent} 130%)`,
        frame: secondary,
        texture: "",
      };
    case "midnight":
      return {
        background: "linear-gradient(160deg, #0a0f1f 0%, #111a33 60%, #060912 100%)",
        frame: "#2d7ff9",
        texture: "",
      };
    default: // classic
      return {
        background: `linear-gradient(160deg, ${accent}33 0%, #11151d 55%)`,
        frame: accent,
        texture: "",
      };
  }
}

/**
 * The signature "racing card" — a trading/player card for a driver.
 * Used on the profile and as the basis for the shareable image.
 */
export default function RacingCard({
  driver,
  homeTrackName,
  trophyCount = 0,
}: {
  driver: Driver;
  homeTrackName?: string | null;
  trophyCount?: number;
}) {
  const accent = driver.accentColor || "#FF5A1F";
  const secondary = driver.secondaryColor || "#FFC21A";
  const theme = (driver.cardTheme as CardTheme) || "classic";
  const t = themeStyles(theme, accent, secondary);
  const avatar = storageUrl(driver.avatarKey);
  const cover = storageUrl(driver.coverKey);

  return (
    <div
      className="relative w-full max-w-[340px] aspect-[5/7] rounded-2xl overflow-hidden select-none"
      style={{ boxShadow: `0 14px 40px -12px ${accent}aa, 0 0 0 3px ${t.frame}` }}
    >
      {/* Background */}
      <div className={`absolute inset-0 ${t.texture}`} style={{ background: t.background }} />
      {theme === "flames" && (
        <Flame className="absolute -bottom-6 -right-4 h-40 w-40 text-orange-500/30" />
      )}

      {/* Cover strip */}
      <div className="absolute inset-x-0 top-0 h-1/2">
        {cover ? (
          <img src={cover} alt="" className="h-full w-full object-cover opacity-50" />
        ) : null}
        <div
          className="absolute inset-0"
          style={{ background: `linear-gradient(180deg, transparent 30%, ${t.background ? "rgba(8,10,15,0.65)" : "transparent"} 100%)` }}
        />
      </div>

      {/* Header row */}
      <div className="relative p-4 flex items-start justify-between">
        <img src={LOGO_URL} alt="Turn4" className="h-7 w-7 drop-shadow" />
        <div
          className="font-display text-3xl leading-none px-2 rounded"
          style={{ color: "#0b0e13", background: secondary }}
        >
          #{driver.carNumber || "0"}
        </div>
      </div>

      {/* Portrait */}
      <div className="relative flex justify-center mt-1">
        <div
          className="h-32 w-32 rounded-full overflow-hidden border-4"
          style={{ borderColor: accent, boxShadow: `0 0 26px -4px ${accent}` }}
        >
          {avatar ? (
            <img src={avatar} alt={driver.name} className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-black/40 grid place-items-center font-display text-4xl text-white/80">
              {initials(driver.name)}
            </div>
          )}
        </div>
      </div>

      {/* Name plate */}
      <div className="relative mt-3 px-4 text-center">
        {driver.nickname && (
          <div className="text-[11px] uppercase tracking-[0.25em]" style={{ color: secondary }}>
            "{driver.nickname}"
          </div>
        )}
        <div className="font-display text-3xl tracking-wide text-white leading-none drop-shadow">
          {driver.name}
        </div>
        {driver.tagline && (
          <div className="text-xs text-white/70 mt-1 italic line-clamp-2">{driver.tagline}</div>
        )}
        {(driver.hometown || homeTrackName) && (
          <div className="mt-1.5 flex items-center justify-center gap-1 text-[11px] text-white/70">
            <MapPin className="h-3 w-3" />
            {driver.hometown}
            {homeTrackName ? ` · ${homeTrackName}` : ""}
          </div>
        )}
      </div>

      {/* Stat bar */}
      <div className="absolute bottom-0 inset-x-0 p-3">
        <div
          className="grid grid-cols-4 rounded-xl overflow-hidden border"
          style={{ borderColor: `${t.frame}66`, background: "rgba(8,10,15,0.7)" }}
        >
          {[
            { k: "WINS", v: driver.wins },
            { k: "PODIUMS", v: driver.podiums },
            { k: "STARTS", v: driver.starts },
            { k: "PTS", v: driver.points },
          ].map((s) => (
            <div key={s.k} className="px-1 py-2 text-center">
              <div className="font-score text-lg leading-none" style={{ color: accent }}>
                {s.v}
              </div>
              <div className="text-[8px] tracking-widest text-white/60 mt-0.5">{s.k}</div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between text-[10px] text-white/70 px-1">
          <span className="flex items-center gap-1">
            <Trophy className="h-3 w-3" style={{ color: secondary }} /> {trophyCount} trophies
          </span>
          {driver.winStreak > 0 && (
            <span className="flex items-center gap-1" style={{ color: accent }}>
              <Flame className="h-3 w-3" /> {driver.winStreak} win streak
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
