import { COOKIE_NAME } from "@shared/const";
import { slugify } from "@shared/turn4";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { nanoid } from "nanoid";
import * as db from "./db";
import { getSessionCookieOptions } from "./_core/cookies";
import { storagePut } from "./storage";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";

/* -------------------------- helpers -------------------------- */

async function uniqueSlug(base: string, exists: (slug: string) => Promise<boolean>) {
  let candidate = slugify(base) || nanoid(6);
  let tries = 0;
  while (await exists(candidate)) {
    tries += 1;
    candidate = `${slugify(base) || "x"}-${nanoid(4)}`;
    if (tries > 6) break;
  }
  return candidate;
}

const base64ImageInput = z
  .object({
    dataUrl: z.string().min(8),
    folder: z.string().default("uploads"),
  })
  .optional();

async function maybeUploadDataUrl(input?: { dataUrl: string; folder: string }) {
  if (!input?.dataUrl) return null;
  const match = input.dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
  if (!match) throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid image data" });
  const mime = match[1];
  const ext = mime.split("/")[1].replace("jpeg", "jpg").replace("+xml", "");
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length > 6 * 1024 * 1024) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Image too large (max 6MB)" });
  }
  const { key } = await storagePut(`${input.folder}/${nanoid(12)}.${ext}`, buffer, mime);
  return key;
}

/* -------------------------- routers -------------------------- */

const profileRouter = router({
  completeOnboarding: protectedProcedure
    .input(
      z.object({
        role: z.enum(["driver", "track_owner", "fan"]),
        displayName: z.string().min(1).max(120),
        avatar: base64ImageInput,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const avatarKey = await maybeUploadDataUrl(input.avatar);
      return db.updateUserProfile(ctx.user.id, {
        turn4Role: input.role,
        displayName: input.displayName,
        avatarKey: avatarKey ?? undefined,
        onboarded: true,
      });
    }),
  myDriver: protectedProcedure.query(({ ctx }) => db.getDriverByUserId(ctx.user.id)),
  myTracks: protectedProcedure.query(({ ctx }) => db.listTracksForUser(ctx.user.id)),
});

const driversRouter = router({
  list: publicProcedure.query(() => db.listDrivers()),
  getBySlug: publicProcedure.input(z.object({ slug: z.string() })).query(async ({ input, ctx }) => {
    const driver = await db.getDriverBySlug(input.slug);
    if (!driver) throw new TRPCError({ code: "NOT_FOUND" });
    const [badges, photos, awards, homeTrack, followerCount] = await Promise.all([
      db.listDriverBadges(driver.id),
      db.listDriverPhotos(driver.id),
      db.listTrophyAwardsForDriver(driver.id),
      driver.homeTrackId ? db.getTrackById(driver.homeTrackId) : Promise.resolve(undefined),
      db.countFollowers("driver", driver.id),
    ]);
    const following = ctx.user ? await db.isFollowing(ctx.user.id, "driver", driver.id) : false;
    const owner = await db.getUserById(driver.userId).catch(() => undefined);
    return { driver, badges, photos, awards, homeTrack, followerCount, following, isOwner: ctx.user?.id === driver.userId, ownerName: owner?.displayName ?? owner?.name ?? null };
  }),
  upsertMine: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(160),
        carNumber: z.string().max(8).optional(),
        hometown: z.string().max(160).optional(),
        homeTrackId: z.number().optional().nullable(),
        bio: z.string().max(2000).optional(),
        nickname: z.string().max(60).optional(),
        tagline: z.string().max(160).optional(),
        accentColor: z.string().max(16).optional(),
        secondaryColor: z.string().max(16).optional(),
        cardTheme: z.enum(["classic", "chrome", "carbon", "flames", "retro", "midnight"]).optional(),
        avatar: base64ImageInput,
        cover: base64ImageInput,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await db.getDriverByUserId(ctx.user.id);
      const avatarKey = await maybeUploadDataUrl(input.avatar);
      const coverKey = await maybeUploadDataUrl(input.cover);
      const shared = {
        name: input.name,
        carNumber: input.carNumber,
        hometown: input.hometown,
        homeTrackId: input.homeTrackId ?? null,
        bio: input.bio,
        nickname: input.nickname,
        tagline: input.tagline,
        accentColor: input.accentColor,
        secondaryColor: input.secondaryColor,
        ...(input.cardTheme ? { cardTheme: input.cardTheme } : {}),
        ...(avatarKey ? { avatarKey } : {}),
        ...(coverKey ? { coverKey } : {}),
      };
      if (existing) {
        return db.updateDriver(existing.id, shared);
      }
      const slug = await uniqueSlug(input.name, async (s) => Boolean(await db.getDriverBySlug(s)));
      await db.updateUserProfile(ctx.user.id, { turn4Role: "driver", onboarded: true });
      return db.createDriver({
        userId: ctx.user.id,
        slug,
        claimed: true,
        ...shared,
        accentColor: input.accentColor ?? "#FF5A1F",
        secondaryColor: input.secondaryColor ?? "#FFC21A",
      });
    }),
  customize: protectedProcedure
    .input(
      z.object({
        cardTheme: z.enum(["classic", "chrome", "carbon", "flames", "retro", "midnight"]).optional(),
        accentColor: z.string().max(16).optional(),
        secondaryColor: z.string().max(16).optional(),
        nickname: z.string().max(60).optional().nullable(),
        tagline: z.string().max(160).optional().nullable(),
        featuredTrophyIds: z.array(z.number()).optional(),
        pinnedPhotoIds: z.array(z.number()).optional(),
        sectionOrder: z.array(z.string()).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const driver = await db.getDriverByUserId(ctx.user.id);
      if (!driver) throw new TRPCError({ code: "FORBIDDEN", message: "Create a driver profile first" });
      return db.updateDriver(driver.id, {
        ...(input.cardTheme ? { cardTheme: input.cardTheme } : {}),
        ...(input.accentColor ? { accentColor: input.accentColor } : {}),
        ...(input.secondaryColor ? { secondaryColor: input.secondaryColor } : {}),
        nickname: input.nickname ?? undefined,
        tagline: input.tagline ?? undefined,
        ...(input.featuredTrophyIds ? { featuredTrophyIds: JSON.stringify(input.featuredTrophyIds) } : {}),
        ...(input.pinnedPhotoIds ? { pinnedPhotoIds: JSON.stringify(input.pinnedPhotoIds) } : {}),
        ...(input.sectionOrder ? { sectionOrder: JSON.stringify(input.sectionOrder) } : {}),
      });
    }),
  unclaimed: publicProcedure.query(() => db.listUnclaimedDrivers()),
  claim: protectedProcedure.input(z.object({ driverId: z.number() })).mutation(async ({ ctx, input }) => {
    const mine = await db.getDriverByUserId(ctx.user.id);
    if (mine) throw new TRPCError({ code: "BAD_REQUEST", message: "You already have a driver profile" });
    const target = await db.getDriverById(input.driverId);
    if (!target) throw new TRPCError({ code: "NOT_FOUND" });
    if (target.claimed || target.userId > 0)
      throw new TRPCError({ code: "BAD_REQUEST", message: "This driver has already been claimed" });
    await db.updateUserProfile(ctx.user.id, { turn4Role: "driver", onboarded: true });
    return db.updateDriver(target.id, { userId: ctx.user.id, claimed: true });
  }),
  addPhoto: protectedProcedure
    .input(z.object({ image: z.object({ dataUrl: z.string(), folder: z.string().default("gallery") }), caption: z.string().max(240).optional() }))
    .mutation(async ({ ctx, input }) => {
      const driver = await db.getDriverByUserId(ctx.user.id);
      if (!driver) throw new TRPCError({ code: "FORBIDDEN", message: "Create a driver profile first" });
      const key = await maybeUploadDataUrl(input.image);
      if (!key) throw new TRPCError({ code: "BAD_REQUEST" });
      await db.addDriverPhoto({ driverId: driver.id, imageKey: key, caption: input.caption });
      return { ok: true };
    }),
});

const tracksRouter = router({
  list: publicProcedure.query(() => db.listTracks()),
  getBySlug: publicProcedure.input(z.object({ slug: z.string() })).query(async ({ input, ctx }) => {
    const track = await db.getTrackBySlug(input.slug);
    if (!track) throw new TRPCError({ code: "NOT_FOUND" });
    const [events, roster, trophies, followerCount] = await Promise.all([
      db.listEventsByTrack(track.id),
      db.listDriversByHomeTrack(track.id),
      db.listTrophiesByTrack(track.id),
      db.countFollowers("track", track.id),
    ]);
    const following = ctx.user ? await db.isFollowing(ctx.user.id, "track", track.id) : false;
    const isOwner = ctx.user
      ? (ctx.user.role === "admin" || await db.isTrackMember(ctx.user.id, track.id))
      : false;
    return { track, events, roster, trophies, followerCount, following, isOwner };
  }),
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(160),
        city: z.string().max(120).optional(),
        state: z.string().max(60).optional(),
        trackType: z.enum(["dirt_oval", "asphalt", "road_course", "backyard", "other"]),
        description: z.string().max(2000).optional(),
        banner: base64ImageInput,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const slug = await uniqueSlug(input.name, async (s) => Boolean(await db.getTrackBySlug(s)));
      const bannerKey = await maybeUploadDataUrl(input.banner);
      await db.updateUserProfile(ctx.user.id, { turn4Role: "track_owner", onboarded: true });
      return db.createTrack({
        ownerUserId: ctx.user.id,
        name: input.name,
        slug,
        city: input.city,
        state: input.state,
        trackType: input.trackType,
        description: input.description,
        claimed: true,
        ...(bannerKey ? { bannerKey } : {}),
      });
    }),
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).max(160).optional(),
        city: z.string().max(120).optional(),
        state: z.string().max(60).optional(),
        trackType: z.enum(["dirt_oval", "asphalt", "road_course", "backyard", "other"]).optional(),
        description: z.string().max(2000).optional(),
        banner: base64ImageInput,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const track = await db.getTrackById(input.id);
      if (!track) throw new TRPCError({ code: "NOT_FOUND" });
      const canEdit = ctx.user.role === "admin" || await db.isTrackMember(ctx.user.id, input.id);
      if (!canEdit) throw new TRPCError({ code: "FORBIDDEN" });
      const bannerKey = await maybeUploadDataUrl(input.banner);
      return db.updateTrack(input.id, {
        ...(input.name ? { name: input.name } : {}),
        city: input.city,
        state: input.state,
        ...(input.trackType ? { trackType: input.trackType } : {}),
        description: input.description,
        ...(bannerKey ? { bannerKey } : {}),
      });
    }),
  /** Claim an unclaimed track (no ownerUserId yet). Any logged-in user can claim. */
  claim: protectedProcedure
    .input(z.object({ trackId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const track = await db.getTrackById(input.trackId);
      if (!track) throw new TRPCError({ code: "NOT_FOUND" });
      if (track.ownerUserId)
        throw new TRPCError({ code: "BAD_REQUEST", message: "This track has already been claimed" });
      await db.updateUserProfile(ctx.user.id, { turn4Role: "track_owner", onboarded: true });
      return db.updateTrack(track.id, { ownerUserId: ctx.user.id, claimed: true });
    }),
  /** List members of a track (owner + all invited members). */
  members: publicProcedure
    .input(z.object({ trackId: z.number() }))
    .query(({ input }) => db.listTrackMembers(input.trackId)),
  /** Invite a co-owner/promoter/staff to a track by email. */
  invite: protectedProcedure
    .input(z.object({ trackId: z.number(), email: z.string().email(), role: z.enum(["owner", "promoter", "staff"]) }))
    .mutation(async ({ ctx, input }) => {
      const canInvite = ctx.user.role === "admin" || await db.isTrackMember(ctx.user.id, input.trackId);
      if (!canInvite) throw new TRPCError({ code: "FORBIDDEN" });
      return db.inviteTrackMember({ trackId: input.trackId, inviteEmail: input.email, role: input.role });
    }),
  /** Remove a member from a track (owner-only or admin). */
  removeMember: protectedProcedure
    .input(z.object({ memberId: z.number(), trackId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const track = await db.getTrackById(input.trackId);
      if (!track) throw new TRPCError({ code: "NOT_FOUND" });
      if (track.ownerUserId !== ctx.user.id && ctx.user.role !== "admin")
        throw new TRPCError({ code: "FORBIDDEN", message: "Only the track owner can remove members" });
      await db.removeTrackMember(input.memberId);
      return { ok: true };
    }),
  /** Admin-only: set the pre-assigned owner email for a track. */
  setOwnerEmail: protectedProcedure
    .input(z.object({ trackId: z.number(), email: z.string().email() }))
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== "admin")
        throw new TRPCError({ code: "FORBIDDEN" });
      return db.updateTrack(input.trackId, { ownerEmail: input.email });
    }),
  /** List all tracks with their ownerEmail for admin management. */
  listWithOwners: protectedProcedure.query(async ({ ctx }) => {
    if (ctx.user.role !== "admin")
      throw new TRPCError({ code: "FORBIDDEN" });
    return db.listTracks();
  }),
});

const eventsRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        trackId: z.number(),
        name: z.string().min(1).max(180),
        startsAt: z.number(), // unix ms
        classes: z.string().max(2000).optional(),
        entryDetails: z.string().max(2000).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const track = await db.getTrackById(input.trackId);
      if (!track) throw new TRPCError({ code: "NOT_FOUND" });
      const canEvent = ctx.user.role === "admin" || await db.isTrackMember(ctx.user.id, input.trackId);
      if (!canEvent) throw new TRPCError({ code: "FORBIDDEN" });
      return db.createEvent({
        trackId: input.trackId,
        createdByUserId: ctx.user.id,
        name: input.name,
        startsAt: new Date(input.startsAt),
        classes: input.classes,
        entryDetails: input.entryDetails,
      });
    }),
  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).max(180).optional(),
        startsAt: z.number().optional(),
        classes: z.string().max(2000).optional(),
        entryDetails: z.string().max(2000).optional(),
        status: z.enum(["scheduled", "live", "completed", "cancelled"]).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const ev = await db.getEventById(input.id);
      if (!ev) throw new TRPCError({ code: "NOT_FOUND" });
      const track = await db.getTrackById(ev.trackId);
      const canUpdateEvent = ctx.user.role === "admin" || (track ? await db.isTrackMember(ctx.user.id, track.id) : false);
      if (!canUpdateEvent) throw new TRPCError({ code: "FORBIDDEN" });
      return db.updateEvent(input.id, {
        ...(input.name ? { name: input.name } : {}),
        ...(input.startsAt ? { startsAt: new Date(input.startsAt) } : {}),
        classes: input.classes,
        entryDetails: input.entryDetails,
        ...(input.status ? { status: input.status } : {}),
      });
    }),
  upcoming: publicProcedure.query(() => db.listUpcomingEvents(8)),
});

const resultRowInput = z.object({
  finishPos: z.number().int().optional().nullable(),
  carNumber: z.string().max(8).optional().nullable(),
  driverName: z.string().max(160).optional().nullable(),
  laps: z.number().int().optional().nullable(),
  points: z.number().int().optional().nullable(),
});

const resultsRouter = router({
  /** Track owner submits a race weekend's results for one class/session. */
  submit: protectedProcedure
    .input(
      z.object({
        trackId: z.number(),
        eventId: z.number().optional(),
        eventName: z.string().max(180).optional(),
        eventDate: z.number().optional(), // unix ms when creating a new event
        sessionName: z.string().min(1).max(160),
        classLabel: z.string().max(120).optional(),
        sessionType: z.enum(["practice", "qualifying", "heat", "feature", "other"]).default("feature"),
        rows: z.array(resultRowInput).min(1).max(200),
        // Optional: explicit driverId chosen by the owner for an uncertain row, keyed by row index.
        confirmedMatches: z.record(z.string(), z.number()).optional(),
        // When true, auto-create unclaimed cards for unmatched rows (default true).
        autoCreateMissing: z.boolean().default(true),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const track = await db.getTrackById(input.trackId);
      if (!track) throw new TRPCError({ code: "NOT_FOUND" });
      const canPost = ctx.user.role === "admin" || await db.isTrackMember(ctx.user.id, input.trackId);
      if (!canPost) throw new TRPCError({ code: "FORBIDDEN", message: "Only track members can post results" });

      // Resolve or create the event.
      let eventId = input.eventId;
      if (!eventId) {
        const ev = await db.createEvent({
          trackId: input.trackId,
          createdByUserId: ctx.user.id,
          name: input.eventName?.trim() || "Race Results",
          startsAt: new Date(input.eventDate ?? Date.now()),
          status: "completed",
        });
        eventId = ev!.id;
      }

      const sessionId = await db.createRaceSession({
        eventId,
        name: input.sessionName,
        classLabel: input.classLabel,
        sessionType: input.sessionType,
      });

      // Smart match each row: confident fuzzy match → link; owner-confirmed → link;
      // otherwise auto-create a lightweight unclaimed card so no result is orphaned.
      const matched: { driverId: number; finishPos: number | null; points: number | null }[] = [];
      const rows = [] as Parameters<typeof db.insertResults>[0];
      let matchedCount = 0;
      let autoCreatedCount = 0;
      const confirmed = input.confirmedMatches ?? {};
      for (let i = 0; i < input.rows.length; i++) {
        const r = input.rows[i];
        let driverId: number | null = null;
        let driverName = r.driverName ?? null;
        let carNumber = r.carNumber ?? null;

        // 1) Owner explicitly confirmed a driver for this row.
        if (confirmed[String(i)]) {
          driverId = confirmed[String(i)];
        } else {
          // 2) Fuzzy auto-match; accept only confident (likely/exact) matches automatically.
          const ranked = await db.rankDriverMatches({ name: r.driverName, carNumber: r.carNumber });
          if (ranked.length > 0 && ranked[0].score >= 0.72) {
            driverId = ranked[0].driver.id;
          }
        }

        // 3) Still unmatched + has a name → auto-create a lightweight unclaimed card.
        if (!driverId && input.autoCreateMissing && (driverName || carNumber)) {
          const created = await db.createAutoDriver(driverName || `#${carNumber}`, carNumber, input.trackId);
          if (created) { driverId = created.id; autoCreatedCount += 1; }
        }

        if (driverId) {
          matchedCount += 1;
          const d = await db.getDriverById(driverId);
          driverName = driverName ?? d?.name ?? null;
          carNumber = carNumber ?? d?.carNumber ?? null;
          matched.push({ driverId, finishPos: r.finishPos ?? null, points: r.points ?? null });
        }
        rows.push({
          sessionId,
          driverId,
          driverName,
          carNumber,
          finishPos: r.finishPos ?? null,
          laps: r.laps ?? null,
          points: r.points ?? null,
        });
      }
      await db.insertResults(rows);

      // Update connected driver stats + auto-award badges (only for feature sessions).
      const isFeature = input.sessionType === "feature";
      for (const m of matched) {
        const before = await db.getDriverById(m.driverId);
        const isWin = m.finishPos === 1;
        const isPodium = m.finishPos !== null && m.finishPos <= 3;
        await db.incrementDriverStats(m.driverId, {
          starts: 1,
          wins: isWin ? 1 : 0,
          podiums: isPodium ? 1 : 0,
          points: m.points ?? 0,
        });
        if (isWin && before) {
          // First Win badge if they had 0 wins before.
          if (before.wins === 0) {
            await db.awardBadge({ driverId: m.driverId, badgeKey: "first_win", tier: "gold", note: "Auto-awarded" });
          }
          if (isFeature) {
            await db.awardBadge({ driverId: m.driverId, badgeKey: "feature_winner", tier: "gold", note: "Auto-awarded" });
          }
        }
      }

      // Notify followers + feed activity (fire-and-forget, non-blocking on errors).
      try {
        await db.notifyFollowers("track", input.trackId, {
          type: "result_posted",
          title: `${track.name} posted results`,
          body: `${input.sessionName}${input.classLabel ? " · " + input.classLabel : ""}`,
          link: `/track/${track.slug}`,
        });
        const winner = input.rows.find((r) => r.finishPos === 1);
        await db.createActivity({
          type: "result",
          trackId: input.trackId,
          title: `${track.name} — ${input.sessionName}${input.classLabel ? " (" + input.classLabel + ")" : ""}`,
          body: winner ? `Winner: #${winner.carNumber ?? ""} ${winner.driverName ?? ""}`.trim() : undefined,
          link: `/track/${track.slug}`,
        });
        // Notify matched drivers individually + trophy/badge feed.
        for (const m of matched) {
          const d = await db.getDriverById(m.driverId);
          if (d && d.userId > 0) {
            await db.createNotification({
              userId: d.userId,
              type: "result_posted",
              title: `Your result is in at ${track.name}`,
              body: `${input.sessionName}: P${m.finishPos ?? "-"}`,
              link: `/driver/${d.slug}`,
            });
          }
          if (m.finishPos === 1 && d) {
            await db.createActivity({
              type: "result",
              actorDriverId: d.id,
              trackId: input.trackId,
              title: `${d.name} won ${input.sessionName} at ${track.name}! 🏁`,
              link: `/driver/${d.slug}`,
            });
          }
        }
      } catch (e) {
        console.error("[results.submit] notify/activity failed:", e);
      }

      return { ok: true, total: input.rows.length, matched: matchedCount, autoCreated: autoCreatedCount, sessionId, eventId };
    }),
  /** Preview fuzzy matches for a set of rows before committing (X of Y matched + candidates). */
  matchPreview: protectedProcedure
    .input(z.object({ trackId: z.number(), rows: z.array(resultRowInput).min(1).max(200) }))
    .mutation(async ({ ctx, input }) => {
      const canPost = ctx.user.role === "admin" || await db.isTrackMember(ctx.user.id, input.trackId);
      if (!canPost) throw new TRPCError({ code: "FORBIDDEN" });
      const { confidenceFromScore } = await import("@shared/turn4");
      const out = [] as Array<{
        index: number;
        driverName: string | null;
        carNumber: string | null;
        confidence: string;
        bestDriverId: number | null;
        candidates: { driverId: number; name: string; carNumber: string | null; score: number }[];
      }>;
      let confident = 0;
      for (let i = 0; i < input.rows.length; i++) {
        const r = input.rows[i];
        const ranked = await db.rankDriverMatches({ name: r.driverName, carNumber: r.carNumber });
        const top = ranked[0];
        const confidence = top ? confidenceFromScore(top.score) : "none";
        if (confidence === "exact" || confidence === "likely") confident += 1;
        out.push({
          index: i,
          driverName: r.driverName ?? null,
          carNumber: r.carNumber ?? null,
          confidence,
          bestDriverId: confidence === "exact" || confidence === "likely" ? top.driver.id : null,
          candidates: ranked.slice(0, 4).map((m) => ({ driverId: m.driver.id, name: m.driver.name, carNumber: m.driver.carNumber, score: Math.round(m.score * 100) / 100 })),
        });
      }
      return { total: input.rows.length, confident, rows: out };
    }),
  /** Start a LIVE session for an event (track owner). Marks event + session live. */
  goLive: protectedProcedure
    .input(
      z.object({
        trackId: z.number(),
        eventId: z.number().optional(),
        eventName: z.string().max(180).optional(),
        sessionName: z.string().min(1).max(160),
        classLabel: z.string().max(120).optional(),
        sessionType: z.enum(["practice", "qualifying", "heat", "feature", "other"]).default("feature"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const track = await db.getTrackById(input.trackId);
      if (!track) throw new TRPCError({ code: "NOT_FOUND" });
      const canLive = ctx.user.role === "admin" || await db.isTrackMember(ctx.user.id, input.trackId);
      if (!canLive) throw new TRPCError({ code: "FORBIDDEN" });
      let eventId = input.eventId;
      if (!eventId) {
        const ev = await db.createEvent({
          trackId: input.trackId,
          createdByUserId: ctx.user.id,
          name: input.eventName?.trim() || "Live Race Night",
          startsAt: new Date(),
          status: "live",
        });
        eventId = ev!.id;
      } else {
        await db.setEventStatus(eventId, "live");
      }
      const sessionId = await db.createRaceSession({
        eventId,
        name: input.sessionName,
        classLabel: input.classLabel,
        sessionType: input.sessionType,
      });
      await db.setSessionStatus(sessionId, "live");
      // Notify followers a race night is live.
      try {
        await db.notifyFollowers("track", input.trackId, {
          type: "live_results",
          title: `🔴 ${track.name} is LIVE`,
          body: `${input.sessionName} is underway — follow along!`,
          link: `/track/${track.slug}`,
        });
      } catch (e) {
        console.error("[goLive] notify failed:", e);
      }
      return { eventId, sessionId };
    }),
  /** Mark a live session official and the event completed. */
  endLive: protectedProcedure
    .input(z.object({ sessionId: z.number(), eventId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const session = await db.getRaceSessionById(input.sessionId);
      if (!session) throw new TRPCError({ code: "NOT_FOUND" });
      const ev = await db.getEventById(input.eventId);
      const track = ev ? await db.getTrackById(ev.trackId) : undefined;
      const canEnd = ctx.user.role === "admin" || (track ? await db.isTrackMember(ctx.user.id, track.id) : false);
      if (!track || !canEnd) throw new TRPCError({ code: "FORBIDDEN" });
      await db.setSessionStatus(input.sessionId, "official");
      await db.setEventStatus(input.eventId, "completed");
      return { ok: true };
    }),
  liveEvents: publicProcedure.query(() => db.listLiveEvents()),
  byTrack: publicProcedure.input(z.object({ trackId: z.number() })).query(({ input }) => db.listResultsForTrack(input.trackId)),
  byDriver: publicProcedure.input(z.object({ driverId: z.number() })).query(({ input }) => db.listResultsForDriver(input.driverId)),

  /** A logged-in driver self-claims an unclaimed/auto driver's results at a track. */
  claim: protectedProcedure
    .input(z.object({ trackId: z.number(), sourceDriverId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const myDriver = await db.getDriverByUserId(ctx.user.id);
      if (!myDriver) throw new TRPCError({ code: "BAD_REQUEST", message: "Build your driver card first, then claim." });
      const source = await db.getDriverById(input.sourceDriverId);
      if (!source) throw new TRPCError({ code: "NOT_FOUND" });
      if (source.claimed && source.userId > 0) throw new TRPCError({ code: "BAD_REQUEST", message: "That profile is already claimed." });
      const track = await db.getTrackById(input.trackId);
      if (!track) throw new TRPCError({ code: "NOT_FOUND" });

      const claimId = await db.createResultClaim({
        driverId: myDriver.id,
        userId: ctx.user.id,
        trackId: input.trackId,
        sourceDriverId: input.sourceDriverId,
        claimName: source.name,
        claimCarNumber: source.carNumber,
        status: track.autoTrustClaims ? "approved" : "pending",
      });

      if (track.autoTrustClaims) {
        if (claimId) await db.finalizeResultClaim(claimId);
        return { status: "approved" as const };
      }
      // Notify track owner of pending approval.
      try {
        if (track.ownerUserId) {
          await db.createNotification({
            userId: track.ownerUserId,
            type: "result_posted",
            title: "Driver claim needs approval",
            body: `${myDriver.name} is claiming results for ${source.name} (#${source.carNumber ?? "?"})`,
            link: `/track/${track.slug}`,
          });
        }
      } catch (e) { console.error("[claim] notify failed", e); }
      return { status: "pending" as const };
    }),
  /** Track owner: list pending claims awaiting approval. */
  pendingClaims: protectedProcedure
    .input(z.object({ trackId: z.number() }))
    .query(async ({ ctx, input }) => {
      const canSee = ctx.user.role === "admin" || await db.isTrackMember(ctx.user.id, input.trackId);
      if (!canSee) throw new TRPCError({ code: "FORBIDDEN" });
      return db.listPendingClaimsForTrack(input.trackId);
    }),
  /** Track owner approves or rejects a pending claim. */
  resolveClaim: protectedProcedure
    .input(z.object({ claimId: z.number(), approve: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const claim = await db.getResultClaimById(input.claimId);
      if (!claim) throw new TRPCError({ code: "NOT_FOUND" });
      const canResolve = ctx.user.role === "admin" || await db.isTrackMember(ctx.user.id, claim.trackId);
      if (!canResolve) throw new TRPCError({ code: "FORBIDDEN" });
      await db.setResultClaimStatus(input.claimId, input.approve ? "approved" : "rejected");
      if (input.approve) {
        await db.finalizeResultClaim(input.claimId);
        // Notify the claimant.
        try {
          await db.createNotification({
            userId: claim.userId,
            type: "result_posted",
            title: "Your results claim was approved! 🏁",
            body: `Results for ${claim.claimName ?? "your car"} are now on your profile.`,
            link: `/dashboard`,
          });
        } catch (e) { console.error("[resolveClaim] notify failed", e); }
      }
      return { ok: true };
    }),
  /** Reassign a single result row to a different driver (track member or admin). */
  reassign: protectedProcedure
    .input(z.object({ resultId: z.number(), driverId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const trackId = await db.getTrackIdForResult(input.resultId);
      if (!trackId) throw new TRPCError({ code: "NOT_FOUND", message: "Result not found" });
      const canEdit = ctx.user.role === "admin" || await db.isTrackMember(ctx.user.id, trackId);
      if (!canEdit) throw new TRPCError({ code: "FORBIDDEN", message: "Only track members can reassign results" });
      return db.reassignResult(input.resultId, input.driverId);
    }),
  /** Toggle a track's auto-trust setting (instant claims, no approval). */
  setAutoTrust: protectedProcedure
    .input(z.object({ trackId: z.number(), autoTrust: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const track = await db.getTrackById(input.trackId);
      if (!track) throw new TRPCError({ code: "NOT_FOUND" });
      if (track.ownerUserId !== ctx.user.id && ctx.user.role !== "admin")
        throw new TRPCError({ code: "FORBIDDEN", message: "Only the track owner can change this." });
      await db.updateTrack(input.trackId, { autoTrustClaims: input.autoTrust });
      return { ok: true };
    }),
});

const trophiesRouter = router({
  listByTrack: publicProcedure.input(z.object({ trackId: z.number() })).query(({ input }) => db.listTrophiesByTrack(input.trackId)),
  create: protectedProcedure
    .input(
      z.object({
        trackId: z.number(),
        name: z.string().min(1).max(120),
        description: z.string().max(300).optional(),
        tier: z.enum(["gold", "silver", "bronze", "special"]),
        color: z.string().max(16),
        icon: z.enum(["trophy", "flag", "star", "medal", "crown", "bolt", "wheel", "fire"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const track = await db.getTrackById(input.trackId);
      if (!track) throw new TRPCError({ code: "NOT_FOUND" });
      const canTrophy = ctx.user.role === "admin" || await db.isTrackMember(ctx.user.id, input.trackId);
      if (!canTrophy) throw new TRPCError({ code: "FORBIDDEN" });
      return db.createCustomTrophy({
        trackId: input.trackId,
        createdByUserId: ctx.user.id,
        name: input.name,
        description: input.description,
        tier: input.tier,
        color: input.color,
        icon: input.icon,
      });
    }),
  award: protectedProcedure
    .input(z.object({ trophyId: z.number(), driverId: z.number(), eventId: z.number().optional(), note: z.string().max(240).optional() }))
    .mutation(async ({ ctx, input }) => {
      const trophy = await db.getCustomTrophyById(input.trophyId);
      if (!trophy) throw new TRPCError({ code: "NOT_FOUND" });
      const track = await db.getTrackById(trophy.trackId);
      const canAward = ctx.user.role === "admin" || (track ? await db.isTrackMember(ctx.user.id, track.id) : false);
      if (!canAward) throw new TRPCError({ code: "FORBIDDEN" });
      await db.awardTrophy({
        trophyId: input.trophyId,
        driverId: input.driverId,
        eventId: input.eventId,
        awardedByUserId: ctx.user.id,
        note: input.note,
      });
      try {
        const driver = await db.getDriverById(input.driverId);
        if (driver) {
          if (driver.userId > 0) {
            await db.createNotification({
              userId: driver.userId,
              type: "trophy_earned",
              title: `You earned a trophy: ${trophy.name}`,
              body: input.note ?? `Awarded by ${track?.name ?? "a track"}`,
              link: `/driver/${driver.slug}`,
            });
          }
          await db.createActivity({
            type: "trophy",
            actorDriverId: driver.id,
            trackId: trophy.trackId,
            title: `${driver.name} earned the ${trophy.name} trophy! 🏆`,
            link: `/driver/${driver.slug}`,
          });
        }
      } catch (e) {
        console.error("[trophies.award] notify failed:", e);
      }
      return { ok: true };
    }),
});

const badgesRouter = router({
  award: protectedProcedure
    .input(
      z.object({
        driverId: z.number(),
        badgeKey: z.enum(["first_win", "feature_winner", "backyard_champ", "podium_streak", "fast_lap", "rookie_of_the_year"]),
        tier: z.enum(["gold", "silver", "bronze", "special"]).default("gold"),
        note: z.string().max(240).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Track owners and admins can award standard badges.
      if (ctx.user.turn4Role !== "track_owner" && ctx.user.role !== "admin")
        throw new TRPCError({ code: "FORBIDDEN", message: "Only track owners can award badges" });
      await db.awardBadge({
        driverId: input.driverId,
        badgeKey: input.badgeKey,
        tier: input.tier,
        note: input.note,
        awardedByUserId: ctx.user.id,
      });
      try {
        const driver = await db.getDriverById(input.driverId);
        if (driver?.userId && driver.userId > 0) {
          await db.createNotification({
            userId: driver.userId,
            type: "badge_earned",
            title: "You earned a new badge!",
            body: input.note ?? undefined,
            link: `/driver/${driver.slug}`,
          });
        }
      } catch (e) {
        console.error("[badges.award] notify failed:", e);
      }
      return { ok: true };
    }),
});

const followsRouter = router({
  toggle: protectedProcedure
    .input(z.object({ targetType: z.enum(["driver", "track"]), targetId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const result = await db.toggleFollow(ctx.user.id, input.targetType, input.targetId);
      // Notify the driver when someone new follows them.
      if (result.following && input.targetType === "driver") {
        try {
          const driver = await db.getDriverById(input.targetId);
          if (driver && driver.userId > 0 && driver.userId !== ctx.user.id) {
            const follower = await db.getUserById(ctx.user.id);
            await db.createNotification({
              userId: driver.userId,
              type: "new_follower",
              title: "You have a new follower",
              body: `${follower?.displayName ?? follower?.name ?? "Someone"} is now following you.`,
              link: `/driver/${driver.slug}`,
            });
          }
        } catch (e) {
          console.error("[follows.toggle] notify failed:", e);
        }
      }
      return result;
    }),
});

const feedRouter = router({
  list: publicProcedure.query(async ({ ctx }) => {
    const rows = await db.listPosts(40);
    const ids = rows.map((p) => p.id);
    const authorIds = Array.from(new Set(rows.map((p) => p.authorUserId)));
    const trackIds = Array.from(new Set(rows.map((p) => p.trackId).filter(Boolean) as number[]));
    const [authors, tracksList, reactions, commentCounts] = await Promise.all([
      db.getUsersByIds(authorIds),
      db.getTracksByIds(trackIds),
      db.listReactionsForPosts(ids),
      db.countCommentsForPosts(ids),
    ]);
    const authorMap = new Map(authors.map((a) => [a.id, a]));
    const trackMap = new Map(tracksList.map((t) => [t.id, t]));
    const commentMap = new Map(commentCounts.map((c) => [c.postId, Number(c.c)]));
    return rows.map((p) => {
      const postReactions = reactions.filter((r) => r.postId === p.id);
      const counts = { checkered: 0, trophy: 0, fire: 0 } as Record<string, number>;
      const mine = { checkered: false, trophy: false, fire: false } as Record<string, boolean>;
      for (const r of postReactions) {
        counts[r.type] += 1;
        if (ctx.user && r.userId === ctx.user.id) mine[r.type] = true;
      }
      const author = authorMap.get(p.authorUserId);
      return {
        post: p,
        authorName: author?.displayName ?? author?.name ?? "Racer",
        authorAvatar: author?.avatarKey ?? null,
        authorRole: author?.turn4Role ?? null,
        trackName: p.trackId ? trackMap.get(p.trackId)?.name ?? null : null,
        reactionCounts: counts,
        myReactions: mine,
        commentCount: commentMap.get(p.id) ?? 0,
      };
    });
  }),
  create: protectedProcedure
    .input(z.object({ body: z.string().max(2000).optional(), image: base64ImageInput, trackId: z.number().optional() }))
    .mutation(async ({ ctx, input }) => {
      if (!input.body?.trim() && !input.image?.dataUrl)
        throw new TRPCError({ code: "BAD_REQUEST", message: "Say something or add a photo" });
      const imageKey = await maybeUploadDataUrl(input.image);
      const id = await db.createPost({
        authorUserId: ctx.user.id,
        body: input.body?.trim() || null,
        imageKey: imageKey ?? null,
        trackId: input.trackId ?? null,
      });
      return { id };
    }),
  delete: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ ctx, input }) => {
    const post = await db.getPostById(input.id);
    if (!post) throw new TRPCError({ code: "NOT_FOUND" });
    if (post.authorUserId !== ctx.user.id && ctx.user.role !== "admin")
      throw new TRPCError({ code: "FORBIDDEN" });
    await db.deletePost(input.id);
    return { ok: true };
  }),
  react: protectedProcedure
    .input(z.object({ postId: z.number(), type: z.enum(["checkered", "trophy", "fire"]) }))
    .mutation(({ ctx, input }) => db.toggleReaction(input.postId, ctx.user.id, input.type)),
  comments: publicProcedure.input(z.object({ postId: z.number() })).query(async ({ input }) => {
    const rows = await db.listComments(input.postId);
    const users = await db.getUsersByIds(Array.from(new Set(rows.map((c) => c.userId))));
    const map = new Map(users.map((u) => [u.id, u]));
    return rows.map((c) => ({
      comment: c,
      authorName: map.get(c.userId)?.displayName ?? map.get(c.userId)?.name ?? "Racer",
      authorAvatar: map.get(c.userId)?.avatarKey ?? null,
    }));
  }),
  addComment: protectedProcedure
    .input(z.object({ postId: z.number(), body: z.string().min(1).max(1000) }))
    .mutation(async ({ ctx, input }) => {
      await db.addComment({ postId: input.postId, userId: ctx.user.id, body: input.body.trim() });
      return { ok: true };
    }),
});

const searchRouter = router({
  query: publicProcedure
    .input(
      z.object({
        q: z.string().max(80).default(""),
        state: z.string().optional(),
        classLabel: z.string().optional(),
      }),
    )
    .query(({ input }) => {
      // Require at least a query or one filter to avoid dumping the whole DB.
      if (!input.q.trim() && !input.state && !input.classLabel) {
        return { tracks: [], drivers: [] };
      }
      return db.searchTracksAndDrivers(input.q, { state: input.state, classLabel: input.classLabel });
    }),
  options: publicProcedure.query(() => db.getFilterOptions()),
});

const notificationsRouter = router({
  list: protectedProcedure.query(({ ctx }) => db.listNotifications(ctx.user.id)),
  unreadCount: protectedProcedure.query(({ ctx }) => db.countUnreadNotifications(ctx.user.id)),
  markRead: protectedProcedure.mutation(async ({ ctx }) => {
    await db.markNotificationsRead(ctx.user.id);
    return { ok: true };
  }),
});

const standingsRouter = router({
  byTrack: publicProcedure
    .input(z.object({ trackId: z.number(), classLabel: z.string().optional() }))
    .query(({ input }) => db.getStandings(input.trackId, input.classLabel)),
  classes: publicProcedure
    .input(z.object({ trackId: z.number() }))
    .query(({ input }) => db.getTrackClasses(input.trackId)),
});

const rsvpRouter = router({
  toggle: protectedProcedure
    .input(z.object({ eventId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const driver = await db.getDriverByUserId(ctx.user.id);
      return db.toggleRsvp(input.eventId, ctx.user.id, driver?.id ?? null);
    }),
  list: publicProcedure.input(z.object({ eventId: z.number() })).query(({ input }) => db.listRsvps(input.eventId)),
  mine: protectedProcedure.input(z.object({ eventId: z.number() })).query(({ ctx, input }) => db.isRsvped(input.eventId, ctx.user.id)),
});

const activityRouter = router({
  list: publicProcedure.query(() => db.listActivity(40)),
  // Personalized: activity only from drivers/tracks the user follows.
  following: protectedProcedure.query(async ({ ctx }) => {
    const items = await db.listFollowingActivity(ctx.user.id, 40);
    const driverIds = Array.from(new Set(items.map((a) => a.actorDriverId).filter(Boolean) as number[]));
    const trackIds = Array.from(new Set(items.map((a) => a.trackId).filter(Boolean) as number[]));
    const [drivers, tracksList] = await Promise.all([
      db.getDriversByIds(driverIds),
      db.getTracksByIds(trackIds),
    ]);
    const driverMap = new Map(drivers.map((d) => [d.id, d]));
    const trackMap = new Map(tracksList.map((t) => [t.id, t]));
    return items.map((a) => ({
      activity: a,
      driverName: a.actorDriverId ? driverMap.get(a.actorDriverId)?.name ?? null : null,
      driverAccent: a.actorDriverId ? driverMap.get(a.actorDriverId)?.accentColor ?? null : null,
      trackName: a.trackId ? trackMap.get(a.trackId)?.name ?? null : null,
    }));
  }),
  // Enriched activity with actor driver info for the feed.
  feed: publicProcedure.query(async () => {
    const items = await db.listActivity(40);
    const driverIds = Array.from(
      new Set(items.map((a) => a.actorDriverId).filter(Boolean) as number[]),
    );
    const trackIds = Array.from(new Set(items.map((a) => a.trackId).filter(Boolean) as number[]));
    const [drivers, tracksList] = await Promise.all([
      db.getDriversByIds(driverIds),
      db.getTracksByIds(trackIds),
    ]);
    const driverMap = new Map(drivers.map((d) => [d.id, d]));
    const trackMap = new Map(tracksList.map((t) => [t.id, t]));
    return items.map((a) => ({
      activity: a,
      driverName: a.actorDriverId ? driverMap.get(a.actorDriverId)?.name ?? null : null,
      driverAvatar: a.actorDriverId ? driverMap.get(a.actorDriverId)?.avatarKey ?? null : null,
      driverAccent: a.actorDriverId ? driverMap.get(a.actorDriverId)?.accentColor ?? null : null,
      trackName: a.trackId ? trackMap.get(a.trackId)?.name ?? null : null,
    }));
  }),
});

const statsRouter = router({
  network: publicProcedure.query(() => db.getNetworkStats()),
});

const adminRouter = router({
  stats: adminProcedure.query(() => db.getAdminStats()),
  users: adminProcedure.query(() => db.listAllUsers()),
  setUserRole: adminProcedure
    .input(z.object({ userId: z.number(), role: z.enum(["user", "admin"]) }))
    .mutation(async ({ input }) => {
      await db.setUserRole(input.userId, input.role);
      return { ok: true };
    }),
  deleteTrack: adminProcedure.input(z.object({ trackId: z.number() })).mutation(async ({ input }) => {
    await db.adminDeleteTrack(input.trackId);
    return { ok: true };
  }),
  updateDriver: adminProcedure
    .input(z.object({ driverId: z.number(), name: z.string().optional(), carNumber: z.string().optional(), hometown: z.string().optional() }))
    .mutation(async ({ input }) => {
      await db.adminUpdateDriver(input.driverId, {
        ...(input.name ? { name: input.name } : {}),
        ...(input.carNumber !== undefined ? { carNumber: input.carNumber } : {}),
        ...(input.hometown !== undefined ? { hometown: input.hometown } : {}),
      });
      return { ok: true };
    }),
  deleteDriver: adminProcedure.input(z.object({ driverId: z.number() })).mutation(async ({ input }) => {
    await db.adminDeleteDriver(input.driverId);
    return { ok: true };
  }),
  mergeDrivers: adminProcedure
    .input(z.object({ sourceId: z.number(), targetId: z.number() }))
    .mutation(async ({ input }) => {
      if (input.sourceId === input.targetId) throw new TRPCError({ code: "BAD_REQUEST", message: "Pick two different drivers" });
      await db.adminMergeDrivers(input.sourceId, input.targetId);
      return { ok: true };
    }),
  comments: adminProcedure.query(() => db.listRecentComments(60)),
  deleteComment: adminProcedure.input(z.object({ commentId: z.number() })).mutation(async ({ input }) => {
    await db.adminDeleteComment(input.commentId);
    return { ok: true };
  }),
  /** Backfill orphaned results at a track through the auto-match/auto-create system. */
  backfillResults: adminProcedure.input(z.object({ trackId: z.number() })).mutation(async ({ input }) => {
    return db.backfillTrackResults(input.trackId);
  }),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  profile: profileRouter,
  drivers: driversRouter,
  tracks: tracksRouter,
  events: eventsRouter,
  results: resultsRouter,
  trophies: trophiesRouter,
  badges: badgesRouter,
  follows: followsRouter,
  feed: feedRouter,
  search: searchRouter,
  stats: statsRouter,
  admin: adminRouter,
  notifications: notificationsRouter,
  standings: standingsRouter,
  rsvp: rsvpRouter,
  activity: activityRouter,
});

export type AppRouter = typeof appRouter;
