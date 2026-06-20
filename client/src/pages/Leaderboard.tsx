import { Skeleton } from "@/components/ui/skeleton";
import { storageUrl, initials } from "@/lib/turn4";
import { trpc } from "@/lib/trpc";
import { Crown, Flame, Trophy } from "lucide-react";
import { Link } from "wouter";

const MEDAL = ["🥇", "🥈", "🥉"];

export default function Leaderboard() {
  const { data, isLoading } = trpc.drivers.list.useQuery();

  const sorted = (data ?? [])
    .slice()
    .sort((a, b) => b.points - a.points || b.wins - a.wins);

  return (
    <div className="container py-8 max-w-3xl">
      <div className="mb-6">
        <p className="text-primary font-semibold uppercase tracking-widest text-xs">The Standings</p>
        <h1 className="font-display text-4xl sm:text-5xl tracking-wide flex items-center gap-3">
          <Crown className="h-8 w-8 text-victory-gold" /> Leaderboard
        </h1>
        <p className="text-muted-foreground mt-1">Ranked by points, then wins.</p>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : sorted.length > 0 ? (
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-[48px_1fr_80px_80px_80px] gap-2 px-4 py-2.5 text-[11px] uppercase tracking-widest text-muted-foreground border-b border-border">
            <span>Pos</span>
            <span>Driver</span>
            <span className="text-right">Wins</span>
            <span className="text-right">Starts</span>
            <span className="text-right">Points</span>
          </div>
          {sorted.map((d, i) => {
            const accent = d.accentColor || "#FF5A1F";
            const avatar = storageUrl(d.avatarKey);
            return (
              <Link
                key={d.id}
                href={`/driver/${d.slug}`}
                className="grid grid-cols-[48px_1fr_80px_80px_80px] gap-2 items-center px-4 py-3 border-b border-border/50 hover:bg-secondary/50 transition"
              >
                {/* Position */}
                <div className="font-display text-xl leading-none">
                  {i < 3 ? (
                    <span>{MEDAL[i]}</span>
                  ) : (
                    <span className="text-muted-foreground">{i + 1}</span>
                  )}
                </div>

                {/* Driver */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="h-10 w-10 rounded-full overflow-hidden border-2 shrink-0 grid place-items-center font-display text-sm"
                    style={{ borderColor: accent, background: `${accent}22` }}
                  >
                    {avatar ? (
                      <img src={avatar} alt={d.name} className="h-full w-full object-cover" />
                    ) : (
                      <span style={{ color: accent }}>{initials(d.name)}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{d.name}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                      <span style={{ color: accent }}>#{d.carNumber}</span>
                      {d.winStreak > 0 && (
                        <span className="flex items-center gap-0.5 text-primary">
                          <Flame className="h-3 w-3" /> {d.winStreak}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="text-right font-score text-base" style={{ color: accent }}>
                  {d.wins}
                </div>
                <div className="text-right font-score text-base text-muted-foreground">
                  {d.starts}
                </div>
                <div className="text-right font-score text-lg" style={{ color: "#FFC21A" }}>
                  {d.points.toLocaleString()}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 text-muted-foreground">
          <Trophy className="h-10 w-10 mx-auto mb-3 opacity-50" />
          No drivers yet.
        </div>
      )}
    </div>
  );
}
