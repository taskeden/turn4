import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Flag, Trophy, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

const ROLES = [
  {
    key: "driver" as const,
    title: "Driver",
    icon: Trophy,
    desc: "Build your racing card, show off your trophies, and connect with your track.",
    color: "#FF5A1F",
  },
  {
    key: "track_owner" as const,
    title: "Track Owner",
    icon: Flag,
    desc: "Manage your track page, post events, drop in race results, and design custom trophies.",
    color: "#FFC21A",
  },
  {
    key: "fan" as const,
    title: "Fan",
    icon: Users,
    desc: "Follow your favorite drivers and tracks, react in the feed, and never miss a race night.",
    color: "#2D7FF9",
  },
];

export default function Onboarding() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const [role, setRole] = useState<"driver" | "track_owner" | "fan" | null>(null);
  const [displayName, setDisplayName] = useState("");
  const utils = trpc.useUtils();

  useEffect(() => {
    if (user?.displayName) setDisplayName(user.displayName);
    else if (user?.name) setDisplayName(user.name);
  }, [user]);

  const complete = trpc.profile.completeOnboarding.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      toast.success("Welcome to Turn4!");
      if (role === "driver") navigate("/dashboard/profile");
      else if (role === "track_owner") navigate("/track/new");
      else navigate("/feed");
    },
    onError: (e) => toast.error(e.message),
  });

  if (!loading && !user) {
    // Not logged in — send home.
    navigate("/");
    return null;
  }

  return (
    <div className="container max-w-3xl py-10">
      <div className="text-center mb-8">
        <p className="text-primary font-semibold uppercase tracking-widest text-xs">Welcome</p>
        <h1 className="font-display text-4xl sm:text-5xl tracking-wide">Join the Community</h1>
        <p className="text-muted-foreground mt-2">Pick how you mainly roll — you can race AND run a track from the same account. Add the other anytime from My Garage.</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        {ROLES.map((r) => {
          const Icon = r.icon;
          const active = role === r.key;
          return (
            <button
              key={r.key}
              onClick={() => setRole(r.key)}
              className={`text-left rounded-2xl border p-5 transition-all duration-200 ${
                active ? "border-transparent -translate-y-1" : "border-border hover:border-foreground/30"
              }`}
              style={active ? { boxShadow: `0 0 0 2px ${r.color}, 0 0 28px -8px ${r.color}` } : undefined}
            >
              <Icon className="h-8 w-8 mb-3" style={{ color: r.color }} />
              <div className="font-display text-2xl tracking-wide">{r.title}</div>
              <p className="text-sm text-muted-foreground mt-1">{r.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <label className="text-sm font-medium mb-1.5 block">Display name</label>
        <Input
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Your name or handle"
          className="mb-4"
        />
        <Button
          size="lg"
          className="w-full font-display tracking-wide text-lg"
          disabled={!role || !displayName.trim() || complete.isPending}
          onClick={() => role && complete.mutate({ role, displayName: displayName.trim() })}
        >
          {complete.isPending ? "Setting up…" : "Let's Go"}
        </Button>
      </div>
    </div>
  );
}
