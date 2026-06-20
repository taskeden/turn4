import { TrophyGlyph } from "@/components/TrophyIcon";
import { Button } from "@/components/ui/button";
import { BADGE_LABELS, TIER_COLORS, type BadgeKey, type TrophyTier } from "@shared/turn4";
import { trpc } from "@/lib/trpc";
import { Star, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { CustomTrophy, DriverBadge, TrophyAward } from "@shared/types";

type AwardRow = { award: TrophyAward; trophy: CustomTrophy; trackName: string | null; trackSlug: string | null };

function tierColor(tier: string) {
  return TIER_COLORS[tier as TrophyTier] ?? "#FFC21A";
}

export default function FeaturedTrophiesSelector({
  badges,
  awards,
  currentFeatured,
}: {
  badges: DriverBadge[];
  awards: AwardRow[];
  currentFeatured: number[];
}) {
  const utils = trpc.useUtils();
  // We encode featured as: positive ints = badge.id, negative ints = -(award.id)
  const [selected, setSelected] = useState<Set<number>>(new Set(currentFeatured));

  useEffect(() => {
    setSelected(new Set(currentFeatured));
  }, [currentFeatured.join(",")]);

  const save = trpc.drivers.customize.useMutation({
    onSuccess: async () => {
      await utils.profile.myDriver.invalidate();
      toast.success("Featured trophies saved!");
    },
    onError: (e) => toast.error(e.message),
  });

  const toggle = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allItems = [
    ...badges.map((b) => ({ id: b.id, label: BADGE_LABELS[b.badgeKey as BadgeKey] ?? b.badgeKey, tier: b.tier, icon: "trophy", color: tierColor(b.tier) })),
    ...awards.map((a) => ({ id: -(a.award.id), label: a.trophy.name, tier: a.trophy.tier, icon: a.trophy.icon, color: a.trophy.color })),
  ];

  if (allItems.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-xl tracking-wide mb-2">Featured Trophies</h2>
        <p className="text-sm text-muted-foreground">Earn some trophies first, then you can feature your favorites here.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
      <h2 className="font-display text-xl tracking-wide flex items-center gap-2">
        <Star className="h-5 w-5 text-victory-gold" /> Featured Trophies
      </h2>
      <p className="text-sm text-muted-foreground">Pick which trophies show first on your profile.</p>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {allItems.map((item) => {
          const active = selected.has(item.id);
          return (
            <button
              key={item.id}
              onClick={() => toggle(item.id)}
              className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-center transition ${
                active ? "border-primary bg-primary/10" : "border-border hover:border-foreground/30"
              }`}
            >
              <TrophyGlyph icon={item.icon} className="h-6 w-6" style={{ color: item.color }} />
              <span className="text-[10px] font-semibold leading-tight uppercase tracking-wide line-clamp-2">
                {item.label}
              </span>
              {active && <Star className="h-3 w-3 text-primary" />}
            </button>
          );
        })}
      </div>
      <Button
        className="w-full font-display tracking-wide"
        disabled={save.isPending}
        onClick={() => save.mutate({ featuredTrophyIds: Array.from(selected) })}
      >
        {save.isPending ? "Saving…" : "Save Featured"}
      </Button>
    </div>
  );
}
