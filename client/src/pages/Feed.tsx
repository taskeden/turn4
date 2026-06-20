import ImageUpload from "@/components/ImageUpload";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { initials, storageUrl, timeAgo } from "@/lib/turn4";
import { REACTION_EMOJI, type ReactionType } from "@shared/turn4";
import { trpc } from "@/lib/trpc";
import { Flag, MessageCircle, Send, Trophy } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { toast } from "sonner";

function CommentThread({ postId }: { postId: number }) {
  const { isAuthenticated } = useAuth();
  const comments = trpc.feed.comments.useQuery({ postId });
  const utils = trpc.useUtils();
  const [text, setText] = useState("");
  const add = trpc.feed.addComment.useMutation({
    onSuccess: async () => {
      setText("");
      await Promise.all([utils.feed.comments.invalidate({ postId }), utils.feed.list.invalidate()]);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="mt-3 pt-3 border-t border-border space-y-3">
      {comments.data?.map((c) => (
        <div key={c.comment.id} className="flex gap-2">
          <Avatar className="h-7 w-7 shrink-0">
            <AvatarImage src={storageUrl(c.authorAvatar) ?? undefined} />
            <AvatarFallback className="text-[10px] bg-secondary">{initials(c.authorName)}</AvatarFallback>
          </Avatar>
          <div className="rounded-lg bg-secondary px-3 py-1.5 text-sm">
            <span className="font-semibold mr-1">{c.authorName}</span>
            {c.comment.body}
          </div>
        </div>
      ))}
      {isAuthenticated && (
        <div className="flex gap-2">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={1}
            placeholder="Add a comment…"
            className="min-h-9 resize-none"
          />
          <Button size="icon" disabled={!text.trim() || add.isPending} onClick={() => add.mutate({ postId, body: text.trim() })}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

function RacingActivity() {
  const { isAuthenticated } = useAuth();
  const [tab, setTab] = useState<"all" | "following">("all");
  const all = trpc.activity.feed.useQuery();
  const following = trpc.activity.following.useQuery(undefined, { enabled: isAuthenticated && tab === "following" });
  const data = tab === "following" ? following.data : all.data;
  if ((!all.data || all.data.length === 0) && !isAuthenticated) return null;
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xs uppercase tracking-widest text-muted-foreground">Racing Activity</h2>
        {isAuthenticated && (
          <div className="flex gap-1 text-xs">
            <button onClick={() => setTab("all")} className={`px-2 py-1 rounded-full ${tab === "all" ? "bg-primary/20 text-primary" : "text-muted-foreground"}`}>All</button>
            <button onClick={() => setTab("following")} className={`px-2 py-1 rounded-full ${tab === "following" ? "bg-primary/20 text-primary" : "text-muted-foreground"}`}>Following</button>
          </div>
        )}
      </div>
      {tab === "following" && (!data || data.length === 0) ? (
        <p className="text-sm text-muted-foreground py-2">Follow drivers and tracks to see their racing activity here.</p>
      ) : (
      <div className="space-y-2">
        {(data ?? []).slice(0, 6).map((a) => {
          const Icon = a.activity.type === "trophy" ? Trophy : Flag;
          const color = a.activity.type === "trophy" ? "#FFC21A" : a.driverAccent || "#FF5A1F";
          const body = (
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card/60 px-4 py-2.5">
              <Icon className="h-4 w-4 shrink-0" style={{ color }} />
              <span className="text-sm flex-1 min-w-0 truncate">{a.activity.title}</span>
              <span className="text-[10px] text-muted-foreground shrink-0">{timeAgo(a.activity.createdAt)}</span>
            </div>
          );
          return a.activity.link ? (
            <Link key={a.activity.id} href={a.activity.link} className="block hover:opacity-80 transition">{body}</Link>
          ) : (
            <div key={a.activity.id}>{body}</div>
          );
        })}
      </div>
      )}
    </div>
  );
}

export default function Feed() {
  const { user, isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const feed = trpc.feed.list.useQuery();
  const [body, setBody] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [openComments, setOpenComments] = useState<number | null>(null);

  const create = trpc.feed.create.useMutation({
    onSuccess: async () => {
      setBody("");
      setImage(null);
      await utils.feed.list.invalidate();
      toast.success("Posted!");
    },
    onError: (e) => toast.error(e.message),
  });

  const react = trpc.feed.react.useMutation({
    onSuccess: async () => utils.feed.list.invalidate(),
  });

  return (
    <div className="container py-6 max-w-2xl">
      <div className="mb-5">
        <p className="text-primary font-semibold uppercase tracking-widest text-xs">The Community</p>
        <h1 className="font-display text-4xl tracking-wide">Feed</h1>
      </div>

      <RacingActivity />

      {/* Composer */}
      {isAuthenticated ? (
        <div className="rounded-2xl border border-border bg-card p-4 mb-6">
          <div className="flex gap-3">
            <Avatar className="h-10 w-10 shrink-0">
              <AvatarImage src={storageUrl(user?.avatarKey) ?? undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                {initials(user?.displayName ?? user?.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={2}
                placeholder="Talk racing — share a win, a setup, a hot take…"
                className="resize-none"
              />
              {image && (
                <div className="mt-2">
                  <ImageUpload label="" value={image} onChange={setImage} aspect="aspect-video" />
                </div>
              )}
              <div className="flex items-center justify-between mt-2">
                {!image ? (
                  <Button variant="ghost" size="sm" onClick={() => setImage("")}>
                    Add photo
                  </Button>
                ) : (
                  <span />
                )}
                <Button
                  size="sm"
                  className="font-display tracking-wide"
                  disabled={(!body.trim() && !image) || create.isPending}
                  onClick={() =>
                    create.mutate({
                      body: body.trim() || undefined,
                      image: image ? { dataUrl: image, folder: "feed" } : undefined,
                    })
                  }
                >
                  Post
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card p-4 mb-6 flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Sign in to post and react.</span>
          <a href={getLoginUrl("/feed")}>
            <Button size="sm" className="font-display tracking-wide">Sign In</Button>
          </a>
        </div>
      )}

      {/* Feed */}
      {feed.isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
        </div>
      ) : feed.data && feed.data.length > 0 ? (
        <div className="space-y-4">
          {feed.data.map((item) => (
            <div key={item.post.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-3 mb-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={storageUrl(item.authorAvatar) ?? undefined} />
                  <AvatarFallback className="bg-secondary">{initials(item.authorName)}</AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-semibold leading-tight">{item.authorName}</div>
                  <div className="text-xs text-muted-foreground capitalize">
                    {item.authorRole?.replace("_", " ") ?? "Racer"} · {timeAgo(item.post.createdAt)}
                  </div>
                </div>
              </div>
              {item.post.body && <p className="whitespace-pre-wrap mb-3">{item.post.body}</p>}
              {item.post.imageKey && (
                <div className="rounded-xl overflow-hidden border border-border mb-3">
                  <img src={storageUrl(item.post.imageKey) ?? ""} alt="" className="w-full object-cover max-h-[480px]" />
                </div>
              )}
              <div className="flex items-center gap-1">
                {(["checkered", "trophy", "fire"] as ReactionType[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => {
                      if (!isAuthenticated) {
                        window.location.href = getLoginUrl("/feed");
                        return;
                      }
                      react.mutate({ postId: item.post.id, type: t });
                    }}
                    className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-sm transition ${
                      item.myReactions[t] ? "bg-primary/20 text-primary" : "hover:bg-secondary text-muted-foreground"
                    }`}
                  >
                    <span>{REACTION_EMOJI[t]}</span>
                    {item.reactionCounts[t] > 0 && <span className="text-xs font-semibold">{item.reactionCounts[t]}</span>}
                  </button>
                ))}
                <button
                  onClick={() => setOpenComments(openComments === item.post.id ? null : item.post.id)}
                  className="ml-auto flex items-center gap-1 rounded-full px-2.5 py-1 text-sm text-muted-foreground hover:bg-secondary"
                >
                  <MessageCircle className="h-4 w-4" /> {item.commentCount}
                </button>
              </div>
              {openComments === item.post.id && <CommentThread postId={item.post.id} />}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 text-muted-foreground">
          No posts yet. Be the first to drop the green flag.
        </div>
      )}
    </div>
  );
}
