import { Button } from "@/components/ui/button";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { UserCheck } from "lucide-react";
import { toast } from "sonner";

/**
 * "Is this you? Claim" button shown on results rows tied to an unclaimed/auto driver.
 * A logged-in driver taps it to claim that identity's results at the track.
 */
export default function ClaimResultButton({
  trackId,
  sourceDriverId,
  className,
}: {
  trackId: number;
  sourceDriverId: number;
  className?: string;
}) {
  const { isAuthenticated } = useAuth();
  const claim = trpc.results.claim.useMutation({
    onSuccess: (res) => {
      if (res.status === "approved") {
        toast.success("Claimed! These results are now on your profile.");
      } else {
        toast.success("Claim sent — the track owner will approve it shortly.");
      }
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Button
      size="sm"
      variant="outline"
      className={`h-7 border-electric-blue/50 text-electric-blue hover:bg-electric-blue/10 ${className ?? ""}`}
      disabled={claim.isPending}
      onClick={() => {
        if (!isAuthenticated) {
          window.location.href = getLoginUrl(window.location.pathname);
          return;
        }
        claim.mutate({ trackId, sourceDriverId });
      }}
    >
      <UserCheck className="h-3.5 w-3.5 mr-1" />
      {claim.isPending ? "Claiming…" : "Is this you?"}
    </Button>
  );
}
