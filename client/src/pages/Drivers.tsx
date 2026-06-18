import DriverCard from "@/components/DriverCard";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { Trophy } from "lucide-react";

export default function Drivers() {
  const { data, isLoading } = trpc.drivers.list.useQuery();

  return (
    <div className="container py-8">
      <div className="mb-6">
        <p className="text-primary font-semibold uppercase tracking-widest text-xs">The Grid</p>
        <h1 className="font-display text-4xl sm:text-5xl tracking-wide">Drivers</h1>
        <p className="text-muted-foreground mt-1">Every racer on Turn4, ranked by wins.</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : data && data.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.map((d) => (
            <DriverCard key={d.id} driver={d} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 text-muted-foreground">
          <Trophy className="h-10 w-10 mx-auto mb-3 opacity-50" />
          No drivers yet. Be the first to build a profile.
        </div>
      )}
    </div>
  );
}
