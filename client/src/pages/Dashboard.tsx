import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Flag, Pencil, Plus, Share2, Shield, Swords, Trophy, Users } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "wouter";

export default function Dashboard() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const myDriver = trpc.profile.myDriver.useQuery(undefined, { enabled: !!user });
  const myTracks = trpc.profile.myTracks.useQuery(undefined, { enabled: !!user });

  useEffect(() => {
    if (!loading && !user) navigate("/");
    if (user && !user.onboarded) navigate("/onboarding");
    // Route track owners and fans to their dedicated dashboards
    if (user?.onboarded && user.turn4Role === "fan") navigate("/dashboard/fan");
    if (user?.onboarded && user.turn4Role === "track_owner" && !myDriver.data) navigate("/dashboard/track-owner");
  }, [user, loading, navigate, myDriver.data]);

  if (loading || !user) {
    return (
      <div className="container py-8 space-y-4">
        <Skeleton className="h-32 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="container py-8 max-w-4xl">
      <div className="mb-6">
        <p className="text-primary font-semibold uppercase tracking-widest text-xs">My Garage</p>
        <h1 className="font-display text-4xl tracking-wide">{user.displayName ?? user.name}</h1>
        <p className="text-muted-foreground capitalize">
          {user.turn4Role ? user.turn4Role.replace("_", " ") : "Member"}
        </p>
      </div>

      {/* Driver card section */}
      <div className="rounded-2xl border border-border bg-card p-5 mb-5">
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="h-5 w-5 text-victory-gold" />
          <h2 className="font-display text-2xl tracking-wide">Driver Card</h2>
        </div>
        {myDriver.data ? (
          <div className="flex flex-wrap gap-2">
            <Link href={`/driver/${myDriver.data.slug}`}>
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
              You don't have a driver card yet. Build one — or claim your existing profile if a track
              already added you.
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

      {/* Tracks section */}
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
        {myTracks.data && myTracks.data.length > 0 ? (
          <div className="space-y-2">
            {myTracks.data.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <div className="font-semibold">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{[t.city, t.state].filter(Boolean).join(", ")}</div>
                </div>
                <div className="flex gap-2">
                  <Link href={`/track/${t.slug}`}>
                    <Button size="sm" variant="ghost">View</Button>
                  </Link>
                  <Link href={`/track/${t.slug}/results`}>
                    <Button size="sm" variant="secondary">Post Results</Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No tracks yet. Add your track to post events, results, and design custom trophies.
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
