import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Shield, Trash2, UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const ROLE_LABELS: Record<string, string> = {
  owner: "Owner",
  promoter: "Promoter",
  staff: "Staff",
};

export default function TrackMembers({
  trackId,
  isOwner,
}: {
  trackId: number;
  isOwner: boolean;
}) {
  const utils = trpc.useUtils();
  const members = trpc.tracks.members.useQuery({ trackId });
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"owner" | "promoter" | "staff">("promoter");

  const invite = trpc.tracks.invite.useMutation({
    onSuccess: async () => {
      await utils.tracks.members.invalidate({ trackId });
      setEmail("");
      toast.success("Invite sent! They'll get access when they sign in.");
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = trpc.tracks.removeMember.useMutation({
    onSuccess: async () => {
      await utils.tracks.members.invalidate({ trackId });
      toast.success("Member removed.");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <h2 className="font-display text-xl tracking-wide flex items-center gap-2">
        <Shield className="h-5 w-5 text-primary" /> Track Team
      </h2>

      {/* Current members */}
      {members.data && members.data.length > 0 ? (
        <div className="space-y-2">
          {members.data.map(({ member, user }) => (
            <div key={member.id} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5">
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">
                  {user?.displayName ?? user?.name ?? member.inviteEmail ?? "Unknown"}
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  {ROLE_LABELS[member.role] ?? member.role}
                  {member.status === "pending" && (
                    <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] uppercase tracking-wide">Pending</span>
                  )}
                </div>
              </div>
              {isOwner && (
                <button
                  onClick={() => remove.mutate({ memberId: member.id, trackId })}
                  className="text-muted-foreground hover:text-destructive transition"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No additional team members yet.</p>
      )}

      {/* Invite form (owner only) */}
      {isOwner && (
        <div className="pt-2 border-t border-border space-y-2">
          <p className="text-sm font-medium">Invite a co-owner, promoter, or staff member</p>
          <div className="flex gap-2">
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="their@email.com"
              className="flex-1"
            />
            <Select value={role} onValueChange={(v) => setRole(v as typeof role)}>
              <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="owner">Owner</SelectItem>
                <SelectItem value="promoter">Promoter</SelectItem>
                <SelectItem value="staff">Staff</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            className="w-full font-display tracking-wide gap-1"
            disabled={!email.trim() || invite.isPending}
            onClick={() => invite.mutate({ trackId, email: email.trim(), role })}
          >
            <UserPlus className="h-4 w-4" />
            {invite.isPending ? "Sending…" : "Send Invite"}
          </Button>
          <p className="text-xs text-muted-foreground">
            They'll get access the next time they sign in with that email. Pending invites auto-accept on login.
          </p>
        </div>
      )}
    </div>
  );
}
