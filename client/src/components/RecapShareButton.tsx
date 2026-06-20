import { Button } from "@/components/ui/button";
import { Share2 } from "lucide-react";
import { toast } from "sonner";

export default function RecapShareButton({ sessionId, label }: { sessionId: number; label: string }) {
  const url = typeof window !== "undefined" ? `${window.location.origin}/api/recap/${sessionId}.svg` : "";

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: `Race Recap — ${label}`, url });
        return;
      } catch {
        // fall through to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Recap link copied!");
    } catch {
      toast.error("Couldn't copy link");
    }
  };

  return (
    <Button variant="ghost" size="sm" onClick={share} className="text-muted-foreground hover:text-foreground gap-1">
      <Share2 className="h-3.5 w-3.5" />
      Share Recap
    </Button>
  );
}
