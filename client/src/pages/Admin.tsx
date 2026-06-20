import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { CalendarDays, Flag, MessageSquare, Shield, Trash2, Trophy, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 text-center">
      <div className="font-display text-3xl text-primary">{value}</div>
      <div className="text-[11px] uppercase tracking-widest text-muted-foreground mt-1">{label}</div>
    </div>
  );
}

export default function Admin() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  useEffect(() => {
    if (!loading && (!user || user.role !== "admin")) navigate("/");
  }, [user, loading, navigate]);

  const isAdmin = user?.role === "admin";
  const stats = trpc.admin.stats.useQuery(undefined, { enabled: isAdmin });
  const tracks = trpc.tracks.listWithOwners.useQuery(undefined, { enabled: isAdmin });
  const drivers = trpc.drivers.list.useQuery(undefined, { enabled: isAdmin });
  const users = trpc.admin.users.useQuery(undefined, { enabled: isAdmin });
  const feed = trpc.feed.list.useQuery(undefined, { enabled: isAdmin });
  const comments = trpc.admin.comments.useQuery(undefined, { enabled: isAdmin });

  const setOwnerEmail = trpc.tracks.setOwnerEmail.useMutation({
    onSuccess: async () => { await utils.tracks.listWithOwners.invalidate(); toast.success("Owner email updated."); },
    onError: (e) => toast.error(e.message),
  });
  const deleteTrack = trpc.admin.deleteTrack.useMutation({
    onSuccess: async () => { await utils.tracks.listWithOwners.invalidate(); await utils.admin.stats.invalidate(); toast.success("Track deleted."); },
    onError: (e) => toast.error(e.message),
  });
  const deleteDriver = trpc.admin.deleteDriver.useMutation({
    onSuccess: async () => { await utils.drivers.list.invalidate(); await utils.admin.stats.invalidate(); toast.success("Driver deleted."); },
    onError: (e) => toast.error(e.message),
  });
  const updateDriver = trpc.admin.updateDriver.useMutation({
    onSuccess: async () => { await utils.drivers.list.invalidate(); toast.success("Driver updated."); setEditingDriver(null); },
    onError: (e) => toast.error(e.message),
  });
  const mergeDrivers = trpc.admin.mergeDrivers.useMutation({
    onSuccess: async () => { await utils.drivers.list.invalidate(); toast.success("Drivers merged."); setMergeSource(""); setMergeTarget(""); },
    onError: (e) => toast.error(e.message),
  });
  const setUserRole = trpc.admin.setUserRole.useMutation({
    onSuccess: async () => { await utils.admin.users.invalidate(); toast.success("Role updated."); },
    onError: (e) => toast.error(e.message),
  });
  const deletePost = trpc.feed.delete.useMutation({
    onSuccess: async () => { await utils.feed.list.invalidate(); toast.success("Post removed."); },
    onError: (e) => toast.error(e.message),
  });
  const deleteComment = trpc.admin.deleteComment.useMutation({
    onSuccess: async () => { await utils.admin.comments.invalidate(); toast.success("Comment removed."); },
    onError: (e) => toast.error(e.message),
  });

  const [emailEdits, setEmailEdits] = useState<Record<number, string>>({});
  const [mergeSource, setMergeSource] = useState("");
  const [mergeTarget, setMergeTarget] = useState("");
  const [editingDriver, setEditingDriver] = useState<number | null>(null);
  const [driverEdit, setDriverEdit] = useState<{ name: string; carNumber: string; hometown: string }>({ name: "", carNumber: "", hometown: "" });

  if (loading || !user || user.role !== "admin") return null;

  return (
    <div className="container py-8 max-w-5xl">
      <div className="mb-6 flex items-center gap-3">
        <Shield className="h-8 w-8 text-primary" />
        <div>
          <p className="text-primary font-semibold uppercase tracking-widest text-xs">Site Owner</p>
          <h1 className="font-display text-4xl tracking-wide">Owner Control Center</h1>
        </div>
      </div>

      {/* Overview stats */}
      {stats.data && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
          <StatCard label="Users" value={stats.data.users} />
          <StatCard label="Drivers" value={stats.data.drivers} />
          <StatCard label="Tracks" value={stats.data.tracks} />
          <StatCard label="Events" value={stats.data.events} />
          <StatCard label="Posts" value={stats.data.posts} />
        </div>
      )}

      <Tabs defaultValue="tracks">
        <TabsList className="bg-card mb-4 flex-wrap h-auto">
          <TabsTrigger value="tracks"><Flag className="h-4 w-4 mr-1.5" /> Tracks</TabsTrigger>
          <TabsTrigger value="drivers"><Trophy className="h-4 w-4 mr-1.5" /> Drivers</TabsTrigger>
          <TabsTrigger value="users"><Users className="h-4 w-4 mr-1.5" /> Users</TabsTrigger>
          <TabsTrigger value="feed"><MessageSquare className="h-4 w-4 mr-1.5" /> Feed</TabsTrigger>
        </TabsList>

        {/* TRACKS */}
        <TabsContent value="tracks">
          {tracks.isLoading ? <Skeleton className="h-40 rounded-xl" /> : (
            <div className="space-y-2">
              {(tracks.data ?? []).map((t) => (
                <div key={t.id} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="font-semibold">{t.name}</div>
                      <div className="text-xs text-muted-foreground">{[t.city, t.state].filter(Boolean).join(", ")}</div>
                    </div>
                    <Button
                      size="icon" variant="ghost" className="text-muted-foreground hover:text-destructive"
                      onClick={() => { if (confirm(`Delete ${t.name}? This removes its events, results, and trophies.`)) deleteTrack.mutate({ trackId: t.id }); }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      value={emailEdits[t.id] ?? (t as any).ownerEmail ?? ""}
                      onChange={(e) => setEmailEdits({ ...emailEdits, [t.id]: e.target.value })}
                      placeholder="owner@email.com"
                      className="h-8 text-sm flex-1"
                    />
                    <Button size="sm" disabled={!emailEdits[t.id]} onClick={() => setOwnerEmail.mutate({ trackId: t.id, email: emailEdits[t.id] })}>
                      Set Owner
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* DRIVERS */}
        <TabsContent value="drivers">
          {/* Merge tool */}
          <div className="rounded-xl border border-border bg-card p-4 mb-4">
            <h3 className="font-display text-lg tracking-wide mb-2">Merge Duplicate Drivers</h3>
            <p className="text-xs text-muted-foreground mb-3">Moves all results, trophies, and badges from the first driver into the second, then deletes the first.</p>
            <div className="grid grid-cols-[1fr_auto_1fr_auto] gap-2 items-center">
              <Select value={mergeSource} onValueChange={setMergeSource}>
                <SelectTrigger><SelectValue placeholder="Duplicate (removed)" /></SelectTrigger>
                <SelectContent>
                  {(drivers.data ?? []).map((d) => <SelectItem key={d.id} value={String(d.id)}>#{d.carNumber} {d.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <span className="text-muted-foreground text-sm">→</span>
              <Select value={mergeTarget} onValueChange={setMergeTarget}>
                <SelectTrigger><SelectValue placeholder="Keep" /></SelectTrigger>
                <SelectContent>
                  {(drivers.data ?? []).map((d) => <SelectItem key={d.id} value={String(d.id)}>#{d.carNumber} {d.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button size="sm" disabled={!mergeSource || !mergeTarget || mergeDrivers.isPending} onClick={() => mergeDrivers.mutate({ sourceId: Number(mergeSource), targetId: Number(mergeTarget) })}>
                Merge
              </Button>
            </div>
          </div>

          {drivers.isLoading ? <Skeleton className="h-40 rounded-xl" /> : (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              {(drivers.data ?? []).map((d) => (
                <div key={d.id} className="px-4 py-2.5 border-b border-border/50">
                  {editingDriver === d.id ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Input className="h-8 w-16" value={driverEdit.carNumber} onChange={(e) => setDriverEdit({ ...driverEdit, carNumber: e.target.value })} placeholder="#" />
                      <Input className="h-8 flex-1 min-w-[120px]" value={driverEdit.name} onChange={(e) => setDriverEdit({ ...driverEdit, name: e.target.value })} placeholder="Name" />
                      <Input className="h-8 flex-1 min-w-[120px]" value={driverEdit.hometown} onChange={(e) => setDriverEdit({ ...driverEdit, hometown: e.target.value })} placeholder="Hometown" />
                      <Button size="sm" onClick={() => updateDriver.mutate({ driverId: d.id, name: driverEdit.name, carNumber: driverEdit.carNumber, hometown: driverEdit.hometown })}>Save</Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditingDriver(null)}>Cancel</Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <span className="font-display text-lg w-12" style={{ color: d.accentColor ?? "#FF5A1F" }}>#{d.carNumber}</span>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold truncate">{d.name}</div>
                        <div className="text-xs text-muted-foreground truncate">{d.hometown ?? "—"} · {d.claimed ? "claimed" : "unclaimed"}</div>
                      </div>
                      <Button size="sm" variant="outline" className="border-foreground/30" onClick={() => { setEditingDriver(d.id); setDriverEdit({ name: d.name, carNumber: d.carNumber ?? "", hometown: d.hometown ?? "" }); }}>Edit</Button>
                      <Button size="icon" variant="ghost" className="text-muted-foreground hover:text-destructive" onClick={() => { if (confirm(`Delete driver ${d.name}?`)) deleteDriver.mutate({ driverId: d.id }); }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* USERS */}
        <TabsContent value="users">
          {users.isLoading ? <Skeleton className="h-40 rounded-xl" /> : (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="grid grid-cols-[1fr_auto_auto] gap-3 px-4 py-2 text-[11px] uppercase tracking-widest text-muted-foreground border-b border-border">
                <span>User</span><span>Role</span><span></span>
              </div>
              {(users.data ?? []).map((u) => (
                <div key={u.id} className="grid grid-cols-[1fr_auto_auto] gap-3 items-center px-4 py-2.5 border-b border-border/50">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{u.displayName ?? u.name ?? "—"}</div>
                    <div className="text-xs text-muted-foreground truncate">{u.email}</div>
                  </div>
                  <span className={`text-xs font-semibold uppercase ${u.role === "admin" ? "text-primary" : "text-muted-foreground"}`}>{u.role}</span>
                  <Button
                    size="sm" variant="outline" className="border-foreground/30"
                    onClick={() => setUserRole.mutate({ userId: u.id, role: u.role === "admin" ? "user" : "admin" })}
                  >
                    {u.role === "admin" ? "Demote" : "Make Admin"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* FEED */}
        <TabsContent value="feed">
          <h3 className="font-display text-lg tracking-wide mb-2">Posts</h3>
          {feed.isLoading ? <Skeleton className="h-32 rounded-xl" /> : (
            <div className="space-y-2 mb-6">
              {(feed.data ?? []).map((item) => (
                <div key={item.post.id} className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-muted-foreground mb-1">{item.authorName}</div>
                    <p className="text-sm truncate">{item.post.body ?? "(photo post)"}</p>
                  </div>
                  <Button size="icon" variant="ghost" className="text-muted-foreground hover:text-destructive shrink-0" onClick={() => deletePost.mutate({ id: item.post.id })}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {(feed.data ?? []).length === 0 && <p className="text-muted-foreground text-center py-6">No posts.</p>}
            </div>
          )}
          <h3 className="font-display text-lg tracking-wide mb-2">Comments</h3>
          {comments.isLoading ? <Skeleton className="h-32 rounded-xl" /> : (
            <div className="space-y-2">
              {(comments.data ?? []).map((c) => (
                <div key={c.comment.id} className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-muted-foreground mb-1">{c.authorName ?? c.authorRealName ?? "Racer"}</div>
                    <p className="text-sm truncate">{c.comment.body}</p>
                  </div>
                  <Button size="icon" variant="ghost" className="text-muted-foreground hover:text-destructive shrink-0" onClick={() => deleteComment.mutate({ commentId: c.comment.id })}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {(comments.data ?? []).length === 0 && <p className="text-muted-foreground text-center py-6">No comments.</p>}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
