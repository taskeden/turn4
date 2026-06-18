import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Link, useLocation, useParams } from "wouter";

export default function EventForm() {
  const { slug } = useParams();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const track = trpc.tracks.getBySlug.useQuery({ slug: slug! }, { enabled: !!slug });
  const [form, setForm] = useState({ name: "", date: "", time: "18:00", classes: "", entryDetails: "" });

  const create = trpc.events.create.useMutation({
    onSuccess: async () => {
      await utils.tracks.getBySlug.invalidate({ slug: slug! });
      toast.success("Event added!");
      navigate(`/track/${slug}`);
    },
    onError: (e) => toast.error(e.message),
  });

  const trackId = track.data?.track.id;

  return (
    <div className="container py-6 max-w-lg">
      <Link href={`/track/${slug}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="h-4 w-4" /> {track.data?.track.name ?? "Track"}
      </Link>
      <h1 className="font-display text-3xl tracking-wide mb-4">Add an Event</h1>

      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div>
          <Label className="mb-1.5 block">Event Name</Label>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Friday Night Thunder" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="mb-1.5 block">Date</Label>
            <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div>
            <Label className="mb-1.5 block">Time</Label>
            <Input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
          </div>
        </div>
        <div>
          <Label className="mb-1.5 block">Classes</Label>
          <Input value={form.classes} onChange={(e) => setForm({ ...form, classes: e.target.value })} placeholder="Box Stock, Animal, Predator, Open" />
        </div>
        <div>
          <Label className="mb-1.5 block">Entry Details</Label>
          <Textarea value={form.entryDetails} rows={2} onChange={(e) => setForm({ ...form, entryDetails: e.target.value })} placeholder="Gates open 4pm · Pit pass $20" />
        </div>
        <Button
          size="lg"
          className="w-full font-display tracking-wide text-lg"
          disabled={!form.name.trim() || !form.date || !trackId || create.isPending}
          onClick={() => {
            const startsAt = new Date(`${form.date}T${form.time || "18:00"}`).getTime();
            create.mutate({
              trackId: trackId!,
              name: form.name.trim(),
              startsAt,
              classes: form.classes || undefined,
              entryDetails: form.entryDetails || undefined,
            });
          }}
        >
          {create.isPending ? "Adding…" : "Add Event"}
        </Button>
      </div>
    </div>
  );
}
