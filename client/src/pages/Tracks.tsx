import TrackCard from "@/components/TrackCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { MapPin, Plus } from "lucide-react";
import { Link } from "wouter";

export default function Tracks() {
  const { isAuthenticated } = useAuth();
  const { data, isLoading } = trpc.tracks.list.useQuery();

  return (
    <div className="container py-8">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <p className="text-primary font-semibold uppercase tracking-widest text-xs">The Network</p>
          <h1 className="font-display text-4xl sm:text-5xl tracking-wide">Tracks</h1>
          <p className="text-muted-foreground mt-1">
            Dirt ovals, speedways, and backyard tracks. This is where racing starts.
          </p>
        </div>
        {isAuthenticated ? (
          <Link href="/track/new">
            <Button className="font-display tracking-wide">
              <Plus className="mr-1 h-4 w-4" /> Add a Track
            </Button>
          </Link>
        ) : (
          <a href={getLoginUrl("/track/new")}>
            <Button className="font-display tracking-wide">
              <Plus className="mr-1 h-4 w-4" /> Add a Track
            </Button>
          </a>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      ) : data && data.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.map((t) => (
            <TrackCard key={t.id} track={t} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 text-muted-foreground">
          <MapPin className="h-10 w-10 mx-auto mb-3 opacity-50" />
          No tracks yet.
        </div>
      )}
    </div>
  );
}
