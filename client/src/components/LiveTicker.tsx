import { Bike, CalendarDays, Users } from "lucide-react";

type Props = {
  tracks: number;
  drivers: number;
  nextEventLabel?: string | null;
};

export default function LiveTicker({ tracks, drivers, nextEventLabel }: Props) {
  return (
    <div className="border-y border-primary/30 bg-background/80 backdrop-blur">
      <div className="container flex items-center gap-4 sm:gap-8 overflow-x-auto py-3 text-sm whitespace-nowrap">
        <span className="flex items-center gap-2 shrink-0">
          <span className="flex items-center gap-1.5 rounded-full bg-[#E11D2A] px-2.5 py-1 text-white text-xs font-bold uppercase tracking-wider animate-live-pulse">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            Live
          </span>
        </span>
        <span className="flex items-center gap-2 shrink-0">
          <Bike className="h-4 w-4 text-primary" />
          <span className="font-score text-base">{tracks}</span>
          <span className="text-muted-foreground uppercase text-xs tracking-wide">Tracks</span>
        </span>
        <span className="flex items-center gap-2 shrink-0">
          <Users className="h-4 w-4 text-primary" />
          <span className="font-score text-base">{drivers}</span>
          <span className="text-muted-foreground uppercase text-xs tracking-wide">Drivers</span>
        </span>
        <span className="flex items-center gap-2 shrink-0">
          <CalendarDays className="h-4 w-4 text-victory-gold" />
          <span className="text-muted-foreground uppercase text-xs tracking-wide">Next Race</span>
          <span className="font-semibold text-victory-gold">
            {nextEventLabel ?? "Coming soon"}
          </span>
        </span>
      </div>
    </div>
  );
}
