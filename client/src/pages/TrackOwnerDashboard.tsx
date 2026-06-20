import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Award, CalendarDays, Flag, ListChecks, Plus, Trophy } from "lucide-react";
import { useEffect } from "react";
import { Link, useLocation } from "wouter";

export default function TrackOwnerDashboard() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const myTracks = trpc.profile.myTracks.useQuery(undefined, { enabled: !!user });

  useEffect(() => {
    if (!loading && !user) navigate("/");
  }, [user, loading, navigate]);

  if (loading || !user) {
    return <div className="container py-8"><Skeleton className="h-40 rounded-2xl" /></div>;
  }

  return (
    <div className="container py-8 max-w-4xl">
      <div className="mb-6">
        <p className="text-primary font-semibold uppercase tracking-widest text-xs">Track Owner</p>
        <h1 className="font-display text-4xl tracking-wide">Track Command Center</h1>
        <p className="text-muted-foreground mt-1">Everything you need to run your track on Turn4.</p>
      </div>

      {myTracks.isLoading ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : myTracks.data && myTracks.data.length > 0 ? (
        <div className="space-y-4">
          {myTracks.data.map((t) => {
            const isPrimaryOwner = t.ownerUserId === user?.id;
            return (
            <div key={t.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-2xl tracking-wide">{t.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    {[t.city, t.state].filter(Boolean).join(", ")}
                    {!isPrimaryOwner && <span className="ml-2 text-xs rounded-full bg-secondary px-2 py-0.5">Member</span>}
                  </p>
                </div>
                <Link href={`/track/${t.slug}`}>
                  <Button variant="outline" size="sm" className="border-foreground/30">View Page</Button>
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Link href={`/track/${t.slug}/results`} className="block">
                  <div className="rounded-xl border border-border bg-secondary p-3 text-center hover:border-primary transition">
                    <ListChecks className="h-6 w-6 mx-auto mb-1 text-primary" />
                    <div className="text-sm font-semibold">Post Results</div>
                    <div className="text-[11px] text-muted-foreground">Manual, paste, or CSV</div>
                  </div>
                </Link>
                <Link href={`/track/${t.slug}/events/new`} className="block">
                  <div className="rounded-xl border border-border bg-secondary p-3 text-center hover:border-primary transition">
                    <CalendarDays className="h-6 w-6 mx-auto mb-1 text-primary" />
                    <div className="text-sm font-semibold">Add Event</div>
                    <div className="text-[11px] text-muted-foreground">Schedule a race night</div>
                  </div>
                </Link>
                <Link href={`/track/${t.slug}/trophies/new`} className="block">
                  <div className="rounded-xl border border-border bg-secondary p-3 text-center hover:border-victory-gold transition">
                    <Trophy className="h-6 w-6 mx-auto mb-1 text-victory-gold" />
                    <div className="text-sm font-semibold">Design Trophy</div>
                    <div className="text-[11px] text-muted-foreground">Custom award for your racers</div>
                  </div>
                </Link>
                <Link href={`/track/${t.slug}`} className="block">
                  <div className="rounded-xl border border-border bg-secondary p-3 text-center hover:border-victory-gold transition">
                    <Award className="h-6 w-6 mx-auto mb-1 text-victory-gold" />
                    <div className="text-sm font-semibold">Award a Racer</div>
                    <div className="text-[11px] text-muted-foreground">Hand out hardware</div>
                  </div>
                </Link>
              </div>
            </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <Flag className="h-10 w-10 mx-auto mb-3 text-primary opacity-70" />
          <h2 className="font-display text-2xl tracking-wide mb-2">No tracks yet</h2>
          <p className="text-muted-foreground mb-4">Add your track to start posting results, events, and custom trophies.</p>
          <Link href="/track/new">
            <Button className="font-display tracking-wide">
              <Plus className="mr-1 h-4 w-4" /> Add My Track
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
