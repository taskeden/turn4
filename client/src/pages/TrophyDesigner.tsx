import { TrophyGlyph } from "@/components/TrophyIcon";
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
import { TIER_COLORS, TROPHY_ICONS, TROPHY_TIERS, type TrophyIcon, type TrophyTier } from "@shared/turn4";
import { trpc } from "@/lib/trpc";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Link, useLocation, useParams } from "wouter";

export default function TrophyDesigner() {
  const { slug } = useParams();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const track = trpc.tracks.getBySlug.useQuery({ slug: slug! }, { enabled: !!slug });
  const [form, setForm] = useState({
    name: "",
    description: "",
    tier: "gold" as TrophyTier,
    color: TIER_COLORS.gold,
    icon: "trophy" as TrophyIcon,
  });

  const create = trpc.trophies.create.useMutation({
    onSuccess: async () => {
      await utils.tracks.getBySlug.invalidate({ slug: slug! });
      toast.success("Trophy designed!");
      navigate(`/track/${slug}`);
    },
    onError: (e) => toast.error(e.message),
  });

  const trackId = track.data?.track.id;

  return (
    <div className="container py-6 max-w-2xl">
      <Link href={`/track/${slug}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="h-4 w-4" /> {track.data?.track.name ?? "Track"}
      </Link>
      <h1 className="font-display text-3xl tracking-wide mb-1">Design a Trophy</h1>
      <p className="text-muted-foreground mb-5">Create a custom award your racers will fight for. Like a video game.</p>

      <div className="grid sm:grid-cols-[1fr_200px] gap-5 items-start">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div>
            <Label className="mb-1.5 block">Trophy Name</Label>
            <Input value={form.name} maxLength={120} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="King of the Clay" />
          </div>
          <div>
            <Label className="mb-1.5 block">Description</Label>
            <Textarea value={form.description} rows={2} maxLength={300} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What's it for?" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block">Tier</Label>
              <Select value={form.tier} onValueChange={(v) => setForm({ ...form, tier: v as TrophyTier, color: TIER_COLORS[v as TrophyTier] })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TROPHY_TIERS.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block">Color</Label>
              <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="h-9 w-full rounded-md bg-transparent border border-border" />
            </div>
          </div>
          <div>
            <Label className="mb-2 block">Icon</Label>
            <div className="grid grid-cols-4 gap-2">
              {TROPHY_ICONS.map((ic) => (
                <button
                  key={ic}
                  onClick={() => setForm({ ...form, icon: ic })}
                  className={`grid place-items-center h-12 rounded-lg border ${form.icon === ic ? "border-primary" : "border-border"}`}
                >
                  <TrophyGlyph icon={ic} className="h-5 w-5" style={{ color: form.color }} />
                </button>
              ))}
            </div>
          </div>
          <Button
            size="lg"
            className="w-full font-display tracking-wide text-lg"
            disabled={!form.name.trim() || !trackId || create.isPending}
            onClick={() => create.mutate({ trackId: trackId!, ...form, description: form.description || undefined })}
          >
            {create.isPending ? "Saving…" : "Create Trophy"}
          </Button>
        </div>

        {/* Preview */}
        <div className="sticky top-20 flex flex-col items-center gap-2">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">Preview</span>
          <div className="rounded-xl border border-border bg-card p-5 w-full flex flex-col items-center text-center">
            <div
              className="grid place-items-center h-20 w-20 rounded-2xl mb-2"
              style={{ background: `radial-gradient(circle at 50% 30%, ${form.color}33, transparent 70%)`, boxShadow: `0 0 24px -6px ${form.color}` }}
            >
              <TrophyGlyph icon={form.icon} className="h-9 w-9" style={{ color: form.color }} />
            </div>
            <div className="font-bold text-sm">{form.name || "Trophy Name"}</div>
            <div className="text-xs text-muted-foreground capitalize">{form.tier}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
