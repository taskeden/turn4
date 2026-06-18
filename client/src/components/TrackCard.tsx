import { storageUrl } from "@/lib/turn4";
import { TRACK_TYPE_LABELS, type TrackType } from "@shared/turn4";
import { CheckCircle2, MapPin } from "lucide-react";
import { Link } from "wouter";
import type { Track } from "@shared/types";

export default function TrackCard({ track }: { track: Track }) {
  const banner = storageUrl(track.bannerKey);
  return (
    <Link
      href={`/track/${track.slug}`}
      className="group block overflow-hidden rounded-xl border border-border bg-card transition-transform duration-200 hover:-translate-y-1"
    >
      <div className="relative h-32 bg-secondary">
        {banner ? (
          <img src={banner} alt={track.name} className="h-full w-full object-cover" />
        ) : (
          <div className="h-full w-full checkered bg-gradient-to-br from-secondary to-card flex items-center justify-center">
            <MapPin className="h-7 w-7 text-muted-foreground" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />
        {track.trackType === "backyard" && (
          <span className="absolute top-2 left-2 rounded-full bg-track-green/90 text-black text-[10px] font-bold px-2 py-0.5 uppercase tracking-wide">
            Backyard
          </span>
        )}
      </div>
      <div className="p-4 -mt-6 relative">
        <div className="flex items-center gap-1.5">
          <span className="font-display text-xl tracking-wide truncate">{track.name}</span>
          {track.claimed && <CheckCircle2 className="h-4 w-4 text-electric-blue shrink-0" />}
        </div>
        <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
          {[track.city, track.state].filter(Boolean).join(", ") || "Location TBD"}
          <span className="mx-1">•</span>
          {TRACK_TYPE_LABELS[track.trackType as TrackType]}
        </div>
      </div>
    </Link>
  );
}
