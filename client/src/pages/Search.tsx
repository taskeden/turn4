import DriverCard from "@/components/DriverCard";
import TrackCard from "@/components/TrackCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { Search as SearchIcon, X } from "lucide-react";
import { useEffect, useState } from "react";

export default function Search() {
  const [raw, setRaw] = useState("");
  const [q, setQ] = useState("");
  const [state, setState] = useState<string | undefined>(undefined);
  const [classLabel, setClassLabel] = useState<string | undefined>(undefined);

  // Debounce the query input.
  useEffect(() => {
    const id = setTimeout(() => setQ(raw), 250);
    return () => clearTimeout(id);
  }, [raw]);

  const options = trpc.search.options.useQuery();
  const hasInput = q.trim().length >= 1 || !!state || !!classLabel;
  const results = trpc.search.query.useQuery(
    { q: q.trim() || "", state, classLabel },
    { enabled: hasInput },
  );

  return (
    <div className="container py-8 max-w-3xl">
      <div className="mb-5">
        <p className="text-primary font-semibold uppercase tracking-widest text-xs">Search</p>
        <h1 className="font-display text-4xl tracking-wide">Find Tracks & Drivers</h1>
      </div>

      <div className="relative mb-4">
        <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          autoFocus
          className="pl-11 h-12 text-base"
          placeholder="Search by name, car number, town…"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
        />
        {raw && (
          <button onClick={() => setRaw("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-6">
        {options.data?.states && options.data.states.length > 0 && (
          <>
            <span className="text-xs uppercase tracking-widest text-muted-foreground self-center mr-1">State:</span>
            <Button size="sm" variant={!state ? "default" : "outline"} className={!state ? "" : "border-foreground/30"} onClick={() => setState(undefined)}>All</Button>
            {options.data.states.map((s) => (
              <Button key={s} size="sm" variant={state === s ? "default" : "outline"} className={state === s ? "" : "border-foreground/30"} onClick={() => setState(s)}>{s}</Button>
            ))}
          </>
        )}
      </div>
      {options.data?.classes && options.data.classes.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          <span className="text-xs uppercase tracking-widest text-muted-foreground self-center mr-1">Class:</span>
          <Button size="sm" variant={!classLabel ? "default" : "outline"} className={!classLabel ? "" : "border-foreground/30"} onClick={() => setClassLabel(undefined)}>All</Button>
          {options.data.classes.map((c) => (
            <Button key={c} size="sm" variant={classLabel === c ? "default" : "outline"} className={classLabel === c ? "" : "border-foreground/30"} onClick={() => setClassLabel(c)}>{c}</Button>
          ))}
        </div>
      )}

      {!hasInput ? (
        <p className="text-center text-muted-foreground py-12">Start typing or pick a filter to browse the network.</p>
      ) : (
        <div className="space-y-8">
          {results.data?.drivers && results.data.drivers.length > 0 && (
            <div>
              <h2 className="font-display text-2xl tracking-wide mb-3">Drivers</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {results.data.drivers.map((d) => <DriverCard key={d.id} driver={d} />)}
              </div>
            </div>
          )}
          {results.data?.tracks && results.data.tracks.length > 0 && (
            <div>
              <h2 className="font-display text-2xl tracking-wide mb-3">Tracks</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {results.data.tracks.map((t) => <TrackCard key={t.id} track={t} />)}
              </div>
            </div>
          )}
          {results.data && results.data.drivers.length === 0 && results.data.tracks.length === 0 && (
            <p className="text-center text-muted-foreground py-12">No matches for "{q}".</p>
          )}
        </div>
      )}
    </div>
  );
}
