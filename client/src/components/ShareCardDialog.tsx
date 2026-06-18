import RacingCard from "@/components/RacingCard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Copy, Download, Share2 } from "lucide-react";
import { ReactNode, useState } from "react";
import type { Driver } from "@shared/types";

export default function ShareCardDialog({
  driver,
  homeTrackName,
  trophyCount,
  children,
}: {
  driver: Driver;
  homeTrackName?: string | null;
  trophyCount: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const profileUrl =
    typeof window !== "undefined" ? `${window.location.origin}/driver/${driver.slug}` : "";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      toast.success("Profile link copied!");
    } catch {
      toast.error("Couldn't copy link");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl tracking-wide">Share Your Card</DialogTitle>
          <DialogDescription>
            Show off your racing card. Screenshot it or share your profile link — make the other guys
            want one.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-center py-2">
          <RacingCard driver={driver} homeTrackName={homeTrackName} trophyCount={trophyCount} />
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button onClick={copyLink} className="flex-1 font-display tracking-wide">
            <Copy className="mr-1 h-4 w-4" /> Copy Link
          </Button>
          <a href={`/api/card/${driver.slug}.svg`} download={`turn4-${driver.slug}.svg`} className="flex-1">
            <Button variant="outline" className="w-full font-display tracking-wide border-foreground/30">
              <Download className="mr-1 h-4 w-4" /> Download Image
            </Button>
          </a>
          <Button
            variant="secondary"
            className="flex-1 font-display tracking-wide"
            onClick={() => {
              if (navigator.share) {
                navigator.share({ title: `${driver.name} on Turn4`, url: profileUrl }).catch(() => {});
              } else {
                copyLink();
              }
            }}
          >
            <Share2 className="mr-1 h-4 w-4" /> Share
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
