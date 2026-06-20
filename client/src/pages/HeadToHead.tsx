import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { storageUrl, initials } from "@/lib/turn4";
import { trpc } from "@/lib/trpc";
import { Swords } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "wouter";

function StatBar({
  label,
  a,
  b,
  accent,
}: {
  label: string;
  a: number;
  b: number;
  accent: string;
}) {
  const total = a + b || 1;
  const pctA = Math.round((a / total) * 100);
  const pctB = 100 - pctA;
  const aWins = a > b;
  const bWins = b > a;
  return (
    <div>
      <div className="flex justify-between text-xs text-muted-foreground mb-1">
        <span className={aWins ? "font-bold text-foreground" : ""}>{a}</span>
        <span className="uppercase tracking-widest">{label}</span>
        <span className={bWins ? "font-bold text-foreground" : ""}>{b}</span>
      </div>
      <div className="flex h-2 rounded-full overflow-hidden">
        <div style={{ width: `${pctA}%`, background: accent }} />
        <div style={{ width: `${pctB}%`, background: "#2D7FF9" }} />
      </div>
    </div>
  );
}

export default function HeadToHead() {
  const allDrivers = trpc.drivers.list.useQuery();
  const [slugA, setSlugA] = useState<string | undefined>(undefined);
  const [slugB, setSlugB] = useState<string | undefined>(undefined);

  const dA = trpc.drivers.getBySlug.useQuery({ slug: slugA! }, { enabled: !!slugA });
  const dB = trpc.drivers.getBySlug.useQuery({ slug: slugB! }, { enabled: !!slugB });

  const resultsA = trpc.results.byDriver.useQuery(
    { driverId: dA.data?.driver.id ?? 0 },
    { enabled: !!dA.data?.driver.id },
  );
  const resultsB = trpc.results.byDriver.useQuery(
    { driverId: dB.data?.driver.id ?? 0 },
    { enabled: !!dB.data?.driver.id },
  );

  // Head-to-head: sessions where both drivers appear
  const h2h = useMemo(() => {
    if (!resultsA.data || !resultsB.data) return null;
    const aBySession = new Map(resultsA.data.map((r) => [r.result.sessionId, r.result.finishPos]));
    const bBySession = new Map(resultsB.data.map((r) => [r.result.sessionId, r.result.finishPos]));
    let aWins = 0;
    let bWins = 0;
    let shared = 0;
    for (const [sid, posA] of Array.from(aBySession)) {
      const posB = bBySession.get(sid);
      if (posB !== undefined && posA !== null && posB !== null) {
        shared++;
        if (posA < posB) aWins++;
        else if (posB < posA) bWins++;
      }
    }
    return { aWins, bWins, shared };
  }, [resultsA.data, resultsB.data]);

  const driverA = dA.data?.driver;
  const driverB = dB.data?.driver;
  const accentA = driverA?.accentColor ?? "#FF5A1F";
  const accentB = "#2D7FF9";

  return (
    <div className="container py-8 max-w-3xl">
      <div className="mb-6">
        <p className="text-primary font-semibold uppercase tracking-widest text-xs">Rivalries</p>
        <h1 className="font-display text-4xl sm:text-5xl tracking-wide flex items-center gap-3">
          <Swords className="h-8 w-8 text-primary" /> Head to Head
        </h1>
        <p className="text-muted-foreground mt-1">Compare any two drivers on the network.</p>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] gap-3 items-center mb-6">
        <Select value={slugA ?? ""} onValueChange={setSlugA}>
          <SelectTrigger><SelectValue placeholder="Driver A" /></SelectTrigger>
          <SelectContent>
            {(allDrivers.data ?? []).map((d) => (
              <SelectItem key={d.slug} value={d.slug}>#{d.carNumber} {d.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="font-display text-2xl text-muted-foreground">VS</span>
        <Select value={slugB ?? ""} onValueChange={setSlugB}>
          <SelectTrigger><SelectValue placeholder="Driver B" /></SelectTrigger>
          <SelectContent>
            {(allDrivers.data ?? []).map((d) => (
              <SelectItem key={d.slug} value={d.slug}>#{d.carNumber} {d.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {driverA && driverB ? (
        <div className="space-y-5">
          {/* Driver headers */}
          <div className="grid grid-cols-2 gap-4">
            {[{ d: driverA, accent: accentA }, { d: driverB, accent: accentB }].map(({ d, accent }) => (
              <Link key={d.slug} href={`/driver/${d.slug}`}>
                <div className="rounded-2xl border border-border bg-card p-4 flex flex-col items-center text-center hover:border-primary/50 transition">
                  <div
                    className="h-16 w-16 rounded-full overflow-hidden border-2 mb-2 grid place-items-center font-display text-xl"
                    style={{ borderColor: accent, background: `${accent}22` }}
                  >
                    {storageUrl(d.avatarKey) ? (
                      <img src={storageUrl(d.avatarKey)!} alt={d.name} className="h-full w-full object-cover" />
                    ) : (
                      <span style={{ color: accent }}>{initials(d.name)}</span>
                    )}
                  </div>
                  <div className="font-display text-xl tracking-wide">{d.name}</div>
                  <div className="text-sm" style={{ color: accent }}>#{d.carNumber}</div>
                </div>
              </Link>
            ))}
          </div>

          {/* H2H shared sessions */}
          {h2h && h2h.shared > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="font-display text-xl tracking-wide mb-4">Head-to-Head ({h2h.shared} shared races)</h2>
              <div className="flex items-center justify-around mb-4">
                <div className="text-center">
                  <div className="font-display text-4xl" style={{ color: accentA }}>{h2h.aWins}</div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wide">Wins</div>
                </div>
                <div className="text-center">
                  <div className="font-display text-2xl text-muted-foreground">{h2h.shared - h2h.aWins - h2h.bWins}</div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wide">Ties</div>
                </div>
                <div className="text-center">
                  <div className="font-display text-4xl" style={{ color: accentB }}>{h2h.bWins}</div>
                  <div className="text-xs text-muted-foreground uppercase tracking-wide">Wins</div>
                </div>
              </div>
            </div>
          )}

          {/* Career stat comparison */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="font-display text-xl tracking-wide mb-2">Career Stats</h2>
            <StatBar label="Wins" a={driverA.wins} b={driverB.wins} accent={accentA} />
            <StatBar label="Podiums" a={driverA.podiums} b={driverB.podiums} accent={accentA} />
            <StatBar label="Starts" a={driverA.starts} b={driverB.starts} accent={accentA} />
            <StatBar label="Points" a={driverA.points} b={driverB.points} accent={accentA} />
          </div>
        </div>
      ) : (
        <div className="text-center py-12 text-muted-foreground">
          Pick two drivers above to see how they stack up.
        </div>
      )}
    </div>
  );
}
