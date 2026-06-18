import type { CSSProperties } from "react";
import {
  Award,
  Crown,
  Flag,
  Flame,
  Medal,
  Star,
  Trophy,
  Zap,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  trophy: Trophy,
  flag: Flag,
  star: Star,
  medal: Medal,
  crown: Crown,
  bolt: Zap,
  wheel: Award,
  fire: Flame,
};

export function TrophyGlyph({
  icon = "trophy",
  className,
  style,
}: {
  icon?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const Icon = ICON_MAP[icon] ?? Trophy;
  return <Icon className={className} style={style} />;
}
