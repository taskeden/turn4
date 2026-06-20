import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const SECTION_LABELS: Record<string, string> = {
  stats: "📊 Stats Scoreboard",
  trophies: "🏆 Trophy Case",
  tabs: "📋 Results / Gallery / About",
};

const DEFAULT_ORDER = ["stats", "trophies", "tabs"];

export default function SectionReorder({
  currentOrder,
  onSaved,
}: {
  currentOrder: string[];
  onSaved?: (order: string[]) => void;
}) {
  const [order, setOrder] = useState<string[]>(
    currentOrder.length === DEFAULT_ORDER.length ? currentOrder : DEFAULT_ORDER,
  );
  const utils = trpc.useUtils();

  const save = trpc.drivers.customize.useMutation({
    onSuccess: async () => {
      await utils.profile.myDriver.invalidate();
      toast.success("Section order saved!");
      onSaved?.(order);
    },
    onError: (e) => toast.error(e.message),
  });

  const move = (idx: number, dir: -1 | 1) => {
    const next = [...order];
    const swap = idx + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    setOrder(next);
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
      <h2 className="font-display text-xl tracking-wide">Profile Section Order</h2>
      <p className="text-sm text-muted-foreground">Drag the arrows to rearrange how your profile reads.</p>
      <div className="space-y-2">
        {order.map((key, i) => (
          <div
            key={key}
            className="flex items-center gap-3 rounded-lg border border-border bg-secondary px-3 py-2.5"
          >
            <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="flex-1 text-sm font-medium">{SECTION_LABELS[key] ?? key}</span>
            <div className="flex gap-1">
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7"
                disabled={i === order.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <Button
        className="w-full font-display tracking-wide"
        disabled={save.isPending}
        onClick={() => save.mutate({ sectionOrder: order })}
      >
        {save.isPending ? "Saving…" : "Save Order"}
      </Button>
    </div>
  );
}
