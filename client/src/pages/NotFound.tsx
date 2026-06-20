import { Button } from "@/components/ui/button";
import { Flag } from "lucide-react";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
      <div className="font-display text-[120px] sm:text-[180px] leading-none text-primary/20 select-none">
        404
      </div>
      <Flag className="h-12 w-12 text-primary -mt-8 mb-4" />
      <h1 className="font-display text-3xl sm:text-4xl tracking-wide mb-2">
        Missed the Apex
      </h1>
      <p className="text-muted-foreground max-w-sm mb-6">
        That page doesn't exist — maybe it got lapped. Head back to the pits.
      </p>
      <Link href="/">
        <Button className="font-display tracking-wide text-lg h-12 px-8">
          Back to Turn4
        </Button>
      </Link>
    </div>
  );
}
