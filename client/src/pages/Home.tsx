import DriverCard from "@/components/DriverCard";
import LiveTicker from "@/components/LiveTicker";
import TrackCard from "@/components/TrackCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { HERO_BG_URL, formatEventDate } from "@/lib/turn4";
import { trpc } from "@/lib/trpc";
import { ArrowRight, Flag, Trophy, Users } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const { isAuthenticated } = useAuth();
  const stats = trpc.stats.network.useQuery();
  const drivers = trpc.drivers.list.useQuery();
  const tracks = trpc.tracks.list.useQuery();

  const topDrivers = (drivers.data ?? []).slice(0, 6);
  const featuredTracks = (tracks.data ?? []).slice(0, 4);
  const next = stats.data?.nextEvent;
  const nextLabel = next
    ? `${next.trackName} · ${new Date(next.event.startsAt).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}`
    : null;

  return (
    <div>
      {/* HERO */}
      <section className="relative">
        <div className="absolute inset-0 overflow-hidden">
          <img src={HERO_BG_URL} alt="" className="h-full w-full object-cover opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/40 to-background" />
        </div>
        <div className="relative container py-20 sm:py-28 text-center">
          <p className="inline-flex items-center gap-2 text-primary font-semibold uppercase tracking-[0.25em] text-xs sm:text-sm mb-4">
            <Flag className="h-4 w-4" /> Dirt Oval Kart Racing
          </p>
          <h1 className="font-display text-5xl sm:text-7xl lg:text-8xl leading-[0.9]">
            Grassroots Racing
            <br />
            <span className="text-gradient-orange">Lives Here.</span>
          </h1>
          <p className="mt-5 max-w-2xl mx-auto text-base sm:text-lg text-foreground/80">
            The home of grassroots go kart racing. Find your track, follow your driver, show off your
            trophies, and never miss a lap.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/tracks">
              <Button size="lg" className="font-display tracking-wide text-lg h-12 px-7 orange-glow">
                Find Your Track <ArrowRight className="ml-1 h-5 w-5" />
              </Button>
            </Link>
            {isAuthenticated ? (
              <Link href="/dashboard">
                <Button size="lg" variant="outline" className="font-display tracking-wide text-lg h-12 px-7 border-foreground/30">
                  My Garage
                </Button>
              </Link>
            ) : (
              <a href={getLoginUrl("/onboarding")}>
                <Button size="lg" variant="outline" className="font-display tracking-wide text-lg h-12 px-7 border-foreground/30">
                  Join the Community
                </Button>
              </a>
            )}
          </div>
        </div>
      </section>

      <LiveTicker
        tracks={stats.data?.tracks ?? 0}
        drivers={stats.data?.drivers ?? 0}
        nextEventLabel={nextLabel}
      />

      {/* DRIVERS */}
      <section className="container py-12">
        <div className="flex items-end justify-between mb-5">
          <div>
            <p className="text-primary font-semibold uppercase tracking-widest text-xs">The Grid</p>
            <h2 className="font-display text-3xl sm:text-4xl tracking-wide">Drivers of Turn4</h2>
          </div>
          <Link href="/drivers" className="text-sm text-primary hover:underline flex items-center gap-1">
            All drivers <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {topDrivers.map((d) => (
            <DriverCard key={d.id} driver={d} />
          ))}
        </div>
      </section>

      {/* TRACKS */}
      <section className="container py-6">
        <div className="flex items-end justify-between mb-5">
          <div>
            <p className="text-primary font-semibold uppercase tracking-widest text-xs">The Network</p>
            <h2 className="font-display text-3xl sm:text-4xl tracking-wide">Tracks on Turn4</h2>
          </div>
          <Link href="/tracks" className="text-sm text-primary hover:underline flex items-center gap-1">
            All tracks <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredTracks.map((t) => (
            <TrackCard key={t.id} track={t} />
          ))}
        </div>
      </section>

      {/* UPCOMING / VALUE PROPS */}
      <section className="container py-12">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-10 checkered-overlay relative overflow-hidden">
          <div className="grid md:grid-cols-3 gap-6">
            <div>
              <Trophy className="h-8 w-8 text-victory-gold mb-2" />
              <h3 className="font-display text-xl tracking-wide">Build Your Trophy Case</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Earn badges and custom trophies from your home track. Show the world your wins.
              </p>
            </div>
            <div>
              <Users className="h-8 w-8 text-electric-blue mb-2" />
              <h3 className="font-display text-xl tracking-wide">Connect With Your Track</h3>
              <p className="text-sm text-muted-foreground mt-1">
                From big dirt ovals to backyard tracks — follow the places where racing starts.
              </p>
            </div>
            <div>
              <Flag className="h-8 w-8 text-primary mb-2" />
              <h3 className="font-display text-xl tracking-wide">Never Miss a Lap</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Race nights, events, and (soon) live results — all in your pocket.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
