import { TrophyGlyph } from "@/components/TrophyIcon";
import { BADGE_DESCRIPTIONS, BADGE_LABELS, TIER_COLORS, type BadgeKey, type TrophyTier } from "@shared/turn4";
import { Trophy } from "lucide-react";
import type { CustomTrophy, DriverBadge, TrophyAward } from "@shared/types";

type AwardRow = { award: TrophyAward; trophy: CustomTrophy; trackName: string | null; trackSlug: string | null };

function tierColor(tier: string): string {
  return TIER_COLORS[tier as TrophyTier] ?? "#FFC21A";
}

function BadgeHex({ badge }: { badge: DriverBadge }) {
  const color = tierColor(badge.tier);
  return (
    <div className="group relative flex flex-col items-center text-center">
      <div
        className="relative grid place-items-center h-20 w-[72px] sm:h-24 sm:w-[84px] transition-transform duration-200 group-hover:scale-105"
        style={{
          clipPath: "polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)",
          background: `linear-gradient(160deg, ${color}, ${color}99)`,
          boxShadow: `0 0 22px -6px ${color}`,
        }}
      >
        <div
          className="grid place-items-center h-[88%] w-[88%]"
          style={{
            clipPath: "polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)",
            background: "#12161d",
          }}
        >
          <Trophy className="h-7 w-7" style={{ color }} />
        </div>
      </div>
      <div className="mt-1.5 text-[11px] font-bold leading-tight uppercase tracking-wide max-w-[84px]">
        {BADGE_LABELS[badge.badgeKey as BadgeKey]}
      </div>
      <div className="text-[9px] uppercase tracking-widest text-muted-foreground">{badge.tier}</div>
    </div>
  );
}

function CustomTrophyTile({ row }: { row: AwardRow }) {
  const color = row.trophy.color || tierColor(row.trophy.tier);
  return (
    <div className="flex flex-col items-center text-center">
      <div
        className="grid place-items-center h-20 w-20 sm:h-24 sm:w-24 rounded-2xl border transition-transform duration-200 hover:scale-105"
        style={{
          borderColor: `${color}88`,
          background: `radial-gradient(circle at 50% 30%, ${color}33, transparent 70%)`,
          boxShadow: `0 0 22px -8px ${color}`,
        }}
      >
        <TrophyGlyph icon={row.trophy.icon} className="h-9 w-9" style={{ color }} />
      </div>
      <div className="mt-1.5 text-[11px] font-bold leading-tight uppercase tracking-wide max-w-[88px]">
        {row.trophy.name}
      </div>
      <div className="text-[9px] uppercase tracking-widest text-muted-foreground truncate max-w-[88px]">
        {row.trackName ?? "Custom"}
      </div>
    </div>
  );
}

export default function TrophyCase({
  badges,
  awards,
  featuredIds = [],
}: {
  badges: DriverBadge[];
  awards: AwardRow[];
  featuredIds?: number[];
}) {
  // Sort so featured items appear first
  const featuredSet = new Set(featuredIds);
  const sortedBadges = [...badges].sort((a, b) => {
    const af = featuredSet.has(a.id) ? 0 : 1;
    const bf = featuredSet.has(b.id) ? 0 : 1;
    return af - bf;
  });
  const sortedAwards = [...awards].sort((a, b) => {
    const af = featuredSet.has(-(a.award.id)) ? 0 : 1;
    const bf = featuredSet.has(-(b.award.id)) ? 0 : 1;
    return af - bf;
  });
  const isEmpty = badges.length === 0 && awards.length === 0;
  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-center gap-2 mb-5">
        <Trophy className="h-5 w-5 text-victory-gold" />
        <h2 className="font-display text-2xl tracking-wide">Trophy Case</h2>
      </div>

      {isEmpty ? (
        <p className="text-sm text-muted-foreground py-6 text-center">
          No trophies yet — get out there and earn some hardware.
        </p>
      ) : (
        <div className="space-y-6">
          {sortedBadges.length > 0 && (
            <div>
              <p className="text-[11px] uppercase tracking-widest text-muted-foreground mb-3">
                Achievements
              </p>
              <div className="flex flex-wrap gap-4 sm:gap-5">
                {sortedBadges.map((b) => (
                  <div key={b.id} className="relative">
                    {featuredSet.has(b.id) && (
                      <span className="absolute -top-1 -right-1 z-10 text-[10px]">⭐</span>
                    )}
                    <BadgeHex badge={b} />
                  </div>
                ))}
              </div>
            </div>
          )}
          {sortedAwards.length > 0 && (
            <div>
              <p className="text-[11px] uppercase tracking-widest text-muted-foreground mb-3">
                Track Trophies
              </p>
              <div className="flex flex-wrap gap-4 sm:gap-5">
                {sortedAwards.map((a) => (
                  <div key={a.award.id} className="relative">
                    {featuredSet.has(-(a.award.id)) && (
                      <span className="absolute -top-1 -right-1 z-10 text-[10px]">⭐</span>
                    )}
                    <CustomTrophyTile row={a} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export { BADGE_DESCRIPTIONS };
