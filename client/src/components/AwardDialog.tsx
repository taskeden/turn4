import { TrophyGlyph } from "@/components/TrophyIcon";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BADGE_KEYS, BADGE_LABELS, type BadgeKey } from "@shared/turn4";
import { trpc } from "@/lib/trpc";
import { Award } from "lucide-react";
import { ReactNode, useState } from "react";
import { toast } from "sonner";
import type { CustomTrophy, Driver } from "@shared/types";

export default function AwardDialog({
  trackId,
  trackSlug,
  trophies,
  roster,
  children,
}: {
  trackId: number;
  trackSlug: string;
  trophies: CustomTrophy[];
  roster: Driver[];
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const utils = trpc.useUtils();
  const allDrivers = trpc.drivers.list.useQuery();
  const driverOptions = (allDrivers.data ?? roster) as Driver[];

  const [driverId, setDriverId] = useState<string>("");
  const [trophyId, setTrophyId] = useState<string>("");
  const [badgeKey, setBadgeKey] = useState<BadgeKey>("first_win");
  const [note, setNote] = useState("");

  const awardTrophy = trpc.trophies.award.useMutation({
    onSuccess: async () => {
      toast.success("Trophy awarded!");
      await utils.tracks.getBySlug.invalidate({ slug: trackSlug });
      setOpen(false);
    },
    onError: (e) => toast.error(e.message),
  });
  const awardBadge = trpc.badges.award.useMutation({
    onSuccess: async () => {
      toast.success("Badge awarded!");
      setOpen(false);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl tracking-wide flex items-center gap-2">
            <Award className="h-5 w-5 text-victory-gold" /> Award a Racer
          </DialogTitle>
          <DialogDescription>Hand out hardware. It shows up instantly on their trophy case.</DialogDescription>
        </DialogHeader>

        <div>
          <Label className="mb-1.5 block">Driver</Label>
          <Select value={driverId} onValueChange={setDriverId}>
            <SelectTrigger><SelectValue placeholder="Pick a driver" /></SelectTrigger>
            <SelectContent>
              {driverOptions.map((d) => (
                <SelectItem key={d.id} value={String(d.id)}>
                  #{d.carNumber} {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Tabs defaultValue="trophy" className="mt-2">
          <TabsList className="bg-secondary">
            <TabsTrigger value="trophy">Custom Trophy</TabsTrigger>
            <TabsTrigger value="badge">Achievement Badge</TabsTrigger>
          </TabsList>

          <TabsContent value="trophy" className="mt-3 space-y-3">
            {trophies.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No custom trophies designed yet. Design one first from the track page.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {trophies.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setTrophyId(String(t.id))}
                      className={`flex items-center gap-2 rounded-lg border p-2 text-left ${
                        trophyId === String(t.id) ? "border-primary" : "border-border"
                      }`}
                    >
                      <TrophyGlyph icon={t.icon} className="h-5 w-5 shrink-0" style={{ color: t.color }} />
                      <span className="text-sm truncate">{t.name}</span>
                    </button>
                  ))}
                </div>
                <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note (e.g. 2025 Champion)" />
                <Button
                  className="w-full font-display tracking-wide"
                  disabled={!driverId || !trophyId || awardTrophy.isPending}
                  onClick={() => awardTrophy.mutate({ trophyId: Number(trophyId), driverId: Number(driverId), note: note || undefined })}
                >
                  Award Trophy
                </Button>
              </>
            )}
          </TabsContent>

          <TabsContent value="badge" className="mt-3 space-y-3">
            <Select value={badgeKey} onValueChange={(v) => setBadgeKey(v as BadgeKey)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {BADGE_KEYS.map((k) => (
                  <SelectItem key={k} value={k}>{BADGE_LABELS[k]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional note" />
            <Button
              className="w-full font-display tracking-wide"
              disabled={!driverId || awardBadge.isPending}
              onClick={() => awardBadge.mutate({ driverId: Number(driverId), badgeKey, note: note || undefined })}
            >
              Award Badge
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
