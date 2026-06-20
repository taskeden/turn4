import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatEventDate } from "@/lib/turn4";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, CalendarDays, Download } from "lucide-react";
import { Link, useParams } from "wouter";

function buildICS(
  events: { name: string; startsAt: Date; classes?: string | null; entryDetails?: string | null }[],
  trackName: string,
): string {
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}/, "");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Turn4//Racing Schedule//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${trackName} — Turn4`,
    "X-WR-TIMEZONE:America/Chicago",
  ];

  for (const ev of events) {
    const start = new Date(ev.startsAt);
    const end = new Date(start.getTime() + 4 * 60 * 60 * 1000); // 4-hour default
    lines.push(
      "BEGIN:VEVENT",
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${ev.name} — ${trackName}`,
      ev.classes ? `DESCRIPTION:Classes: ${ev.classes}${ev.entryDetails ? "\\n" + ev.entryDetails : ""}` : "",
      `URL:https://turn4.live`,
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return lines.filter(Boolean).join("\r\n");
}

export default function TrackSchedule() {
  const { slug } = useParams();
  const track = trpc.tracks.getBySlug.useQuery({ slug: slug! }, { enabled: !!slug });

  const upcoming = (track.data?.events ?? [])
    .filter((e) => new Date(e.startsAt).getTime() >= Date.now() && e.status !== "cancelled")
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  const downloadICS = () => {
    const ics = buildICS(upcoming, track.data?.track.name ?? "Track");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-schedule.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container py-6 max-w-2xl">
      <Link href={`/track/${slug}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="h-4 w-4" /> {track.data?.track.name ?? "Track"}
      </Link>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl tracking-wide flex items-center gap-2">
            <CalendarDays className="h-7 w-7 text-primary" /> Schedule
          </h1>
          <p className="text-muted-foreground mt-1">Upcoming events at {track.data?.track.name}.</p>
        </div>
        {upcoming.length > 0 && (
          <Button variant="outline" className="font-display tracking-wide border-foreground/30 gap-2" onClick={downloadICS}>
            <Download className="h-4 w-4" /> Add to Calendar
          </Button>
        )}
      </div>

      {track.isLoading ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : upcoming.length > 0 ? (
        <div className="space-y-3">
          {upcoming.map((e) => (
            <div key={e.id} className="rounded-xl border border-border bg-card p-4">
              <div className="font-display text-xl tracking-wide">{e.name}</div>
              <div className="text-sm text-primary mt-1">{formatEventDate(e.startsAt)}</div>
              {e.classes && <div className="text-sm text-foreground/80 mt-1">Classes: {e.classes}</div>}
              {e.entryDetails && <div className="text-xs text-muted-foreground mt-1">{e.entryDetails}</div>}
            </div>
          ))}
          <p className="text-xs text-muted-foreground text-center pt-2">
            Click "Add to Calendar" to sync all events to Apple Calendar, Google Calendar, or Outlook.
          </p>
        </div>
      ) : (
        <div className="text-center py-12 text-muted-foreground">
          No upcoming events scheduled yet.
        </div>
      )}
    </div>
  );
}
