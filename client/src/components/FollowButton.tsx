import { Button } from "@/components/ui/button";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Check, Heart } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";

export default function FollowButton({
  targetType,
  targetId,
  initialFollowing,
}: {
  targetType: "driver" | "track";
  targetId: number;
  initialFollowing: boolean;
}) {
  const { isAuthenticated } = useAuth();
  const [location] = useLocation();
  const [following, setFollowing] = useState(initialFollowing);
  const toggle = trpc.follows.toggle.useMutation({
    onError: () => setFollowing((f) => !f),
  });

  if (!isAuthenticated) {
    return (
      <a href={getLoginUrl(location)}>
        <Button variant="secondary" className="font-display tracking-wide">
          <Heart className="mr-1 h-4 w-4" /> Follow
        </Button>
      </a>
    );
  }

  return (
    <Button
      variant={following ? "secondary" : "default"}
      className="font-display tracking-wide"
      style={following ? undefined : { background: "#23D18B", color: "#04140d" }}
      onClick={() => {
        setFollowing((f) => !f);
        toggle.mutate({ targetType, targetId });
      }}
    >
      {following ? (
        <>
          <Check className="mr-1 h-4 w-4" /> Following
        </>
      ) : (
        <>
          <Heart className="mr-1 h-4 w-4" /> Follow
        </>
      )}
    </Button>
  );
}
