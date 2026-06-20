import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Flag, Shield, Trash2, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

export default function Admin() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  useEffect(() => {
    if (!loading && (!user || user.role !== "admin")) navigate("/");
  }, [user, loading, navigate]);

  const tracks = trpc.tracks.listWithOwners.useQuery(undefined, { enabled: user?.role === "admin" });
  const drivers = trpc.drivers.list.useQuery(undefined, { enabled: user?.role === "admin" });
  const feed = trpc.feed.list.useQuery(undefined, { enabled: user?.role === "admin" });

  const setOwnerEmail = trpc.tracks.setOwnerEmail.useMutation({
    onSuccess: async () => { await utils.tracks.listWithOwners.invalidate(); toast.success("Owner email updated!"); },
    onError: (e) => toast.error(e.message),
  });

  const deletePost = trpc.feed.delete.useMutation({
    onSuccess: async () => { await utils.feed.list.invalidate(); toast.success("Post removed."); },
    onError: (e) => toast.error(e.message),
  });

  const [emailEdits, setEmailEdits] = useState<Record<number, string>>({});

  if (loading || !user) return null;
  if (user.role !== "admin") return null;

  return (
    <div className="container py-8 max-w-5xl">
      <div className="mb-6 flex items-center gap-3">
        <Shield className="h-8 w-8 text-primary" />
        <div>
          <p className="text-primary font-semibold uppercase tracking-widest text-xs">Site Owner</p>
          <h1 className="font-display text-4xl tracking-wide">Admin Tools</h1>
        </div>
      </div>

      <Tabs defaultValue="tracks">
        <TabsList className="bg-card mb-4">
          <TabsTrigger value="tracks"><Flag className="h-4 w-4 mr-1.5" /> Tracks</TabsTrigger>
          <TabsTrigger value="drivers"><Users className="h-4 w-4 mr-1.5" /> Drivers</TabsTrigger>
          <TabsTrigger value="feed">Feed</TabsTrigger>
        </TabsList>

        {/* Tracks management */}
        <TabsContent value="tracks">
          <h2 className="font-display text-2xl tracking-wide mb-3">Manage Tracks</h2>
          {tracks.isLoading ? <Skeleton className="h-40 rounded-xl" /> : (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="grid grid-cols-[1fr_1fr_auto] gap-3 px-4 py-2 text-[11px] uppercase tracking-widest text-muted-foreground border-b border-border">
                <span>Track</span><span>Owner Email</span><span>Save</span>
              </div>
              {(tracks.data ?? []).map((t) => (
                <div key={t.id} className="grid grid-cols-[1fr_1fr_auto] gap-3 items-center px-4 py-3 border-b border-border/50">
                  <div>
                    <div className="font-semibold">{t.name}</div>
                    <div className="text-xs text-muted-foreground">{[t.city, t.state].filter(Boolean).join(", ")}</div>
                  </div>
                  <Input
                    value={emailEdits[t.id] ?? (t as any).ownerEmail ?? ""}
                    onChange={(e) => setEmailEdits({ ...emailEdits, [t.id]: e.target.value })}
                    placeholder="owner@email.com"
                    className="h-8 text-sm"
                  />
                  <Button
                    size="sm"
                    disabled={setOwnerEmail.isPending || !emailEdits[t.id]}
                    onClick={() => setOwnerEmail.mutate({ trackId: t.id, email: emailEdits[t.id] })}
                  >
                    Save
                  </Button>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Drivers management */}
        <TabsContent value="drivers">
          <h2 className="font-display text-2xl tracking-wide mb-3">Drivers ({drivers.data?.length ?? 0})</h2>
          <p className="text-sm text-muted-foreground mb-3">
            Unclaimed drivers can be claimed by their owners. Duplicate drivers can be resolved by editing slugs or merging via direct DB access (admin SQL panel).
          </p>
          {drivers.isLoading ? <Skeleton className="h-40 rounded-xl" /> : (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="grid grid-cols-[60px_1fr_1fr_80px] gap-3 px-4 py-2 text-[11px] uppercase tracking-widest text-muted-foreground border-b border-border">
                <span>Car#</span><span>Name</span><span>Hometown</span><span>Claimed</span>
              </div>
              {(drivers.data ?? []).map((d) => (
                <div key={d.id} className="grid grid-cols-[60px_1fr_1fr_80px] gap-3 items-center px-4 py-2.5 border-b border-border/50">
                  <span className="font-display text-lg" style={{ color: d.accentColor ?? "#FF5A1F" }}>#{d.carNumber}</span>
                  <span className="font-semibold truncate">{d.name}</span>
                  <span className="text-sm text-muted-foreground truncate">{d.hometown ?? "—"}</span>
                  <span className={`text-xs font-semibold ${d.claimed ? "text-track-green" : "text-muted-foreground"}`}>
                    {d.claimed ? "✓ Yes" : "Unclaimed"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Feed moderation */}
        <TabsContent value="feed">
          <h2 className="font-display text-2xl tracking-wide mb-3">Moderate Feed</h2>
          {feed.isLoading ? <Skeleton className="h-40 rounded-xl" /> : (
            <div className="space-y-2">
              {(feed.data ?? []).map((item) => (
                <div key={item.post.id} className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-muted-foreground mb-1">{item.authorName}</div>
                    <p className="text-sm truncate">{item.post.body ?? "(photo post)"}</p>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-muted-foreground hover:text-destructive shrink-0"
                    onClick={() => deletePost.mutate({ id: item.post.id })}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {(feed.data ?? []).length === 0 && (
                <p className="text-muted-foreground text-center py-8">No posts yet.</p>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
