import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  Award,
  CalendarDays,
  Flag,
  ListChecks,
  Pencil,
  Plus,
  Radio,
  Share2,
  Shield,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "wouter";

export default function Dashboard() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const myDriver = trpc.profile.myDriver.useQuery(undefined, { enabled: !!user });
  const myTracks = trpc.profile.myTracks.useQuery(undefined, { enabled: !!user });

  useEffect(() => {
    if (!loading && !user) navigate("/");
    // Only redirect to onboarding if they haven't picked an initial role yet.
    if (user && !user.onboarded) navigate("/onboarding");
  }, [user, loading, navigate]);

  if (loading || !user) {
    return (
      <div className="container py-8 space-y-4">
        <Skeleton className="h-32 rounded-2xl" />
      </div>
    );
  }

  const hasDriver = Boolean(myDriver.data);
  const tracks = myTracks.data ?? [];
  const hasTracks = tracks.length > 0;

  return (
    <div className="container py-8 max-w-4xl">
      <div className="mb-6">
        <p className="text-primary font-semibold uppercase tracking-widest text-xs">My Garage</p>
        <h1 className="font-display text-4xl tracking-wide">{user.displayName ?? user.name}</h1>
        <p className="text-muted-foreground">
          Race, run a track, or both — it's all here.
        </p>
      </div>

      {/* DRIVER CARD SECTION */}
      <div className="rounded-2xl border border-border bg-card p-5 mb-5">
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="h-5 w-5 text-victory-gold" />
          <h2 className="font-display text-2xl tracking-wide">Driver Card</h2>
        </div>
        {hasDriver ? (
          <div className="flex flex-wrap gap-2">
            <Link href={`/driver/${myDriver.data!.slug}`}>
              <Button variant="secondary" className="font-display tracking-wide">
                <Share2 className="mr-1 h-4 w-4" /> View My Card
              </Button>
            </Link>
            <Link href="/dashboard/profile">
              <Button className="font-display tracking-wide">
                <Pencil className="mr-1 h-4 w-4" /> Customize
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Race yourself? Build a driver card to show off your wins and trophies — or claim a
              profile a track already added.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href="/dashboard/profile">
                <Button className="font-display tracking-wide">
                  <Plus className="mr-1 h-4 w-4" /> Build My Card
                </Button>
              </Link>
              <Link href="/claim">
                <Button variant="outline" className="font-display tracking-wide border-foreground/30">
                  Claim My Profile
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* TRACKS SECTION */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Flag className="h-5 w-5 text-primary" />
            <h2 className="font-display text-2xl tracking-wide">My Tracks</h2>
          </div>
          <Link href="/track/new">
            <Button size="sm" variant="secondary">
              <Plus className="mr-1 h-4 w-4" /> Add
            </Button>
          </Link>
        </div>
        {hasTracks ? (
          <div className="space-y-3">
            {tracks.map((t) => {
              const isPrimaryOwner = t.ownerUserId === user.id;
              return (
                <div key={t.id} className="rounded-xl border border-border p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <div className="font-display text-lg tracking-wide">{t.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {[t.city, t.state].filter(Boolean).join(", ")}
                        {!isPrimaryOwner && (
                          <span className="ml-2 rounded-full bg-secondary px-2 py-0.5">Member</span>
                        )}
                      </div>
                    </div>
                    <Link href={`/track/${t.slug}`}>
                      <Button size="sm" variant="ghost">View</Button>
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <Link href={`/track/${t.slug}/live`}>
                      <div className="rounded-lg border border-border bg-secondary p-2 text-center hover:border-[#E11D2A] transition text-xs font-semibold">
                        <Radio className="h-4 w-4 mx-auto mb-1 text-[#E11D2A]" /> Go Live
                      </div>
                    </Link>
                    <Link href={`/track/${t.slug}/results`}>
                      <div className="rounded-lg border border-border bg-secondary p-2 text-center hover:border-primary transition text-xs font-semibold">
                        <ListChecks className="h-4 w-4 mx-auto mb-1 text-primary" /> Results
                      </div>
                    </Link>
                    <Link href={`/track/${t.slug}/events/new`}>
                      <div className="rounded-lg border border-border bg-secondary p-2 text-center hover:border-primary transition text-xs font-semibold">
                        <CalendarDays className="h-4 w-4 mx-auto mb-1 text-primary" /> Event
                      </div>
                    </Link>
                    <Link href={`/track/${t.slug}/trophies/new`}>
                      <div className="rounded-lg border border-border bg-secondary p-2 text-center hover:border-victory-gold transition text-xs font-semibold">
                        <Award className="h-4 w-4 mx-auto mb-1 text-victory-gold" /> Trophy
                      </div>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Run a track? Add it to post events, results, live race nights, and custom trophies. You
            keep your driver card too.
          </p>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-3 text-sm text-muted-foreground">
        <Link href="/feed" className="hover:text-foreground flex items-center gap-1"><Users className="h-4 w-4" /> Community feed →</Link>
        <Link href="/h2h" className="hover:text-foreground flex items-center gap-1"><Swords className="h-4 w-4" /> Head-to-Head →</Link>
        {user?.role === "admin" && (
          <Link href="/admin" className="hover:text-foreground flex items-center gap-1 text-primary"><Shield className="h-4 w-4" /> Admin Tools →</Link>
        )}
      </div>
    </div>
  );
}
