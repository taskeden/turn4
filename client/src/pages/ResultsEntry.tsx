import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { parseCSV, rowsFromMatrix, type ResultRow as Row } from "@shared/csv";
import { ArrowLeft, CheckCircle2, FileUp, HelpCircle, Plus, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Link, useLocation, useParams } from "wouter";

const emptyRow = (): Row => ({ finishPos: "", carNumber: "", driverName: "", laps: "", points: "" });

export default function ResultsEntry() {
  const { slug } = useParams();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const track = trpc.tracks.getBySlug.useQuery({ slug: slug! }, { enabled: !!slug });
  const fileRef = useRef<HTMLInputElement>(null);

  const [meta, setMeta] = useState({
    eventName: "",
    eventDate: new Date().toISOString().slice(0, 10),
    sessionName: "A-Main Feature",
    classLabel: "",
    sessionType: "feature" as "practice" | "qualifying" | "heat" | "feature" | "other",
  });
  const [rows, setRows] = useState<Row[]>([emptyRow(), emptyRow(), emptyRow()]);
  const [pasteText, setPasteText] = useState("");
  const [preview, setPreview] = useState<null | { total: number; confident: number; rows: any[] }>(null);
  const [confirmed, setConfirmed] = useState<Record<string, number>>({});
  const allDrivers = trpc.drivers.list.useQuery();

  const trackId = track.data?.track.id;
  const events = track.data?.events ?? [];

  const submit = trpc.results.submit.useMutation({
    onSuccess: async (res) => {
      await Promise.all([
        utils.tracks.getBySlug.invalidate({ slug: slug! }),
        utils.results.byTrack.invalidate({ trackId: trackId! }),
        utils.drivers.list.invalidate(),
      ]);
      const created = res.autoCreated ? ` (${res.autoCreated} new cards created)` : "";
      toast.success(`Results posted! ${res.matched}/${res.total} rows linked${created}.`);
      navigate(`/track/${slug}`);
    },
    onError: (e) => toast.error(e.message),
  });

  const cleanedRows = () =>
    rows
      .filter((r) => r.carNumber || r.driverName || r.finishPos)
      .map((r) => ({
        finishPos: r.finishPos ? Number(r.finishPos) : null,
        carNumber: r.carNumber || null,
        driverName: r.driverName || null,
        laps: r.laps ? Number(r.laps) : null,
        points: r.points ? Number(r.points) : null,
      }));

  const matchPreview = trpc.results.matchPreview.useMutation({
    onSuccess: (res) => { setPreview(res); },
    onError: (e) => toast.error(e.message),
  });

  const applyMatrix = (matrix: string[][]) => {
    const parsed = rowsFromMatrix(matrix).filter((r) => r.carNumber || r.driverName || r.finishPos);
    if (parsed.length === 0) return toast.error("Couldn't find any rows");
    setRows(parsed);
    toast.success(`Loaded ${parsed.length} rows — review and submit.`);
  };

  const runPreview = () => {
    const cleaned = cleanedRows();
    if (cleaned.length === 0) return toast.error("Add at least one result row");
    if (!meta.sessionName.trim()) return toast.error("Name the session (e.g. A-Main Feature)");
    setConfirmed({});
    matchPreview.mutate({ trackId: trackId!, rows: cleaned });
  };

  const handleSubmit = () => {
    const cleaned = cleanedRows();
    if (cleaned.length === 0) return toast.error("Add at least one result row");
    submit.mutate({
      trackId: trackId!,
      eventName: meta.eventName || undefined,
      eventDate: new Date(meta.eventDate).getTime(),
      sessionName: meta.sessionName,
      classLabel: meta.classLabel || undefined,
      sessionType: meta.sessionType,
      rows: cleaned,
      confirmedMatches: Object.keys(confirmed).length ? confirmed : undefined,
      autoCreateMissing: true,
    });
  };

  return (
    <div className="container py-6 max-w-3xl">
      <Link href={`/track/${slug}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="h-4 w-4" /> {track.data?.track.name ?? "Track"}
      </Link>
      <h1 className="font-display text-3xl sm:text-4xl tracking-wide mb-1">Post Race Results</h1>
      <p className="text-muted-foreground mb-5">
        Enter a finishing order by hand, paste it, or upload a CSV. We'll auto-link drivers and update
        their stats and trophy cases.
      </p>

      {/* Session meta */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4 mb-5">
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <Label className="mb-1.5 block">Event Name</Label>
            <Input value={meta.eventName} onChange={(e) => setMeta({ ...meta, eventName: e.target.value })} placeholder="Friday Night Thunder" />
          </div>
          <div>
            <Label className="mb-1.5 block">Date</Label>
            <Input type="date" value={meta.eventDate} onChange={(e) => setMeta({ ...meta, eventDate: e.target.value })} />
          </div>
          <div>
            <Label className="mb-1.5 block">Session / Race</Label>
            <Input value={meta.sessionName} onChange={(e) => setMeta({ ...meta, sessionName: e.target.value })} placeholder="A-Main Feature" />
          </div>
          <div>
            <Label className="mb-1.5 block">Class</Label>
            <Input value={meta.classLabel} onChange={(e) => setMeta({ ...meta, classLabel: e.target.value })} placeholder="Predator" />
          </div>
          <div>
            <Label className="mb-1.5 block">Session Type</Label>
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
        <p className="text-xs text-muted-foreground">
          Heads up: a win in a <strong>feature</strong> auto-awards the Feature Winner badge, and a
          driver's first-ever win earns First Win.
        </p>
      </div>

      {/* Import tools */}
      <div className="flex flex-wrap gap-2 mb-3">
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const text = await f.text();
            applyMatrix(parseCSV(text));
            if (fileRef.current) fileRef.current.value = "";
          }}
        />
        <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
          <FileUp className="mr-1 h-4 w-4" /> Upload CSV
        </Button>
        <Button variant="outline" size="sm" className="border-foreground/30" onClick={() => setRows([...rows, emptyRow()])}>
          <Plus className="mr-1 h-4 w-4" /> Add Row
        </Button>
      </div>

      {/* Paste box */}
      <details className="mb-4 rounded-lg border border-border bg-card/60 p-3">
        <summary className="cursor-pointer text-sm font-medium">Paste results (Pos, Car#, Name, Laps, Points)</summary>
        <Textarea
          className="mt-2 font-mono text-xs"
          rows={4}
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          placeholder={"1, 7, Nolan McKim, 25, 100\n2, 09, Ronald Lapine, 25, 90"}
        />
        <Button size="sm" className="mt-2" onClick={() => applyMatrix(parseCSV(pasteText))}>
          <Upload className="mr-1 h-4 w-4" /> Load Pasted Rows
        </Button>
      </details>

      {/* Editable rows */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden mb-5">
        <div className="grid grid-cols-[44px_64px_1fr_56px_64px_40px] gap-2 px-3 py-2 text-[11px] uppercase tracking-wide text-muted-foreground border-b border-border">
          <span>Pos</span><span>Car#</span><span>Driver</span><span>Laps</span><span>Pts</span><span></span>
        </div>
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-[44px_64px_1fr_56px_64px_40px] gap-2 px-3 py-2 items-center border-b border-border/50">
            <Input className="h-9 px-2" value={r.finishPos} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, finishPos: e.target.value } : x)))} />
            <Input className="h-9 px-2" value={r.carNumber} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, carNumber: e.target.value } : x)))} />
            <Input className="h-9 px-2" value={r.driverName} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, driverName: e.target.value } : x)))} placeholder="Driver name" />
            <Input className="h-9 px-2" value={r.laps} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, laps: e.target.value } : x)))} />
            <Input className="h-9 px-2" value={r.points} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, points: e.target.value } : x)))} />
            <button className="text-muted-foreground hover:text-destructive grid place-items-center" onClick={() => setRows(rows.filter((_, j) => j !== i))}>
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {!preview ? (
        <Button size="lg" className="w-full font-display tracking-wide text-lg" disabled={!trackId || matchPreview.isPending} onClick={runPreview}>
          {matchPreview.isPending ? "Matching…" : "Review Matches"}
        </Button>
      ) : (
        <div className="rounded-2xl border border-primary/40 bg-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-track-green" />
            <h2 className="font-display text-xl tracking-wide">
              {preview.confident} of {preview.total} matched automatically
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Confident matches link automatically. Confirm the uncertain ones below, or leave them to
            auto-create a new unclaimed card the driver can claim later.
          </p>
          {preview.rows.filter((r: any) => r.confidence !== "exact" && r.confidence !== "likely").map((r: any) => (
            <div key={r.index} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-3">
              <HelpCircle className="h-4 w-4 text-yellow-500 shrink-0" />
              <span className="text-sm flex-1 min-w-[120px]">#{r.carNumber ?? "?"} {r.driverName ?? "(no name)"}</span>
              <Select value={confirmed[String(r.index)] ? String(confirmed[String(r.index)]) : ""} onValueChange={(v) => setConfirmed({ ...confirmed, [String(r.index)]: Number(v) })}>
                <SelectTrigger className="w-48 h-8"><SelectValue placeholder="Auto-create new card" /></SelectTrigger>
                <SelectContent>
                  {r.candidates.map((c: any) => (
                    <SelectItem key={c.driverId} value={String(c.driverId)}>#{c.carNumber ?? "?"} {c.name} ({Math.round(c.score * 100)}%)</SelectItem>
                  ))}
                  {(allDrivers.data ?? []).filter((d) => !r.candidates.some((c: any) => c.driverId === d.id)).map((d) => (
                    <SelectItem key={d.id} value={String(d.id)}>#{d.carNumber ?? "?"} {d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
          {preview.rows.every((r: any) => r.confidence === "exact" || r.confidence === "likely") && (
            <p className="text-sm text-track-green">All rows matched confidently — ready to post.</p>
          )}
          <div className="flex gap-2">
            <Button variant="outline" className="border-foreground/30" onClick={() => setPreview(null)}>Back to Edit</Button>
            <Button className="flex-1 font-display tracking-wide" disabled={submit.isPending} onClick={handleSubmit}>
              {submit.isPending ? "Posting…" : "Confirm & Post Results"}
            </Button>
          </div>
        </div>
      )}

      {events.length > 0 && (
        <p className="text-xs text-muted-foreground mt-3">
          Tip: results are filed under a new completed event by date. Existing scheduled events stay on
          the calendar.
        </p>
      )}
    </div>
  );
}
