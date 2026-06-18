import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, BadgeCheck, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Link, useLocation } from "wouter";

export default function Claim() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const unclaimed = trpc.drivers.unclaimed.useQuery();
  const myDriver = trpc.profile.myDriver.useQuery(undefined, { enabled: !!user });
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!loading && !user) navigate("/");
  }, [user, loading, navigate]);

  const claim = trpc.drivers.claim.useMutation({
    onSuccess: async (d) => {
      await Promise.all([utils.profile.myDriver.invalidate(), utils.drivers.unclaimed.invalidate(), utils.auth.me.invalidate()]);
      toast.success("Profile claimed! It's yours now.");
      if (d?.slug) navigate(`/driver/${d.slug}`);
    },
    onError: (e) => toast.error(e.message),
  });

  const filtered = useMemo(() => {
    const list = unclaimed.data ?? [];
    if (!q.trim()) return list;
    const term = q.toLowerCase();
    return list.filter((d) => d.name.toLowerCase().includes(term) || (d.carNumber ?? "").includes(term));
  }, [unclaimed.data, q]);

  if (myDriver.data) {
    return (
      <div className="container py-16 text-center max-w-md">
        <BadgeCheck className="h-12 w-12 mx-auto text-track-green mb-3" />
        <h1 className="font-display text-3xl tracking-wide">You're all set</h1>
        <p className="text-muted-foreground mt-2">You already have a driver card.</p>
        <Link href={`/driver/${myDriver.data.slug}`}>
          <Button className="mt-4 font-display tracking-wide">View My Card</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-6 max-w-2xl">
      <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="h-4 w-4" /> My Garage
      </Link>
      <h1 className="font-display text-3xl sm:text-4xl tracking-wide mb-1">Claim Your Profile</h1>
      <p className="text-muted-foreground mb-5">
        If a track already added you to Turn4, claim your card so your results link up. Don't see
        yourself?{" "}
        <Link href="/dashboard/profile" className="text-primary hover:underline">Build a new card</Link>.
      </p>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Search by name or car number" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {unclaimed.isLoading ? (
        <Skeleton className="h-40 rounded-xl" />
      ) : filtered.length > 0 ? (
        <div className="space-y-2">
          {filtered.map((d) => (
            <div key={d.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-display text-2xl shrink-0" style={{ color: d.accentColor ?? "#FF5A1F" }}>
                  #{d.carNumber}
                </span>
                <div className="min-w-0">
                  <div className="font-semibold truncate">{d.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{d.hometown}</div>
                </div>
              </div>
              <Button size="sm" disabled={claim.isPending} onClick={() => claim.mutate({ driverId: d.id })}>
                Claim
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 text-muted-foreground">
          No unclaimed profiles match. <Link href="/dashboard/profile" className="text-primary hover:underline">Build a new card →</Link>
        </div>
      )}
    </div>
  );
}
