import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { Crown } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";

export default function Standings({ trackId, live = false }: { trackId: number; live?: boolean }) {
  const [classFilter, setClassFilter] = useState<string | undefined>(undefined);
  const classes = trpc.standings.classes.useQuery({ trackId });
  const standings = trpc.standings.byTrack.useQuery(
    { trackId, classLabel: classFilter },
    { refetchInterval: live ? 20000 : false },
  );

  const rows = standings.data ?? [];

  return (
    <div>
      {/* Class filter chips */}
      {classes.data && classes.data.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          <Button
            size="sm"
            variant={!classFilter ? "default" : "outline"}
            className={!classFilter ? "" : "border-foreground/30"}
            onClick={() => setClassFilter(undefined)}
          >
            All Classes
          </Button>
          {classes.data.map((c) => (
            <Button
              key={c}
              size="sm"
              variant={classFilter === c ? "default" : "outline"}
              className={classFilter === c ? "" : "border-foreground/30"}
              onClick={() => setClassFilter(c)}
            >
              {c}
            </Button>
          ))}
        </div>
      )}

      {rows.length > 0 ? (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="grid grid-cols-[44px_1fr_60px_60px_70px] gap-2 px-4 py-2.5 text-[11px] uppercase tracking-widest text-muted-foreground border-b border-border">
            <span>Pos</span><span>Driver</span><span className="text-right">Wins</span><span className="text-right">Races</span><span className="text-right">Points</span>
          </div>
          {rows.map((r, i) => (
            <div key={`${r.driverId}-${r.driverName}-${i}`} className="grid grid-cols-[44px_1fr_60px_60px_70px] gap-2 items-center px-4 py-2.5 border-b border-border/50">
              <span className="font-display text-lg" style={{ color: i === 0 ? "#FFC21A" : i < 3 ? "#C7CBD1" : undefined }}>
                {i + 1}
              </span>
              <span className="font-semibold truncate">
                #{r.carNumber} {r.driverName ?? "Unknown"}
              </span>
              <span className="text-right font-score">{Number(r.wins)}</span>
              <span className="text-right font-score text-muted-foreground">{Number(r.starts)}</span>
              <span className="text-right font-score text-lg" style={{ color: "#FF5A1F" }}>{Number(r.points)}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
          <Crown className="h-8 w-8 mx-auto mb-2 opacity-50" />
          No points standings yet — they'll build automatically as results are posted.
        </div>
      )}
    </div>
  );
}
