import FeaturedTrophiesSelector from "@/components/FeaturedTrophiesSelector";
import ImageUpload from "@/components/ImageUpload";
import RacingCard, { CARD_THEMES, CardTheme } from "@/components/RacingCard";
import SectionReorder from "@/components/SectionReorder";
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
import { storageUrl } from "@/lib/turn4";
import { BRAND } from "@shared/turn4";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Link, useLocation } from "wouter";
import type { Driver } from "@shared/types";

const PRESET_COLORS = [BRAND.orange, BRAND.gold, BRAND.red, BRAND.green, BRAND.blue, "#A855F7", "#FFFFFF", "#111827"];

export default function ProfileEditor() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const myDriver = trpc.profile.myDriver.useQuery();
  const tracks = trpc.tracks.list.useQuery();
  const myDriverData = trpc.drivers.getBySlug.useQuery(
    { slug: myDriver.data?.slug ?? "" },
    { enabled: !!myDriver.data?.slug },
  );

  const [form, setForm] = useState({
    name: "",
    carNumber: "",
    hometown: "",
    homeTrackId: null as number | null,
    bio: "",
    nickname: "",
    tagline: "",
    accentColor: BRAND.orange,
    secondaryColor: BRAND.gold,
    cardTheme: "classic" as CardTheme,
  });
  const [avatar, setAvatar] = useState<string | null>(null);
  const [cover, setCover] = useState<string | null>(null);

  useEffect(() => {
    const d = myDriver.data;
    if (d) {
      setForm({
        name: d.name ?? "",
        carNumber: d.carNumber ?? "",
        hometown: d.hometown ?? "",
        homeTrackId: d.homeTrackId ?? null,
        bio: d.bio ?? "",
        nickname: d.nickname ?? "",
        tagline: d.tagline ?? "",
        accentColor: d.accentColor ?? BRAND.orange,
        secondaryColor: d.secondaryColor ?? BRAND.gold,
        cardTheme: (d.cardTheme as CardTheme) ?? "classic",
      });
    } else if (user?.displayName && !form.name) {
      setForm((f) => ({ ...f, name: user.displayName ?? "" }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myDriver.data, user]);

  const save = trpc.drivers.upsertMine.useMutation({
    onSuccess: async (d) => {
      await Promise.all([utils.profile.myDriver.invalidate(), utils.auth.me.invalidate()]);
      toast.success("Card saved!");
      if (d?.slug) navigate(`/driver/${d.slug}`);
    },
    onError: (e) => toast.error(e.message),
  });

  if (!loading && !user) {
    navigate("/");
    return null;
  }

  // Build a preview driver object.
  const preview: Driver = {
    id: myDriver.data?.id ?? 0,
    userId: user?.id ?? 0,
    name: form.name || "Your Name",
    slug: myDriver.data?.slug ?? "preview",
    carNumber: form.carNumber || "0",
    hometown: form.hometown || null,
    homeTrackId: form.homeTrackId,
    bio: form.bio || null,
    avatarKey: avatar ?? myDriver.data?.avatarKey ?? null,
    coverKey: cover ?? myDriver.data?.coverKey ?? null,
    accentColor: form.accentColor,
    secondaryColor: form.secondaryColor,
    cardTheme: form.cardTheme,
    nickname: form.nickname || null,
    tagline: form.tagline || null,
    winStreak: myDriver.data?.winStreak ?? 0,
    featuredTrophyIds: null,
    pinnedPhotoIds: null,
    sectionOrder: null,
    claimed: true,
    autoCreated: false,
    wins: myDriver.data?.wins ?? 0,
    podiums: myDriver.data?.podiums ?? 0,
    starts: myDriver.data?.starts ?? 0,
    points: myDriver.data?.points ?? 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const homeTrackName = tracks.data?.find((t) => t.id === form.homeTrackId)?.name ?? null;

  const submit = () => {
    if (!form.name.trim()) return toast.error("Add your name");
    save.mutate({
      name: form.name.trim(),
      carNumber: form.carNumber || undefined,
      hometown: form.hometown || undefined,
      homeTrackId: form.homeTrackId,
      bio: form.bio || undefined,
      nickname: form.nickname || undefined,
      tagline: form.tagline || undefined,
      accentColor: form.accentColor,
      secondaryColor: form.secondaryColor,
      cardTheme: form.cardTheme,
      avatar: avatar ? { dataUrl: avatar, folder: "avatars" } : undefined,
      cover: cover ? { dataUrl: cover, folder: "covers" } : undefined,
    });
  };

  return (
    <div className="container py-6 max-w-5xl">
      <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="h-4 w-4" /> My Garage
      </Link>
      <h1 className="font-display text-3xl sm:text-4xl tracking-wide mb-1 flex items-center gap-2">
        <Sparkles className="h-7 w-7 text-victory-gold" /> Customize Your Racing Card
      </h1>
      <p className="text-muted-foreground mb-6">Build a card you're proud to show off.</p>

      <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
        {/* Form */}
        <div className="space-y-5 order-2 lg:order-1">
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="font-display text-xl tracking-wide">Basics</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label className="mb-1.5 block">Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <Label className="mb-1.5 block">Car Number</Label>
                <Input value={form.carNumber} maxLength={8} onChange={(e) => setForm({ ...form, carNumber: e.target.value })} />
              </div>
              <div>
                <Label className="mb-1.5 block">Hometown</Label>
                <Input value={form.hometown} onChange={(e) => setForm({ ...form, hometown: e.target.value })} placeholder="City, ST" />
              </div>
              <div>
                <Label className="mb-1.5 block">Home Track</Label>
                <Select
                  value={form.homeTrackId ? String(form.homeTrackId) : "none"}
                  onValueChange={(v) => setForm({ ...form, homeTrackId: v === "none" ? null : Number(v) })}
                >
                  <SelectTrigger><SelectValue placeholder="Pick a track" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No home track</SelectItem>
                    {tracks.data?.map((t) => (
                      <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label className="mb-1.5 block">Nickname</Label>
                <Input value={form.nickname} maxLength={60} onChange={(e) => setForm({ ...form, nickname: e.target.value })} placeholder='e.g. "The Heartbeat"' />
              </div>
              <div>
                <Label className="mb-1.5 block">Tagline</Label>
                <Input value={form.tagline} maxLength={160} onChange={(e) => setForm({ ...form, tagline: e.target.value })} placeholder="Your motto" />
              </div>
            </div>
            <div>
              <Label className="mb-1.5 block">Bio</Label>
              <Textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={3} placeholder="Tell the community about yourself" />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="font-display text-xl tracking-wide">Photos</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <ImageUpload label="Avatar / Helmet" value={avatar ?? storageUrl(myDriver.data?.avatarKey)} onChange={setAvatar} aspect="aspect-square" round />
              <ImageUpload label="Banner" value={cover ?? storageUrl(myDriver.data?.coverKey)} onChange={setCover} aspect="aspect-video" />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="font-display text-xl tracking-wide">Card Skin</h2>
            <div>
              <Label className="mb-2 block">Theme</Label>
              <div className="grid grid-cols-3 gap-2">
                {CARD_THEMES.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setForm({ ...form, cardTheme: t.key })}
                    className={`rounded-lg border py-2 text-sm font-semibold transition ${
                      form.cardTheme === t.key ? "border-primary text-primary" : "border-border text-muted-foreground"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label className="mb-2 block">Accent Color</Label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_COLORS.map((c) => (
                    <button key={c} onClick={() => setForm({ ...form, accentColor: c })} className="h-8 w-8 rounded-full border-2" style={{ background: c, borderColor: form.accentColor === c ? "#fff" : "transparent" }} />
                  ))}
                  <input type="color" value={form.accentColor} onChange={(e) => setForm({ ...form, accentColor: e.target.value })} className="h-8 w-8 rounded-full overflow-hidden bg-transparent border border-border" />
                </div>
              </div>
              <div>
                <Label className="mb-2 block">Secondary Color</Label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_COLORS.map((c) => (
                    <button key={c} onClick={() => setForm({ ...form, secondaryColor: c })} className="h-8 w-8 rounded-full border-2" style={{ background: c, borderColor: form.secondaryColor === c ? "#fff" : "transparent" }} />
                  ))}
                  <input type="color" value={form.secondaryColor} onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })} className="h-8 w-8 rounded-full overflow-hidden bg-transparent border border-border" />
                </div>
              </div>
            </div>
          </div>

          <Button size="lg" className="w-full font-display tracking-wide text-lg" disabled={save.isPending} onClick={submit}>
            {save.isPending ? "Saving…" : "Save Card"}
          </Button>

          {/* Section reorder — only shown once a driver profile exists */}
          {myDriver.data && (
            <SectionReorder
              currentOrder={(() => {
                try { return JSON.parse(myDriver.data.sectionOrder ?? "") || ["stats","trophies","tabs"]; } catch { return ["stats","trophies","tabs"]; }
              })()}
            />
          )}

          {/* Featured trophies — only shown once a driver profile exists with trophies */}
          {myDriver.data && myDriverData.data && (
            <FeaturedTrophiesSelector
              badges={myDriverData.data.badges}
              awards={myDriverData.data.awards}
              currentFeatured={(() => {
                try { return JSON.parse(myDriver.data.featuredTrophyIds ?? "") || []; } catch { return []; }
              })()}
            />
          )}
        </div>

        {/* Live preview */}
        <div className="order-1 lg:order-2 lg:sticky lg:top-20 flex flex-col items-center gap-2">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">Live Preview</span>
          <RacingCard driver={preview} homeTrackName={homeTrackName} trophyCount={0} />
        </div>
      </div>
    </div>
  );
}
