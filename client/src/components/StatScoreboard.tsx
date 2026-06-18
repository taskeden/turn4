import { Flag, Gauge, Trophy } from "lucide-react";
import type { ReactNode } from "react";

function Tile({ label, value, icon, accent }: { label: string; value: ReactNode; icon: ReactNode; accent: string }) {
  return (
    <div className="relative rounded-xl border border-border bg-card overflow-hidden">
      <div className="checkered absolute inset-0 opacity-30" />
      <div className="relative p-3 sm:p-4">
        <div className="flex items-center justify-between">
          <span className="text-[10px] sm:text-xs uppercase tracking-widest text-muted-foreground">
            {label}
          </span>
          <span style={{ color: accent }}>{icon}</span>
        </div>
        <div className="font-score text-3xl sm:text-4xl mt-1" style={{ color: accent }}>
          {value}
        </div>
      </div>
    </div>
  );
}

export default function StatScoreboard({
  wins,
  podiums,
  starts,
  points,
  accent = "#FF5A1F",
}: {
  wins: number;
  podiums: number;
  starts: number;
  points: number;
  accent?: string;
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <Tile label="Wins" value={wins} icon={<Flag className="h-4 w-4" />} accent={accent} />
      <Tile label="Podiums" value={podiums} icon={<Trophy className="h-4 w-4" />} accent={accent} />
      <Tile label="Starts" value={starts} icon={<Flag className="h-4 w-4" />} accent={accent} />
      <Tile label="Points" value={points.toLocaleString()} icon={<Gauge className="h-4 w-4" />} accent={accent} />
    </div>
  );
}
