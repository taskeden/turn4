import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { timeAgo } from "@/lib/turn4";
import { trpc } from "@/lib/trpc";
import { Award, Bell, Flag, Heart, Trophy, Zap } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";

const ICONS: Record<string, typeof Bell> = {
  result_posted: Flag,
  trophy_earned: Trophy,
  badge_earned: Award,
  new_follower: Heart,
  race_night: Zap,
  live_results: Zap,
};

export default function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const unread = trpc.notifications.unreadCount.useQuery(undefined, {
    refetchInterval: 30000,
  });
  const list = trpc.notifications.list.useQuery(undefined, { enabled: open });
  const markRead = trpc.notifications.markRead.useMutation({
    onSuccess: () => {
      utils.notifications.unreadCount.invalidate();
      utils.notifications.list.invalidate();
    },
  });

  const count = unread.data ?? 0;

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o && count > 0) markRead.mutate();
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
          <Bell className="h-5 w-5" />
          {count > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-[#E11D2A] text-white text-[10px] font-bold grid place-items-center px-1">
              {count > 9 ? "9+" : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="px-4 py-3 border-b border-border">
          <h3 className="font-display text-lg tracking-wide">Notifications</h3>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {list.isLoading ? (
            <div className="p-4 text-sm text-muted-foreground">Loading…</div>
          ) : list.data && list.data.length > 0 ? (
            list.data.map((n) => {
              const Icon = ICONS[n.type] ?? Bell;
              return (
                <button
                  key={n.id}
                  onClick={() => {
                    if (n.link) navigate(n.link);
                    setOpen(false);
                  }}
                  className={`w-full text-left flex gap-3 px-4 py-3 border-b border-border/50 hover:bg-secondary/50 transition ${
                    !n.read ? "bg-primary/5" : ""
                  }`}
                >
                  <Icon className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold leading-tight">{n.title}</div>
                    {n.body && <div className="text-xs text-muted-foreground mt-0.5">{n.body}</div>}
                    <div className="text-[10px] text-muted-foreground mt-1">{timeAgo(n.createdAt)}</div>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No notifications yet.
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
