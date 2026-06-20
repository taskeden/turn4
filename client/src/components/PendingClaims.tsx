import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { trpc } from "@/lib/trpc";
import { Check, ShieldCheck, UserCheck, X } from "lucide-react";
import { toast } from "sonner";

export default function PendingClaims({
  trackId,
  autoTrust,
}: {
  trackId: number;
  autoTrust: boolean;
}) {
  const utils = trpc.useUtils();
  const pending = trpc.results.pendingClaims.useQuery({ trackId });

  const resolve = trpc.results.resolveClaim.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.results.pendingClaims.invalidate({ trackId }),
        utils.results.byTrack.invalidate({ trackId }),
        utils.standings.byTrack.invalidate(),
        utils.drivers.list.invalidate(),
      ]);
      toast.success("Claim resolved.");
    },
    onError: (e) => toast.error(e.message),
  });

  const setAutoTrust = trpc.results.setAutoTrust.useMutation({
    onSuccess: async () => {
      await utils.tracks.getBySlug.invalidate();
      toast.success("Setting saved.");
    },
    onError: (e) => toast.error(e.message),
  });

  const claims = pending.data ?? [];

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <UserCheck className="h-5 w-5 text-electric-blue" />
        <h2 className="font-display text-xl tracking-wide">Driver Claims</h2>
      </div>

      {/* Auto-trust toggle */}
      <div className="flex items-center justify-between rounded-lg border border-border p-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-track-green" />
          <div>
            <div className="text-sm font-semibold">Auto-trust claims</div>
            <div className="text-xs text-muted-foreground">Skip approval — driver claims link instantly.</div>
          </div>
        </div>
        <Switch
          checked={autoTrust}
          onCheckedChange={(v) => setAutoTrust.mutate({ trackId, autoTrust: v })}
        />
      </div>

      {/* Pending list */}
      {claims.length > 0 ? (
        <div className="space-y-2">
          {claims.map(({ claim, driver }) => (
            <div key={claim.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">
                  {driver?.name ?? "A driver"} wants #{claim.claimCarNumber ?? "?"} {claim.claimName}
                </div>
                <div className="text-xs text-muted-foreground">Tap approve to link all matching results to their card.</div>
              </div>
              <Button size="icon" className="h-8 w-8 bg-track-green text-black hover:bg-track-green/90" disabled={resolve.isPending} onClick={() => resolve.mutate({ claimId: claim.id, approve: true })}>
                <Check className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-8 w-8 text-muted-foreground hover:text-destructive" disabled={resolve.isPending} onClick={() => resolve.mutate({ claimId: claim.id, approve: false })}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No pending claims right now.</p>
      )}
    </div>
  );
}
