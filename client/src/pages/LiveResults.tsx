import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Plus, Radio, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Link, useLocation, useParams } from "wouter";

type Row = { finishPos: string; carNumber: string; driverName: string; laps: string; points: string };
const emptyRow = (): Row => ({ finishPos: "", carNumber: "", driverName: "", laps: "", points: "" });

export default function LiveResults() {
  const { slug } = useParams();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const track = trpc.tracks.getBySlug.useQuery({ slug: slug! }, { enabled: !!slug });
  const trackId = track.data?.track.id;

  const [phase, setPhase] = useState<"setup" | "live">("setup");
  const [live, setLive] = useState<{ eventId: number; sessionId: number } | null>(null);
  const [meta, setMeta] = useState({
    eventName: "",
    sessionName: "A-Main Feature",
    classLabel: "",
    sessionType: "feature" as "practice" | "qualifying" | "heat" | "feature" | "other",
  });
  const [rows, setRows] = useState<Row[]>([emptyRow(), emptyRow(), emptyRow()]);

  const goLive = trpc.results.goLive.useMutation({
    onSuccess: (res) => {
      setLive(res);
      setPhase("live");
      toast.success("You're LIVE! Post results as the race unfolds.");
    },
    onError: (e) => toast.error(e.message),
  });

  const submit = trpc.results.submit.useMutation({
    onSuccess: async (res) => {
      await Promise.all([
        utils.tracks.getBySlug.invalidate({ slug: slug! }),
        utils.results.byTrack.invalidate({ trackId: trackId! }),
        utils.standings.byTrack.invalidate(),
        utils.drivers.list.invalidate(),
      ]);
      toast.success(`Posted! ${res.matched}/${res.total} linked to drivers. Standings updated.`);
    },
    onError: (e) => toast.error(e.message),
  });

  const endLive = trpc.results.endLive.useMutation({
    onSuccess: async () => {
      await utils.tracks.getBySlug.invalidate({ slug: slug! });
      toast.success("Race night wrapped — results are official.");
      navigate(`/track/${slug}`);
    },
    onError: (e) => toast.error(e.message),
  });

  const postCurrentSession = () => {
    const cleaned = rows
      .filter((r) => r.carNumber || r.driverName || r.finishPos)
      .map((r) => ({
        finishPos: r.finishPos ? Number(r.finishPos) : null,
        carNumber: r.carNumber || null,
        driverName: r.driverName || null,
        laps: r.laps ? Number(r.laps) : null,
        points: r.points ? Number(r.points) : null,
      }));
    if (cleaned.length === 0) return toast.error("Add at least one result");
    submit.mutate({
      trackId: trackId!,
      eventId: live?.eventId,
      sessionName: meta.sessionName,
      classLabel: meta.classLabel || undefined,
      sessionType: meta.sessionType,
      rows: cleaned,
    });
    setRows([emptyRow(), emptyRow(), emptyRow()]);
  };

  return (
    <div className="container py-6 max-w-3xl">
      <Link href={`/track/${slug}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="h-4 w-4" /> {track.data?.track.name ?? "Track"}
      </Link>

      <div className="flex items-center gap-2 mb-1">
        <span className="flex items-center gap-1.5 rounded-full bg-[#E11D2A] px-2.5 py-1 text-white text-xs font-bold uppercase tracking-wider animate-live-pulse">
          <span className="h-1.5 w-1.5 rounded-full bg-white" /> Live
        </span>
        <h1 className="font-display text-3xl sm:text-4xl tracking-wide">Live Race Control</h1>
      </div>
      <p className="text-muted-foreground mb-5">Run your race night live — post each heat and feature as it happens.</p>

      {phase === "setup" ? (
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div>
            <Label className="mb-1.5 block">Race Night Name</Label>
            <Input value={meta.eventName} onChange={(e) => setMeta({ ...meta, eventName: e.target.value })} placeholder="Friday Night Thunder" />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block">First Session</Label>
              <Input value={meta.sessionName} onChange={(e) => setMeta({ ...meta, sessionName: e.target.value })} />
            </div>
            <div>
              <Label className="mb-1.5 block">Class</Label>
              <Input value={meta.classLabel} onChange={(e) => setMeta({ ...meta, classLabel: e.target.value })} placeholder="Predator" />
            </div>
          </div>
          <Button
            size="lg"
            className="w-full font-display tracking-wide text-lg"
            style={{ background: "#E11D2A" }}
            disabled={!trackId || goLive.isPending}
            onClick={() =>
              goLive.mutate({
                trackId: trackId!,
                eventName: meta.eventName || undefined,
                sessionName: meta.sessionName,
                classLabel: meta.classLabel || undefined,
                sessionType: meta.sessionType,
              })
            }
          >
            <Radio className="mr-1 h-5 w-5" /> {goLive.isPending ? "Going Live…" : "Go Live"}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E11D2A]/40 bg-card p-5 space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <Label className="mb-1.5 block">Session / Race</Label>
                <Input value={meta.sessionName} onChange={(e) => setMeta({ ...meta, sessionName: e.target.value })} />
              </div>
              <div>
                <Label className="mb-1.5 block">Class</Label>
                <Input value={meta.classLabel} onChange={(e) => setMeta({ ...meta, classLabel: e.target.value })} />
              </div>
              <div>
                <Label className="mb-1.5 block">Type</Label>
                <Select value={meta.sessionType} onValueChange={(v) => setMeta({ ...meta, sessionType: v as typeof meta.sessionType })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="feature">Feature</SelectItem>
                    <SelectItem value="heat">Heat</SelectItem>
                    <SelectItem value="qualifying">Qualifying</SelectItem>
                    <SelectItem value="practice">Practice</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="rounded-xl border border-border overflow-hidden">
              <div className="grid grid-cols-[44px_64px_1fr_56px_64px_40px] gap-2 px-3 py-2 text-[11px] uppercase tracking-wide text-muted-foreground border-b border-border">
                <span>Pos</span><span>Car#</span><span>Driver</span><span>Laps</span><span>Pts</span><span></span>
              </div>
              {rows.map((r, i) => (
                <div key={i} className="grid grid-cols-[44px_64px_1fr_56px_64px_40px] gap-2 px-3 py-2 items-center border-b border-border/50">
                  <Input className="h-9 px-2" value={r.finishPos} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, finishPos: e.target.value } : x)))} />
                  <Input className="h-9 px-2" value={r.carNumber} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, carNumber: e.target.value } : x)))} />
                  <Input className="h-9 px-2" value={r.driverName} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, driverName: e.target.value } : x)))} placeholder="Driver" />
                  <Input className="h-9 px-2" value={r.laps} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, laps: e.target.value } : x)))} />
                  <Input className="h-9 px-2" value={r.points} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, points: e.target.value } : x)))} />
                  <button className="text-muted-foreground hover:text-destructive grid place-items-center" onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="border-foreground/30" onClick={() => setRows([...rows, emptyRow()])}>
                <Plus className="mr-1 h-4 w-4" /> Row
              </Button>
              <Button className="flex-1 font-display tracking-wide" disabled={submit.isPending} onClick={postCurrentSession}>
                {submit.isPending ? "Posting…" : "Post This Session Live"}
              </Button>
            </div>
          </div>

          <Button
            variant="secondary"
            className="w-full font-display tracking-wide"
            disabled={endLive.isPending}
            onClick={() => live && endLive.mutate({ sessionId: live.sessionId, eventId: live.eventId })}
          >
            End Race Night (Make Official)
          </Button>
        </div>
      )}
    </div>
  );
}
