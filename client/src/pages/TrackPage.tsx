import AwardDialog from "@/components/AwardDialog";
import Countdown from "@/components/Countdown";
import DriverCard from "@/components/DriverCard";
import FollowButton from "@/components/FollowButton";
import Standings from "@/components/Standings";
import TrackMembers from "@/components/TrackMembers";
import ClaimResultButton from "@/components/ClaimResultButton";
import PendingClaims from "@/components/PendingClaims";
import ReassignDriverDialog from "@/components/ReassignDriverDialog";
import { useAuth } from "@/_core/hooks/useAuth";
import { TrophyGlyph } from "@/components/TrophyIcon";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatEventDate, storageUrl } from "@/lib/turn4";
import { TRACK_TYPE_LABELS, type TrackType } from "@shared/turn4";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Award, CalendarDays, CheckCircle2, Crown, Flag, ListChecks, MapPin, Plus, Radio, Trophy } from "lucide-react";
import { toast } from "sonner";
import { Link, useParams } from "wouter";

function RsvpButton({ eventId }: { eventId: number }) {
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const mine = trpc.rsvp.mine.useQuery({ eventId }, { enabled: isAuthenticated });
  const list = trpc.rsvp.list.useQuery({ eventId });
  const toggle = trpc.rsvp.toggle.useMutation({
    onSuccess: async () => {
      await Promise.all([utils.rsvp.mine.invalidate({ eventId }), utils.rsvp.list.invalidate({ eventId })]);
    },
  });
  const count = list.data?.length ?? 0;
  const racing = mine.data ?? false;
  if (!isAuthenticated) {
    return <span className="text-xs text-muted-foreground">{count} racing</span>;
  }
  return (
    <button
      onClick={() => toggle.mutate({ eventId })}
      className={`text-xs font-semibold rounded-full px-3 py-1.5 transition ${
        racing ? "bg-track-green/20 text-track-green" : "bg-secondary text-foreground/70 hover:text-foreground"
      }`}
    >
      {racing ? "✓ I'm Racing" : "I'm Racing This"}{count > 0 ? ` · ${count}` : ""}
    </button>
  );
}

export default function TrackPage() {
  const { slug } = useParams();
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.tracks.getBySlug.useQuery(
    { slug: slug! },
    {
      enabled: !!slug,
      // Auto-refresh while a race night is live so spectators see updates.
      refetchInterval: (q) =>
        (q.state.data?.events?.some((e) => e.status === "live") ? 20000 : false),
    },
  );
  const claimTrack = trpc.tracks.claim.useMutation({
    onSuccess: async () => {
      await utils.tracks.getBySlug.invalidate({ slug: slug! });
      await utils.profile.myTracks.invalidate();
      toast.success("Track claimed! You are now the owner.");
    },
    onError: (e) => toast.error(e.message),
  });
  const isLive = Boolean(data?.events?.some((e) => e.status === "live"));
  const results = trpc.results.byTrack.useQuery(
    { trackId: data?.track.id ?? 0 },
    { enabled: !!data?.track.id, refetchInterval: isLive ? 20000 : false },
  );

  if (isLoading) {
    return (
      <div className="container py-8 space-y-4">
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
    );
  }
  if (!data) {
    return <div className="container py-20 text-center text-muted-foreground">Track not found.</div>;
  }

  const { track, events, roster, trophies, followerCount, following, isOwner } = data;
  const banner = storageUrl(track.bannerKey);
  const upcoming = events
    .filter((e) => new Date(e.startsAt).getTime() >= Date.now() && e.status !== "cancelled")
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  const nextEvent = upcoming[0];

  return (
    <div>
      {/* Banner */}
      <div className="relative h-44 sm:h-64">
        {banner ? (
          <img src={banner} alt={track.name} className="h-full w-full object-cover" />
        ) : (
          <div className="h-full w-full checkered bg-gradient-to-br from-secondary to-card" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
        <div className="container absolute inset-x-0 bottom-0 pb-4">
          <Link href="/tracks" className="inline-flex items-center gap-1 text-sm text-foreground/80 hover:text-foreground mb-2">
            <ArrowLeft className="h-4 w-4" /> Tracks
          </Link>
          <div className="flex items-end justify-between gap-3 flex-wrap">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-4xl sm:text-5xl tracking-wide">{track.name}</h1>
                {track.claimed && <CheckCircle2 className="h-5 w-5 text-electric-blue" />}
                {events.some((e) => e.status === "live") && (
                  <span className="flex items-center gap-1.5 rounded-full bg-[#E11D2A] px-2.5 py-1 text-white text-xs font-bold uppercase tracking-wider animate-live-pulse">
                    <span className="h-1.5 w-1.5 rounded-full bg-white" /> Live
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                <MapPin className="h-4 w-4" />
                {[track.city, track.state].filter(Boolean).join(", ") || "Location TBD"}
                <span>•</span>
                {TRACK_TYPE_LABELS[track.trackType as TrackType]}
                <span>•</span>
                {followerCount} followers
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <FollowButton targetType="track" targetId={track.id} initialFollowing={following} />
              {/* Claim button for tracks with no owner yet */}
              {!track.ownerUserId && !isOwner && isAuthenticated && (
                <Button
                  variant="secondary"
                  className="font-display tracking-wide"
                  disabled={claimTrack.isPending}
                  onClick={() => claimTrack.mutate({ trackId: track.id })}
                >
                  <Flag className="mr-1 h-4 w-4" /> Claim This Track
                </Button>
              )}
              {isOwner && (
                <>
                  <Link href={`/track/${track.slug}/results`}>
                    <Button variant="secondary" className="font-display tracking-wide">
                      <ListChecks className="mr-1 h-4 w-4" /> Post Results
                    </Button>
                  </Link>
                  <Link href={`/track/${track.slug}/schedule`}>
                    <Button variant="outline" className="font-display tracking-wide border-foreground/30">
                      <CalendarDays className="mr-1 h-4 w-4" /> Schedule
                    </Button>
                  </Link>
                  <AwardDialog trackId={track.id} trackSlug={track.slug} trophies={trophies} roster={roster}>
                    <Button className="font-display tracking-wide" style={{ background: "#FFC21A", color: "#0b0e13" }}>
                      <Award className="mr-1 h-4 w-4" /> Award
                    </Button>
                  </AwardDialog>
                  <Link href={`/track/${track.slug}/live`}>
                    <Button className="font-display tracking-wide" style={{ background: "#E11D2A" }}>
                      <Radio className="mr-1 h-4 w-4" /> Go Live
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="container py-6 space-y-6">
        {track.description && <p className="text-foreground/85 max-w-3xl">{track.description}</p>}

        {/* Next event countdown */}
        {nextEvent && (
          <div className="rounded-2xl border border-primary/40 bg-card p-5 sm:p-6 orange-glow">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-primary font-semibold">Next Event</p>
                <h2 className="font-display text-2xl sm:text-3xl tracking-wide">{nextEvent.name}</h2>
                <p className="text-sm text-muted-foreground">{formatEventDate(nextEvent.startsAt)}</p>
              </div>
              <Countdown target={nextEvent.startsAt} />
            </div>
          </div>
        )}

        <Tabs defaultValue="events">
          <TabsList className="bg-card">
            <TabsTrigger value="events"><CalendarDays className="h-4 w-4 mr-1.5" /> Events</TabsTrigger>
            <TabsTrigger value="results"><ListChecks className="h-4 w-4 mr-1.5" /> Results</TabsTrigger>
            <TabsTrigger value="standings"><Crown className="h-4 w-4 mr-1.5" /> Standings</TabsTrigger>
            <TabsTrigger value="drivers">Drivers</TabsTrigger>
            <TabsTrigger value="trophies"><Trophy className="h-4 w-4 mr-1.5" /> Trophies</TabsTrigger>
            {isOwner && <TabsTrigger value="team">Team</TabsTrigger>}
          </TabsList>

          {/* Events */}
          <TabsContent value="events" className="mt-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-display text-xl tracking-wide">Event Calendar</h3>
              {isOwner && (
                <Link href={`/track/${track.slug}/events/new`}>
                  <Button size="sm" variant="secondary"><Plus className="mr-1 h-4 w-4" /> Add Event</Button>
                </Link>
              )}
            </div>
            {events.length > 0 ? (
              <div className="space-y-2">
                {events
                  .slice()
                  .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
                  .map((e) => {
                    const past = new Date(e.startsAt).getTime() < Date.now();
                    return (
                      <div key={e.id} className={`rounded-xl border border-border p-4 ${past ? "opacity-60" : ""}`}>
                        <div className="flex justify-between gap-3">
                          <div>
                            <div className="font-display text-lg tracking-wide">{e.name}</div>
                            <div className="text-xs text-muted-foreground">{formatEventDate(e.startsAt)}</div>
                            {e.classes && <div className="text-sm text-foreground/80 mt-1">Classes: {e.classes}</div>}
                            {e.entryDetails && <div className="text-xs text-muted-foreground mt-1">{e.entryDetails}</div>}
                          </div>
                          {!past && (
                            <div className="flex flex-col items-end gap-2">
                              <span className="text-xs h-fit rounded-full bg-primary/20 text-primary px-2 py-1 font-semibold uppercase">Upcoming</span>
                              <RsvpButton eventId={e.id} />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">No events scheduled yet.</p>
            )}
          </TabsContent>

          {/* Results */}
          <TabsContent value="results" className="mt-4">
            {results.data && results.data.length > 0 ? (
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="grid grid-cols-[40px_1fr_auto] gap-2 px-4 py-2 text-[11px] uppercase tracking-widest text-muted-foreground border-b border-border">
                  <span>Pos</span><span>Driver / Event</span><span>Pts</span>
                </div>
                {results.data.map((r) => {
                  // Unassigned = no driverId OR the linked driver was deleted (no joined slug).
                  const driverMissing = !r.driverSlug;
                  const claimable = Boolean(r.result.driverId && r.driverSlug && r.driverAutoCreated && !r.driverClaimed);
                  const unassigned = !r.result.driverId || driverMissing;
                  return (
                  <div key={r.result.id} className="grid grid-cols-[40px_1fr_auto] gap-2 items-center px-4 py-2.5 border-b border-border/60">
                    <span className="font-display text-lg" style={{ color: (r.result.finishPos ?? 99) <= 3 ? "#FFC21A" : undefined }}>
                      {r.result.finishPos ?? "-"}
                    </span>
                    <span className="min-w-0">
                      <span className="font-semibold block truncate">
                        {unassigned ? (
                          <span className="text-yellow-500">#{r.result.carNumber ?? "?"} {r.result.driverName ?? "Unassigned"} · Unassigned</span>
                        ) : r.driverSlug && !claimable ? (
                          <Link href={`/driver/${r.driverSlug}`} className="hover:text-primary">#{r.result.carNumber} {r.result.driverName}</Link>
                        ) : (
                          <>#{r.result.carNumber} {r.result.driverName}</>
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground truncate block">{r.eventName} · {r.classLabel ?? r.sessionName}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      {isOwner && (
                        <ReassignDriverDialog
                          resultId={r.result.id}
                          currentLabel={r.result.driverName ? `#${r.result.carNumber ?? "?"} ${r.result.driverName}` : "Unassigned"}
                          onDone={() => { results.refetch(); utils.standings.byTrack.invalidate(); utils.drivers.list.invalidate(); }}
                        />
                      )}
                      {claimable && r.result.driverId && (
                        <ClaimResultButton trackId={track.id} sourceDriverId={r.result.driverId} />
                      )}
                      <span className="font-score" style={{ color: "#FF5A1F" }}>{r.result.points ?? 0}</span>
                    </span>
                  </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">No results posted yet.</p>
            )}
          </TabsContent>

          {/* Standings */}
          <TabsContent value="standings" className="mt-4">
            <h3 className="font-display text-xl tracking-wide mb-3">Season Points Standings</h3>
            <Standings trackId={track.id} live={isLive} />
          </TabsContent>

          {/* Drivers */}
          <TabsContent value="drivers" className="mt-4">
            {roster.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {roster.map((d) => <DriverCard key={d.id} driver={d} />)}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">No drivers call this track home yet.</p>
            )}
          </TabsContent>

          {/* Team management (owner only) */}
          {isOwner && (
            <TabsContent value="team" className="mt-4 space-y-4">
              <PendingClaims trackId={track.id} autoTrust={(track as any).autoTrustClaims ?? false} />
              <TrackMembers trackId={track.id} isOwner={isOwner} />
            </TabsContent>
          )}

          {/* Trophies */}
          <TabsContent value="trophies" className="mt-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-display text-xl tracking-wide">Custom Trophies</h3>
              {isOwner && (
                <Link href={`/track/${track.slug}/trophies/new`}>
                  <Button size="sm" variant="secondary"><Plus className="mr-1 h-4 w-4" /> Design Trophy</Button>
                </Link>
              )}
            </div>
            {trophies.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {trophies.map((t) => (
                  <div key={t.id} className="rounded-xl border border-border bg-card p-4 flex flex-col items-center text-center">
                    <div
                      className="grid place-items-center h-16 w-16 rounded-2xl mb-2"
                      style={{ background: `radial-gradient(circle at 50% 30%, ${t.color}33, transparent 70%)`, boxShadow: `0 0 20px -8px ${t.color}` }}
                    >
                      <TrophyGlyph icon={t.icon} className="h-7 w-7" style={{ color: t.color }} />
                    </div>
                    <div className="font-bold text-sm">{t.name}</div>
                    <div className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{t.description}</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">
                No custom trophies yet.{isOwner ? " Design one to award your racers." : ""}
              </p>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
