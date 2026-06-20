import FollowButton from "@/components/FollowButton";
import RacingCard from "@/components/RacingCard";
import RecapShareButton from "@/components/RecapShareButton";
import StatScoreboard from "@/components/StatScoreboard";
import TrophyCase from "@/components/TrophyCase";
import ShareCardDialog from "@/components/ShareCardDialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/_core/hooks/useAuth";
import { formatEventDate, storageUrl } from "@/lib/turn4";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Flag, ImageIcon, Pencil, Share2, Users } from "lucide-react";
import React, { useMemo } from "react";
import { Link, useParams } from "wouter";

export default function DriverProfile() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data, isLoading } = trpc.drivers.getBySlug.useQuery({ slug: slug! }, { enabled: !!slug });
  const results = trpc.results.byDriver.useQuery(
    { driverId: data?.driver.id ?? 0 },
    { enabled: !!data?.driver.id },
  );

  const sectionOrder = useMemo<string[]>(() => {
    const def = ["stats", "trophies", "tabs"];
    if (!data?.driver.sectionOrder) return def;
    try {
      const parsed = JSON.parse(data.driver.sectionOrder);
      if (Array.isArray(parsed)) return parsed.filter((s) => def.includes(s));
    } catch {
      // ignore
    }
    return def;
  }, [data?.driver.sectionOrder]);

  if (isLoading) {
    return (
      <div className="container py-8 space-y-4">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container py-20 text-center text-muted-foreground">
        Driver not found.
        <div className="mt-4">
          <Link href="/drivers">
            <Button variant="outline">Back to Drivers</Button>
          </Link>
        </div>
      </div>
    );
  }

  const { driver, badges, photos, awards, homeTrack, followerCount, following, isOwner } = data;
  const accent = driver.accentColor || "#FF5A1F";
  const trophyCount = badges.length + awards.length;

  const sections: Record<string, React.ReactElement> = {
    stats: (
      <section key="stats">
        <StatScoreboard
          wins={driver.wins}
          podiums={driver.podiums}
          starts={driver.starts}
          points={driver.points}
          accent={accent}
        />
      </section>
    ),
    trophies: (
      <section key="trophies">
        <TrophyCase
          badges={badges}
          awards={awards}
          featuredIds={(() => {
            try { return JSON.parse(driver.featuredTrophyIds ?? "") || []; } catch { return []; }
          })()}
        />
      </section>
    ),
    tabs: (
      <section key="tabs">
        <Tabs defaultValue="results">
          <TabsList className="bg-card">
            <TabsTrigger value="results">
              <Flag className="h-4 w-4 mr-1.5" /> Results
            </TabsTrigger>
            <TabsTrigger value="gallery">
              <ImageIcon className="h-4 w-4 mr-1.5" /> Gallery
            </TabsTrigger>
            <TabsTrigger value="about">About</TabsTrigger>
          </TabsList>

          <TabsContent value="results" className="mt-4">
            {results.data && results.data.length > 0 ? (
              <div className="rounded-xl border border-border bg-card divide-y divide-border">
                {results.data.map((r) => (
                  <div key={r.result.id} className="flex items-center gap-3 p-3">
                    <div
                      className="font-display text-2xl w-10 text-center"
                      style={{ color: (r.result.finishPos ?? 99) <= 3 ? "#FFC21A" : undefined }}
                    >
                      P{r.result.finishPos ?? "-"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate">
                        {r.trackName} · {r.classLabel ?? r.sessionName}
                      </div>
                      <div className="text-xs text-muted-foreground flex items-center gap-2">
                        {formatEventDate(r.eventDate)} · {r.result.laps ?? 0} laps
                        <RecapShareButton sessionId={r.result.sessionId} label={r.sessionName} />
                      </div>
                    </div>
                    <div className="font-score text-lg" style={{ color: accent }}>
                      {r.result.points ?? 0}
                      <span className="text-xs text-muted-foreground ml-1">pts</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
                No results posted yet. Track owners can post race results that appear here.
              </div>
            )}
          </TabsContent>

          <TabsContent value="gallery" className="mt-4">
            {photos.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {photos.map((p) => (
                  <div key={p.id} className="aspect-square rounded-xl overflow-hidden border border-border">
                    <img src={storageUrl(p.imageKey) ?? ""} alt={p.caption ?? ""} className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
                No photos yet.
              </div>
            )}
          </TabsContent>

          <TabsContent value="about" className="mt-4">
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-foreground/90 whitespace-pre-wrap">
                {driver.bio || "This racer hasn't written a bio yet."}
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </section>
    ),
  };

  return (
    <div className="container py-6">
      <Link href="/drivers" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4">
        <ArrowLeft className="h-4 w-4" /> Drivers
      </Link>

      <div className="grid lg:grid-cols-[340px_1fr] gap-6 items-start">
        {/* Sticky card column */}
        <div className="lg:sticky lg:top-20 flex flex-col items-center gap-4">
          <RacingCard driver={driver} homeTrackName={homeTrack?.name} trophyCount={trophyCount} />
          <div className="flex items-center gap-2 w-full max-w-[340px]">
            <FollowButton targetType="driver" targetId={driver.id} initialFollowing={following} />
            <ShareCardDialog driver={driver} homeTrackName={homeTrack?.name} trophyCount={trophyCount}>
              <Button variant="outline" className="font-display tracking-wide border-foreground/30">
                <Share2 className="mr-1 h-4 w-4" /> Share Card
              </Button>
            </ShareCardDialog>
          </div>
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <Users className="h-3.5 w-3.5" /> {followerCount} followers
          </div>
          {isOwner && (
            <Link href="/dashboard/profile" className="w-full max-w-[340px]">
              <Button variant="secondary" className="w-full font-display tracking-wide">
                <Pencil className="mr-1 h-4 w-4" /> Customize My Card
              </Button>
            </Link>
          )}
        </div>

        {/* Reorderable content sections */}
        <div className="space-y-6">{sectionOrder.map((s) => sections[s])}</div>
      </div>
    </div>
  );
}
