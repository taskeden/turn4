import DriverCard from "@/components/DriverCard";
import TrackCard from "@/components/TrackCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/_core/hooks/useAuth";
import { formatEventDate } from "@/lib/turn4";
import { trpc } from "@/lib/trpc";
import { CalendarDays, Flag, Trophy, Users } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "wouter";

export default function FanDashboard() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!loading && !user) navigate("/");
  }, [user, loading, navigate]);

  // Note: Fan dashboard is a view, not a gate — users can still reach My Garage to add a driver card or track.
  const upcoming = trpc.events.upcoming.useQuery();
  const drivers = trpc.drivers.list.useQuery();
  const tracks = trpc.tracks.list.useQuery();

  if (loading || !user) {
    return <div className="container py-8"><Skeleton className="h-40 rounded-2xl" /></div>;
  }

  const topDrivers = (drivers.data ?? []).slice(0, 3);
  const topTracks = (tracks.data ?? []).slice(0, 3);

  return (
    <div className="container py-8 max-w-4xl">
      <div className="mb-6">
        <p className="text-primary font-semibold uppercase tracking-widest text-xs">Fan Zone</p>
        <h1 className="font-display text-4xl tracking-wide">Welcome Back, {user.displayName ?? user.name}!</h1>
        <p className="text-muted-foreground mt-1">Your racing world at a glance.</p>
      </div>

      {/* Upcoming events */}
      <div className="rounded-2xl border border-border bg-card p-5 mb-5">
        <div className="flex items-center gap-2 mb-3">
          <CalendarDays className="h-5 w-5 text-primary" />
          <h2 className="font-display text-2xl tracking-wide">Upcoming Race Nights</h2>
        </div>
        {upcoming.isLoading ? (
          <Skeleton className="h-24 rounded-xl" />
        ) : upcoming.data && upcoming.data.length > 0 ? (
          <div className="space-y-2">
            {upcoming.data.slice(0, 4).map(({ event, trackName, trackSlug }) => (
              <Link
                key={event.id}
                href={`/track/${trackSlug}`}
                className="flex items-center gap-3 rounded-xl border border-border p-3 hover:bg-secondary/50 transition"
              >
                <div className="h-10 w-10 rounded-lg bg-primary/20 grid place-items-center shrink-0">
                  <Flag className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">{event.name}</div>
                  <div className="text-xs text-muted-foreground">{trackName} · {formatEventDate(event.startsAt)}</div>
                </div>
                {event.classes && (
                  <div className="text-xs text-muted-foreground hidden sm:block truncate max-w-[140px]">{event.classes}</div>
                )}
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No upcoming events yet. Check back soon.</p>
        )}
        <Link href="/tracks" className="mt-3 inline-flex items-center gap-1 text-sm text-primary hover:underline">
          Browse all tracks →
        </Link>
      </div>

      {/* Top drivers */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-victory-gold" />
            <h2 className="font-display text-2xl tracking-wide">Top Drivers</h2>
          </div>
          <Link href="/leaderboard" className="text-sm text-primary hover:underline">Full standings →</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {topDrivers.map((d) => <DriverCard key={d.id} driver={d} />)}
        </div>
      </div>

      {/* Tracks */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <h2 className="font-display text-2xl tracking-wide">Tracks on Turn4</h2>
          </div>
          <Link href="/tracks" className="text-sm text-primary hover:underline">All tracks →</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {topTracks.map((t) => <TrackCard key={t.id} track={t} />)}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/dashboard">
          <Button className="font-display tracking-wide">My Garage</Button>
        </Link>
        <Link href="/feed">
          <Button variant="secondary" className="font-display tracking-wide">Community Feed</Button>
        </Link>
        <Link href="/search">
          <Button variant="outline" className="font-display tracking-wide border-foreground/30">Search</Button>
        </Link>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        Race yourself or help run a track? Head to <Link href="/dashboard" className="text-primary hover:underline">My Garage</Link> to build a driver card or add a track — you can do both from this account.
      </p>
    </div>
  );
}
