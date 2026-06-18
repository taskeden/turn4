import { storageUrl } from "@/lib/turn4";
import { Trophy } from "lucide-react";
import { Link } from "wouter";
import type { Driver } from "@shared/types";

export default function DriverCard({ driver }: { driver: Driver }) {
  const accent = driver.accentColor || "#FF5A1F";
  const avatar = storageUrl(driver.avatarKey);
  return (
    <Link
      href={`/driver/${driver.slug}`}
      className="group relative block overflow-hidden rounded-xl border border-border bg-card transition-transform duration-200 hover:-translate-y-1"
      style={{ boxShadow: `0 0 0 1px ${accent}22` }}
    >
      <div
        className="relative h-28 sm:h-32 flex items-center px-4 gap-3"
        style={{
          background: `linear-gradient(115deg, ${accent}33 0%, transparent 60%)`,
        }}
      >
        <span
          className="font-display text-5xl sm:text-6xl leading-none drop-shadow"
          style={{ color: accent }}
        >
          {driver.carNumber || "—"}
        </span>
        <div className="ml-auto h-20 w-20 sm:h-24 sm:w-24 rounded-full overflow-hidden border-2 shrink-0"
          style={{ borderColor: accent }}
        >
          {avatar ? (
            <img src={avatar} alt={driver.name} className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-secondary flex items-center justify-center text-muted-foreground text-xs">
              No photo
            </div>
          )}
        </div>
      </div>
      <div className="p-4 pt-3 border-t border-border">
        <div className="font-display text-xl tracking-wide truncate">{driver.name}</div>
        <div className="text-xs text-muted-foreground truncate">{driver.hometown || "Grassroots Racer"}</div>
        <div className="mt-2 flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1 text-victory-gold">
            <Trophy className="h-3.5 w-3.5" /> {driver.wins} wins
          </span>
          <span className="text-muted-foreground">{driver.points} pts</span>
        </div>
      </div>
    </Link>
  );
}
