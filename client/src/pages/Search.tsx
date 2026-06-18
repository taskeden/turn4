import DriverCard from "@/components/DriverCard";
import TrackCard from "@/components/TrackCard";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { Search as SearchIcon } from "lucide-react";
import { useState } from "react";

export default function Search() {
  const [q, setQ] = useState("");
  const results = trpc.search.query.useQuery({ q }, { enabled: q.trim().length >= 1 });

  return (
    <div className="container py-8 max-w-3xl">
      <div className="mb-5">
        <p className="text-primary font-semibold uppercase tracking-widest text-xs">Search</p>
        <h1 className="font-display text-4xl tracking-wide">Find Tracks & Drivers</h1>
      </div>

      <div className="relative mb-6">
        <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          autoFocus
          className="pl-11 h-12 text-base"
          placeholder="Search tracks, drivers, car numbers…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {q.trim().length === 0 ? (
        <p className="text-center text-muted-foreground py-12">Start typing to search the network.</p>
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
          {results.data &&
            results.data.drivers.length === 0 &&
            results.data.tracks.length === 0 && (
              <p className="text-center text-muted-foreground py-12">No matches for "{q}".</p>
            )}
        </div>
      )}
    </div>
  );
}
