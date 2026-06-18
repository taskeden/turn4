import ImageUpload from "@/components/ImageUpload";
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
import { useAuth } from "@/_core/hooks/useAuth";
import { TRACK_TYPE_LABELS, TRACK_TYPES, type TrackType } from "@shared/turn4";
import { trpc } from "@/lib/trpc";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Link, useLocation } from "wouter";

export default function TrackForm() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const [form, setForm] = useState({
    name: "",
    city: "",
    state: "",
    trackType: "dirt_oval" as TrackType,
    description: "",
  });
  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) navigate("/");
  }, [user, loading, navigate]);

  const create = trpc.tracks.create.useMutation({
    onSuccess: async (t) => {
      await Promise.all([utils.tracks.list.invalidate(), utils.profile.myTracks.invalidate(), utils.auth.me.invalidate()]);
      toast.success("Track added!");
      if (t?.slug) navigate(`/track/${t.slug}`);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="container py-6 max-w-xl">
      <Link href="/tracks" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="h-4 w-4" /> Tracks
      </Link>
      <h1 className="font-display text-3xl sm:text-4xl tracking-wide mb-1">Add a Track</h1>
      <p className="text-muted-foreground mb-6">Big oval or backyard track — they all belong here.</p>

      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div>
          <Label className="mb-1.5 block">Track Name</Label>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Pro Pix Racing" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="mb-1.5 block">City</Label>
            <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div>
            <Label className="mb-1.5 block">State</Label>
            <Input value={form.state} maxLength={60} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="IN" />
          </div>
        </div>
        <div>
          <Label className="mb-1.5 block">Track Type</Label>
          <Select value={form.trackType} onValueChange={(v) => setForm({ ...form, trackType: v as TrackType })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {TRACK_TYPES.map((t) => (
                <SelectItem key={t} value={t}>{TRACK_TYPE_LABELS[t]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="mb-1.5 block">Description</Label>
          <Textarea value={form.description} rows={3} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Tell racers about your track" />
        </div>
        <ImageUpload label="Banner Image" value={banner} onChange={setBanner} aspect="aspect-video" />
        <Button
          size="lg"
          className="w-full font-display tracking-wide text-lg"
          disabled={!form.name.trim() || create.isPending}
          onClick={() =>
            create.mutate({
              name: form.name.trim(),
              city: form.city || undefined,
              state: form.state || undefined,
              trackType: form.trackType,
              description: form.description || undefined,
              banner: banner ? { dataUrl: banner, folder: "track-banners" } : undefined,
            })
          }
        >
          {create.isPending ? "Adding…" : "Add Track"}
        </Button>
      </div>
    </div>
  );
}
