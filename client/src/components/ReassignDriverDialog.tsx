import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { Pencil } from "lucide-react";
import { ReactNode, useMemo, useState } from "react";
import { toast } from "sonner";

export default function ReassignDriverDialog({
  resultId,
  currentLabel,
  onDone,
  children,
}: {
  resultId: number;
  currentLabel?: string;
  onDone?: () => void;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const drivers = trpc.drivers.list.useQuery(undefined, { enabled: open });

  const reassign = trpc.results.reassign.useMutation({
    onSuccess: () => {
      toast.success("Result reassigned and stats updated.");
      setOpen(false);
      onDone?.();
    },
    onError: (e) => toast.error(e.message),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = drivers.data ?? [];
    if (!q) return list.slice(0, 50);
    return list
      .filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          (d.carNumber ?? "").toLowerCase().includes(q) ||
          (d.hometown ?? "").toLowerCase().includes(q),
      )
      .slice(0, 50);
  }, [drivers.data, search]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children ?? (
          <Button size="sm" variant="outline" className="h-7 border-foreground/30">
            <Pencil className="h-3.5 w-3.5 mr-1" /> Reassign
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">Reassign Result</DialogTitle>
        </DialogHeader>
        {currentLabel && (
          <p className="text-sm text-muted-foreground">
            Currently: <span className="text-foreground font-semibold">{currentLabel}</span>
          </p>
        )}
        <Input
          autoFocus
          placeholder="Search drivers by name or car #…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="max-h-72 overflow-y-auto rounded-lg border border-border divide-y divide-border/60">
          {drivers.isLoading ? (
            <p className="p-4 text-sm text-muted-foreground">Loading drivers…</p>
          ) : filtered.length > 0 ? (
            filtered.map((d) => (
              <button
                key={d.id}
                disabled={reassign.isPending}
                onClick={() => reassign.mutate({ resultId, driverId: d.id })}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-secondary/60 transition"
              >
                <span className="font-display text-lg w-12 shrink-0" style={{ color: d.accentColor ?? "#FF5A1F" }}>
                  #{d.carNumber ?? "?"}
                </span>
                <span className="min-w-0">
                  <span className="font-semibold block truncate">{d.name}</span>
                  <span className="text-xs text-muted-foreground truncate block">
                    {d.hometown ?? "—"}
                    {d.claimed ? "" : " · unclaimed"}
                  </span>
                </span>
              </button>
            ))
          ) : (
            <p className="p-4 text-sm text-muted-foreground">No drivers match "{search}".</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
