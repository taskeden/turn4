import { and, desc, eq, inArray, like, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import {
  activity,
  comments,
  customTrophies,
  driverBadges,
  driverPhotos,
  drivers,
  events,
  follows,
  notifications,
  rsvps,
  trackMembers,
  InsertComment,
  InsertCustomTrophy,
  InsertDriver,
  InsertDriverBadge,
  InsertDriverPhoto,
  InsertEvent,
  InsertPost,
  InsertTrack,
  InsertTrophyAward,
  InsertUser,
  Driver,
  posts,
  raceSessions,
  reactions,
  resultClaims,
  results,
  tracks,
  trophyAwards,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;
let _client: ReturnType<typeof postgres> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _client = postgres(process.env.DATABASE_URL, { ssl: "require" });
      _db = drizzle(_client);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db;
}

/* ----------------------------- Users / Auth ----------------------------- */

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    const emailIsAdmin = user.email ? ENV.adminEmails.includes(user.email.toLowerCase()) : false;
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId || emailIsAdmin) {
      values.role = "admin";
      updateSet.role = "admin";
    }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

    await db.insert(users).values(values).onConflictDoUpdate({ target: users.openId, set: updateSet });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await requireDb();
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result[0];
}

export async function updateUserProfile(
  userId: number,
  patch: Partial<Pick<InsertUser, "turn4Role" | "displayName" | "avatarKey" | "onboarded">>,
) {
  const db = await requireDb();
  await db.update(users).set(patch).where(eq(users.id, userId));
  return getUserById(userId);
}

export async function getUsersByIds(ids: number[]) {
  if (ids.length === 0) return [];
  const db = await requireDb();
  return db.select().from(users).where(inArray(users.id, ids));
}

/* ------------------------------- Tracks --------------------------------- */

export async function listTracks() {
  const db = await requireDb();
  return db.select().from(tracks).orderBy(desc(tracks.claimed), tracks.name);
}

export async function getTrackBySlug(slug: string) {
  const db = await requireDb();
  const r = await db.select().from(tracks).where(eq(tracks.slug, slug)).limit(1);
  return r[0];
}

export async function getTrackById(id: number) {
  const db = await requireDb();
  const r = await db.select().from(tracks).where(eq(tracks.id, id)).limit(1);
  return r[0];
}

export async function getTracksByIds(ids: number[]) {
  if (ids.length === 0) return [];
  const db = await requireDb();
  return db.select().from(tracks).where(inArray(tracks.id, ids));
}

export async function createTrack(data: InsertTrack) {
  const db = await requireDb();
  const r = await db.insert(tracks).values(data).returning({ id: sql`id` as any });
  return getTrackById(r[0].id);
}

export async function updateTrack(id: number, patch: Partial<InsertTrack>) {
  const db = await requireDb();
  await db.update(tracks).set(patch).where(eq(tracks.id, id));
  return getTrackById(id);
}

export async function listTracksByOwner(ownerUserId: number) {
  const db = await requireDb();
  return db.select().from(tracks).where(eq(tracks.ownerUserId, ownerUserId)).orderBy(tracks.name);
}

/** All tracks a user has access to (owns OR is a member of). */
export async function listTracksForUser(userId: number) {
  const db = await requireDb();
  // Tracks they own directly
  const owned = await db.select().from(tracks).where(eq(tracks.ownerUserId, userId));
  // Tracks they're a member of
  const memberships = await db
    .select({ track: tracks })
    .from(trackMembers)
    .innerJoin(tracks, eq(trackMembers.trackId, tracks.id))
    .where(and(eq(trackMembers.userId, userId), eq(trackMembers.status, "active")));
  const memberTracks = memberships.map((m) => m.track);
  // Deduplicate
  const seen = new Set(owned.map((t) => t.id));
  return [...owned, ...memberTracks.filter((t) => !seen.has(t.id))];
}

/** Check if a user has any access to a track (owner or active member). */
export async function isTrackMember(userId: number, trackId: number): Promise<boolean> {
  const db = await requireDb();
  const track = await getTrackById(trackId);
  if (track?.ownerUserId === userId) return true;
  const r = await db
    .select()
    .from(trackMembers)
    .where(and(eq(trackMembers.trackId, trackId), eq(trackMembers.userId, userId), eq(trackMembers.status, "active")))
    .limit(1);
  return r.length > 0;
}

export async function listTrackMembers(trackId: number) {
  const db = await requireDb();
  return db
    .select({ member: trackMembers, user: users })
    .from(trackMembers)
    .leftJoin(users, eq(trackMembers.userId, users.id))
    .where(eq(trackMembers.trackId, trackId))
    .orderBy(trackMembers.createdAt);
}

export async function inviteTrackMember(data: {
  trackId: number;
  inviteEmail: string;
  role: "owner" | "promoter" | "staff";
}) {
  const db = await requireDb();
  // Check if already a member by email
  const existing = await db
    .select()
    .from(trackMembers)
    .where(and(eq(trackMembers.trackId, data.trackId), eq(trackMembers.inviteEmail, data.inviteEmail)))
    .limit(1);
  if (existing.length > 0) return existing[0];
  const r = await db.insert(trackMembers).values({
    trackId: data.trackId,
    inviteEmail: data.inviteEmail,
    role: data.role,
    status: "pending",
  }).returning({ id: sql`id` as any });
  return r[0];
}

export async function removeTrackMember(memberId: number) {
  const db = await requireDb();
  await db.delete(trackMembers).where(eq(trackMembers.id, memberId));
}

/** Auto-accept pending track invites for a user by email. */
export async function acceptPendingTrackInvites(userId: number, email: string): Promise<number> {
  const db = await requireDb();
  const pending = await db
    .select()
    .from(trackMembers)
    .where(and(eq(trackMembers.inviteEmail, email), eq(trackMembers.status, "pending")));
  if (pending.length === 0) return 0;
  for (const m of pending) {
    await db
      .update(trackMembers)
      .set({ userId, status: "active" })
      .where(eq(trackMembers.id, m.id));
  }
  return pending.length;
}

/** Find tracks pre-assigned to an email that haven't been linked to a user yet. */
export async function findUnlinkedTracksByEmail(email: string) {
  const db = await requireDb();
  return db
    .select()
    .from(tracks)
    .where(and(eq(tracks.ownerEmail, email), sql`${tracks.ownerUserId} IS NULL`))
    .limit(10);
}

/** Auto-link a user to any tracks pre-assigned to their email. */
export async function autoLinkTracksByEmail(userId: number, email: string): Promise<number> {
  const unlinked = await findUnlinkedTracksByEmail(email);
  if (unlinked.length === 0) return 0;
  const db = await requireDb();
  for (const track of unlinked) {
    await db
      .update(tracks)
      .set({ ownerUserId: userId, claimed: true })
      .where(eq(tracks.id, track.id));
  }
  return unlinked.length;
}

/* ------------------------------- Drivers -------------------------------- */

export async function listDrivers() {
  const db = await requireDb();
  return db.select().from(drivers).orderBy(desc(drivers.wins), drivers.name);
}

export async function getDriverBySlug(slug: string) {
  const db = await requireDb();
  const r = await db.select().from(drivers).where(eq(drivers.slug, slug)).limit(1);
  return r[0];
}

export async function getDriverById(id: number) {
  const db = await requireDb();
  const r = await db.select().from(drivers).where(eq(drivers.id, id)).limit(1);
  return r[0];
}

export async function getDriverByUserId(userId: number) {
  const db = await requireDb();
  const r = await db.select().from(drivers).where(eq(drivers.userId, userId)).limit(1);
  return r[0];
}

export async function getDriversByIds(ids: number[]) {
  if (ids.length === 0) return [];
  const db = await requireDb();
  return db.select().from(drivers).where(inArray(drivers.id, ids));
}

export async function createDriver(data: InsertDriver) {
  const db = await requireDb();
  const r = await db.insert(drivers).values(data).returning({ id: sql`id` as any });
  return getDriverById(r[0].id);
}

export async function updateDriver(id: number, patch: Partial<InsertDriver>) {
  const db = await requireDb();
  await db.update(drivers).set(patch).where(eq(drivers.id, id));
  return getDriverById(id);
}

export async function listDriversByHomeTrack(trackId: number) {
  const db = await requireDb();
  return db.select().from(drivers).where(eq(drivers.homeTrackId, trackId)).orderBy(desc(drivers.wins));
}

export async function listUnclaimedDrivers() {
  const db = await requireDb();
  return db.select().from(drivers).where(eq(drivers.claimed, false)).orderBy(desc(drivers.wins));
}

/** Best-effort match of a result row to an existing driver by car number then name. */
export async function findDriverForResult(carNumber?: string | null, name?: string | null) {
  const db = await requireDb();
  if (carNumber) {
    const byNum = await db.select().from(drivers).where(eq(drivers.carNumber, carNumber)).limit(1);
    if (byNum.length > 0) return byNum[0];
  }
  if (name) {
    const byName = await db.select().from(drivers).where(eq(drivers.name, name)).limit(1);
    if (byName.length > 0) return byName[0];
  }
  return undefined;
}

/** Fuzzy-match a result row against all drivers, returning ranked candidates. */
export async function rankDriverMatches(
  row: { name?: string | null; carNumber?: string | null },
): Promise<{ driver: Driver; score: number }[]> {
  const all = await listDrivers();
  const { scoreDriverMatch } = await import("@shared/turn4");
  return all
    .map((d) => ({ driver: d, score: scoreDriverMatch(row, { name: d.name, carNumber: d.carNumber }) }))
    .filter((m) => m.score > 0.4)
    .sort((a, b) => b.score - a.score);
}

/** Create a lightweight, auto-generated unclaimed driver card from a result row. */
export async function createAutoDriver(name: string, carNumber: string | null, homeTrackId?: number | null) {
  const { slugify } = await import("@shared/turn4");
  const base = slugify(name) || `driver-${carNumber ?? "x"}`;
  let slug = base;
  let n = 1;
  while (await getDriverBySlug(slug)) {
    slug = `${base}-${n++}`;
  }
  // Auto drivers use a negative placeholder userId (unique) until claimed.
  const placeholderUserId = -Math.floor(Date.now() % 1_000_000) - Math.floor(Math.random() * 1000);
  return createDriver({
    userId: placeholderUserId,
    name,
    slug,
    carNumber: carNumber ?? null,
    homeTrackId: homeTrackId ?? null,
    claimed: false,
    autoCreated: true,
  });
}

/* --------------------------- Result claims ------------------------------ */

export async function createResultClaim(data: {
  driverId: number;
  userId: number;
  trackId: number;
  sourceDriverId?: number | null;
  claimName?: string | null;
  claimCarNumber?: string | null;
  status?: "pending" | "approved" | "rejected";
}) {
  const db = await requireDb();
  const r = await db.insert(resultClaims).values({
    driverId: data.driverId,
    userId: data.userId,
    trackId: data.trackId,
    sourceDriverId: data.sourceDriverId ?? null,
    claimName: data.claimName ?? null,
    claimCarNumber: data.claimCarNumber ?? null,
    status: data.status ?? "pending",
  }).returning({ id: sql`id` as any });
  return r[0]?.id;
}

export async function listPendingClaimsForTrack(trackId: number) {
  const db = await requireDb();
  return db
    .select({ claim: resultClaims, driver: drivers })
    .from(resultClaims)
    .leftJoin(drivers, eq(resultClaims.driverId, drivers.id))
    .where(and(eq(resultClaims.trackId, trackId), eq(resultClaims.status, "pending")))
    .orderBy(desc(resultClaims.createdAt));
}

export async function getResultClaimById(id: number) {
  const db = await requireDb();
  const r = await db.select().from(resultClaims).where(eq(resultClaims.id, id)).limit(1);
  return r[0];
}

export async function setResultClaimStatus(id: number, status: "approved" | "rejected") {
  const db = await requireDb();
  await db.update(resultClaims).set({ status }).where(eq(resultClaims.id, id));
}

/**
 * Finalize a claim: relink all matching results at the track from the source/auto driver
 * to the claimant's driver, recompute both drivers' stats, then delete the now-empty auto driver.
 */
export async function finalizeResultClaim(claimId: number) {
  const db = await requireDb();
  const claim = await getResultClaimById(claimId);
  if (!claim) return;
  const targetDriverId = claim.driverId;
  const sourceDriverId = claim.sourceDriverId;

  // Relink result rows: prefer source driver id; else match by name/car at the track.
  const sessionRows = await db
    .select({ id: results.id, sessionId: results.sessionId, driverId: results.driverId, driverName: results.driverName, carNumber: results.carNumber })
    .from(results)
    .innerJoin(raceSessions, eq(results.sessionId, raceSessions.id))
    .innerJoin(events, eq(raceSessions.eventId, events.id))
    .where(eq(events.trackId, claim.trackId));

  const { normalizeName, normalizeCarNumber } = await import("@shared/turn4");
  const cn = normalizeName(claim.claimName);
  const cc = normalizeCarNumber(claim.claimCarNumber);
  for (const r of sessionRows) {
    const matchBySource = sourceDriverId && r.driverId === sourceDriverId;
    const matchByText = !r.driverId || (normalizeName(r.driverName) === cn && (!cc || normalizeCarNumber(r.carNumber) === cc));
    if (matchBySource || (matchByText && cn && normalizeName(r.driverName) === cn)) {
      await db.update(results).set({ driverId: targetDriverId }).where(eq(results.id, r.id));
    }
  }

  // Recompute stats for the target driver from its linked results (feature sessions only count wins/podiums).
  await recomputeDriverStats(targetDriverId);

  // If the source was an auto-created card, remove it (its results are now moved).
  if (sourceDriverId && sourceDriverId !== targetDriverId) {
    const src = await getDriverById(sourceDriverId);
    if (src?.autoCreated) {
      await db.delete(drivers).where(eq(drivers.id, sourceDriverId));
    } else {
      await recomputeDriverStats(sourceDriverId);
    }
  }
}

/**
 * Backfill orphaned (unlinked) result rows for a track: fuzzy-match to existing drivers
 * where confident, else auto-create a lightweight unclaimed card. Returns counts.
 */
export async function backfillTrackResults(trackId: number) {
  const db = await requireDb();
  const orphans = await db
    .select({ id: results.id, driverName: results.driverName, carNumber: results.carNumber })
    .from(results)
    .innerJoin(raceSessions, eq(results.sessionId, raceSessions.id))
    .innerJoin(events, eq(raceSessions.eventId, events.id))
    .where(and(eq(events.trackId, trackId), sql`${results.driverId} IS NULL`));

  let linked = 0;
  let created = 0;
  for (const o of orphans) {
    let driverId: number | null = null;
    const ranked = await rankDriverMatches({ name: o.driverName, carNumber: o.carNumber });
    if (ranked.length > 0 && ranked[0].score >= 0.72) {
      driverId = ranked[0].driver.id;
      linked += 1;
    }
    if (!driverId && (o.driverName || o.carNumber)) {
      const made = await createAutoDriver(o.driverName || `#${o.carNumber}`, o.carNumber, trackId);
      if (made) { driverId = made.id; created += 1; }
    }
    if (driverId) {
      await db.update(results).set({ driverId }).where(eq(results.id, o.id));
    }
  }

  // Recompute stats for all drivers with results at the track.
  const affected = await db
    .selectDistinct({ driverId: results.driverId })
    .from(results)
    .innerJoin(raceSessions, eq(results.sessionId, raceSessions.id))
    .innerJoin(events, eq(raceSessions.eventId, events.id))
    .where(and(eq(events.trackId, trackId), sql`${results.driverId} IS NOT NULL`));
  for (const a of affected) {
    if (a.driverId) await recomputeDriverStats(a.driverId);
  }
  return { processed: orphans.length, linked, created, recomputed: affected.length };
}

/** Get the trackId a result belongs to (via session -> event). */
export async function getTrackIdForResult(resultId: number): Promise<number | null> {
  const db = await requireDb();
  const r = await db
    .select({ trackId: events.trackId })
    .from(results)
    .innerJoin(raceSessions, eq(results.sessionId, raceSessions.id))
    .innerJoin(events, eq(raceSessions.eventId, events.id))
    .where(eq(results.id, resultId))
    .limit(1);
  return r[0]?.trackId ?? null;
}

/** Reassign a single result row to a different driver; recompute both drivers' stats. */
export async function reassignResult(resultId: number, newDriverId: number) {
  const db = await requireDb();
  const existing = await db.select().from(results).where(eq(results.id, resultId)).limit(1);
  if (existing.length === 0) throw new Error("Result not found");
  const oldDriverId = existing[0].driverId;
  const newDriver = await getDriverById(newDriverId);
  if (!newDriver) throw new Error("Target driver not found");

  await db
    .update(results)
    .set({ driverId: newDriverId, driverName: newDriver.name, carNumber: existing[0].carNumber ?? newDriver.carNumber })
    .where(eq(results.id, resultId));

  if (oldDriverId && oldDriverId !== newDriverId) await recomputeDriverStats(oldDriverId);
  await recomputeDriverStats(newDriverId);
  return { oldDriverId, newDriverId };
}

/** Recompute a driver's aggregate stats from their linked result rows. */
export async function recomputeDriverStats(driverId: number) {
  const db = await requireDb();
  const rows = await db
    .select({ finishPos: results.finishPos, points: results.points })
    .from(results)
    .where(eq(results.driverId, driverId));
  let wins = 0, podiums = 0, starts = 0, points = 0;
  for (const r of rows) {
    starts += 1;
    points += r.points ?? 0;
    if (r.finishPos === 1) wins += 1;
    if (r.finishPos !== null && r.finishPos <= 3) podiums += 1;
  }
  await db.update(drivers).set({ wins, podiums, starts, points }).where(eq(drivers.id, driverId));
}

export async function incrementDriverStats(
  driverId: number,
  delta: { wins?: number; podiums?: number; starts?: number; points?: number },
) {
  const db = await requireDb();
  await db
    .update(drivers)
    .set({
      wins: sql`${drivers.wins} + ${delta.wins ?? 0}`,
      podiums: sql`${drivers.podiums} + ${delta.podiums ?? 0}`,
      starts: sql`${drivers.starts} + ${delta.starts ?? 0}`,
      points: sql`${drivers.points} + ${delta.points ?? 0}`,
    })
    .where(eq(drivers.id, driverId));
}

/* --------------------------- Driver photos ------------------------------ */

export async function listDriverPhotos(driverId: number) {
  const db = await requireDb();
  return db
    .select()
    .from(driverPhotos)
    .where(eq(driverPhotos.driverId, driverId))
    .orderBy(desc(driverPhotos.createdAt));
}

export async function addDriverPhoto(data: InsertDriverPhoto) {
  const db = await requireDb();
  const r = await db.insert(driverPhotos).values(data).returning({ id: sql`id` as any });
  return r[0].id;
}

/* ------------------------------- Badges --------------------------------- */

export async function listDriverBadges(driverId: number) {
  const db = await requireDb();
  return db
    .select()
    .from(driverBadges)
    .where(eq(driverBadges.driverId, driverId))
    .orderBy(desc(driverBadges.earnedAt));
}

export async function awardBadge(data: InsertDriverBadge) {
  const db = await requireDb();
  await db
    .insert(driverBadges)
    .values(data)
    .onConflictDoUpdate({ target: [driverBadges.driverId, driverBadges.badgeKey], set: { note: data.note ?? null, tier: data.tier ?? "gold" } });
}

/* -------------------------- Custom trophies ----------------------------- */

export async function listTrophiesByTrack(trackId: number) {
  const db = await requireDb();
  return db
    .select()
    .from(customTrophies)
    .where(eq(customTrophies.trackId, trackId))
    .orderBy(desc(customTrophies.createdAt));
}

export async function getCustomTrophyById(id: number) {
  const db = await requireDb();
  const r = await db.select().from(customTrophies).where(eq(customTrophies.id, id)).limit(1);
  return r[0];
}

export async function createCustomTrophy(data: InsertCustomTrophy) {
  const db = await requireDb();
  const r = await db.insert(customTrophies).values(data).returning({ id: sql`id` as any });
  return getCustomTrophyById(r[0].id);
}

export async function awardTrophy(data: InsertTrophyAward) {
  const db = await requireDb();
  const r = await db.insert(trophyAwards).values(data).returning({ id: sql`id` as any });
  return r[0].id;
}

/** Returns trophy awards for a driver joined with the trophy template + track name. */
export async function listTrophyAwardsForDriver(driverId: number) {
  const db = await requireDb();
  return db
    .select({
      award: trophyAwards,
      trophy: customTrophies,
      trackName: tracks.name,
      trackSlug: tracks.slug,
    })
    .from(trophyAwards)
    .innerJoin(customTrophies, eq(trophyAwards.trophyId, customTrophies.id))
    .leftJoin(tracks, eq(customTrophies.trackId, tracks.id))
    .where(eq(trophyAwards.driverId, driverId))
    .orderBy(desc(trophyAwards.awardedAt));
}

/* ------------------------------- Events --------------------------------- */

export async function listEventsByTrack(trackId: number) {
  const db = await requireDb();
  return db.select().from(events).where(eq(events.trackId, trackId)).orderBy(events.startsAt);
}

export async function getEventById(id: number) {
  const db = await requireDb();
  const r = await db.select().from(events).where(eq(events.id, id)).limit(1);
  return r[0];
}

export async function createEvent(data: InsertEvent) {
  const db = await requireDb();
  const r = await db.insert(events).values(data).returning({ id: sql`id` as any });
  return getEventById(r[0].id);
}

export async function updateEvent(id: number, patch: Partial<InsertEvent>) {
  const db = await requireDb();
  await db.update(events).set(patch).where(eq(events.id, id));
  return getEventById(id);
}

export async function listUpcomingEvents(limit = 6) {
  const db = await requireDb();
  return db
    .select({ event: events, trackName: tracks.name, trackSlug: tracks.slug })
    .from(events)
    .innerJoin(tracks, eq(events.trackId, tracks.id))
    .where(sql`${events.startsAt} >= NOW() AND ${events.status} != 'cancelled'`)
    .orderBy(events.startsAt)
    .limit(limit);
}

/* ------------------------- Sessions / results --------------------------- */

export async function listSessionsByEvent(eventId: number) {
  const db = await requireDb();
  return db.select().from(raceSessions).where(eq(raceSessions.eventId, eventId));
}

export async function listResultsBySession(sessionId: number) {
  const db = await requireDb();
  return db.select().from(results).where(eq(results.sessionId, sessionId)).orderBy(results.finishPos);
}

export async function createRaceSession(data: {
  eventId: number;
  name: string;
  classLabel?: string | null;
  sessionType?: "practice" | "qualifying" | "heat" | "feature" | "other";
}) {
  const db = await requireDb();
  const r = await db
    .insert(raceSessions)
    .values({
      eventId: data.eventId,
      name: data.name,
      classLabel: data.classLabel ?? null,
      sessionType: data.sessionType ?? "feature",
      status: "official",
    })
    .returning({ id: sql`id` as any });
  return r[0].id;
}

export async function insertResults(
  rows: {
    sessionId: number;
    driverId?: number | null;
    driverName?: string | null;
    carNumber?: string | null;
    finishPos?: number | null;
    laps?: number | null;
    points?: number | null;
  }[],
) {
  if (rows.length === 0) return;
  const db = await requireDb();
  await db.insert(results).values(rows);
}

/** Results for a track (joined through sessions+events), newest first. */
export async function listResultsForTrack(trackId: number, limit = 100) {
  const db = await requireDb();
  return db
    .select({
      result: results,
      sessionName: raceSessions.name,
      classLabel: raceSessions.classLabel,
      eventName: events.name,
      eventDate: events.startsAt,
      driverSlug: drivers.slug,
      driverClaimed: drivers.claimed,
      driverAutoCreated: drivers.autoCreated,
    })
    .from(results)
    .innerJoin(raceSessions, eq(results.sessionId, raceSessions.id))
    .innerJoin(events, eq(raceSessions.eventId, events.id))
    .leftJoin(drivers, eq(results.driverId, drivers.id))
    .where(eq(events.trackId, trackId))
    .orderBy(desc(events.startsAt), results.finishPos)
    .limit(limit);
}

/** Results for a track, returning sessionId for recap links. */
// (already returns sessionId via result.sessionId)

/** Results for a driver (joined to session/event/track). */
export async function listResultsForDriver(driverId: number, limit = 50) {
  const db = await requireDb();
  return db
    .select({
      result: results,
      sessionName: raceSessions.name,
      classLabel: raceSessions.classLabel,
      eventName: events.name,
      eventDate: events.startsAt,
      trackName: tracks.name,
      trackSlug: tracks.slug,
    })
    .from(results)
    .innerJoin(raceSessions, eq(results.sessionId, raceSessions.id))
    .innerJoin(events, eq(raceSessions.eventId, events.id))
    .innerJoin(tracks, eq(events.trackId, tracks.id))
    .where(eq(results.driverId, driverId))
    .orderBy(desc(events.startsAt))
    .limit(limit);
}

/* ------------------------------- Follows -------------------------------- */

export async function toggleFollow(
  followerUserId: number,
  targetType: "driver" | "track",
  targetId: number,
) {
  const db = await requireDb();
  const existing = await db
    .select()
    .from(follows)
    .where(
      and(
        eq(follows.followerUserId, followerUserId),
        eq(follows.targetType, targetType),
        eq(follows.targetId, targetId),
      ),
    )
    .limit(1);
  if (existing.length > 0) {
    await db.delete(follows).where(eq(follows.id, existing[0].id));
    return { following: false };
  }
  await db.insert(follows).values({ followerUserId, targetType, targetId });
  return { following: true };
}

export async function countFollowers(targetType: "driver" | "track", targetId: number) {
  const db = await requireDb();
  const r = await db
    .select({ c: sql<number>`count(*)` })
    .from(follows)
    .where(and(eq(follows.targetType, targetType), eq(follows.targetId, targetId)));
  return Number(r[0]?.c ?? 0);
}

export async function isFollowing(
  followerUserId: number,
  targetType: "driver" | "track",
  targetId: number,
) {
  const db = await requireDb();
  const r = await db
    .select()
    .from(follows)
    .where(
      and(
        eq(follows.followerUserId, followerUserId),
        eq(follows.targetType, targetType),
        eq(follows.targetId, targetId),
      ),
    )
    .limit(1);
  return r.length > 0;
}

/* -------------------------------- Feed ---------------------------------- */

export async function createPost(data: InsertPost) {
  const db = await requireDb();
  const r = await db.insert(posts).values(data).returning({ id: sql`id` as any });
  return r[0].id;
}

export async function listPosts(limit = 30) {
  const db = await requireDb();
  return db.select().from(posts).orderBy(desc(posts.createdAt)).limit(limit);
}

export async function getPostById(id: number) {
  const db = await requireDb();
  const r = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  return r[0];
}

export async function deletePost(id: number) {
  const db = await requireDb();
  await db.delete(reactions).where(eq(reactions.postId, id));
  await db.delete(comments).where(eq(comments.postId, id));
  await db.delete(posts).where(eq(posts.id, id));
}

export async function toggleReaction(
  postId: number,
  userId: number,
  type: "checkered" | "trophy" | "fire",
) {
  const db = await requireDb();
  const existing = await db
    .select()
    .from(reactions)
    .where(and(eq(reactions.postId, postId), eq(reactions.userId, userId), eq(reactions.type, type)))
    .limit(1);
  if (existing.length > 0) {
    await db.delete(reactions).where(eq(reactions.id, existing[0].id));
    return { active: false };
  }
  await db.insert(reactions).values({ postId, userId, type });
  return { active: true };
}

export async function listReactionsForPosts(postIds: number[]) {
  if (postIds.length === 0) return [];
  const db = await requireDb();
  return db.select().from(reactions).where(inArray(reactions.postId, postIds));
}

export async function addComment(data: InsertComment) {
  const db = await requireDb();
  const r = await db.insert(comments).values(data).returning({ id: sql`id` as any });
  return r[0].id;
}

export async function listComments(postId: number) {
  const db = await requireDb();
  return db.select().from(comments).where(eq(comments.postId, postId)).orderBy(comments.createdAt);
}

export async function countCommentsForPosts(postIds: number[]) {
  if (postIds.length === 0) return [];
  const db = await requireDb();
  return db
    .select({ postId: comments.postId, c: sql<number>`count(*)` })
    .from(comments)
    .where(inArray(comments.postId, postIds))
    .groupBy(comments.postId);
}

/* ------------------------------- Search --------------------------------- */

export async function searchTracksAndDrivers(q: string, filters?: { state?: string; classLabel?: string }) {
  const db = await requireDb();
  const term = `%${q}%`;
  const hasQuery = q.trim().length > 0;

  // Drivers
  const driverConds = [];
  if (hasQuery) driverConds.push(or(like(drivers.name, term), like(drivers.carNumber, term), like(drivers.hometown, term)));
  if (filters?.state) driverConds.push(like(drivers.hometown, `%${filters.state}%`));
  let d = await db.select().from(drivers).where(driverConds.length ? and(...driverConds) : undefined).limit(30);

  // If filtering by class, restrict drivers to those who raced that class.
  if (filters?.classLabel) {
    const classDrivers = await db
      .selectDistinct({ driverId: results.driverId })
      .from(results)
      .innerJoin(raceSessions, eq(results.sessionId, raceSessions.id))
      .where(eq(raceSessions.classLabel, filters.classLabel));
    const ids = new Set(classDrivers.map((r) => r.driverId));
    d = d.filter((dr) => ids.has(dr.id));
  }

  // Tracks
  const trackConds = [];
  if (hasQuery) trackConds.push(or(like(tracks.name, term), like(tracks.city, term), like(tracks.state, term)));
  if (filters?.state) trackConds.push(eq(tracks.state, filters.state));
  let t = await db.select().from(tracks).where(trackConds.length ? and(...trackConds) : undefined).limit(30);

  // Class filter also narrows tracks to those that ran that class.
  if (filters?.classLabel) {
    const classTracks = await db
      .selectDistinct({ trackId: events.trackId })
      .from(raceSessions)
      .innerJoin(events, eq(raceSessions.eventId, events.id))
      .where(eq(raceSessions.classLabel, filters.classLabel));
    const tIds = new Set(classTracks.map((r) => r.trackId));
    t = t.filter((tr) => tIds.has(tr.id));
  }

  return { tracks: t, drivers: d };
}

/** Distinct states across tracks + driver hometowns for filter options. */
export async function getFilterOptions() {
  const db = await requireDb();
  const trackStates = await db.selectDistinct({ state: tracks.state }).from(tracks);
  const classes = await db.selectDistinct({ classLabel: raceSessions.classLabel }).from(raceSessions);
  return {
    states: trackStates.map((r) => r.state).filter(Boolean) as string[],
    classes: classes.map((r) => r.classLabel).filter(Boolean) as string[],
  };
}

/* ---------------------------- Notifications ----------------------------- */

export async function createNotification(data: {
  userId: number;
  type: "result_posted" | "trophy_earned" | "badge_earned" | "new_follower" | "race_night" | "live_results";
  title: string;
  body?: string | null;
  link?: string | null;
}) {
  const db = await requireDb();
  await db.insert(notifications).values({
    userId: data.userId,
    type: data.type,
    title: data.title,
    body: data.body ?? null,
    link: data.link ?? null,
  });
}

export async function listNotifications(userId: number, limit = 40) {
  const db = await requireDb();
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function countUnreadNotifications(userId: number) {
  const db = await requireDb();
  const r = await db
    .select({ c: sql<number>`count(*)` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.read, false)));
  return Number(r[0]?.c ?? 0);
}

export async function markNotificationsRead(userId: number) {
  const db = await requireDb();
  await db.update(notifications).set({ read: true }).where(eq(notifications.userId, userId));
}

/** Notify all followers of a driver or track. */
export async function notifyFollowers(
  targetType: "driver" | "track",
  targetId: number,
  notif: { type: any; title: string; body?: string; link?: string },
) {
  const db = await requireDb();
  const fols = await db
    .select()
    .from(follows)
    .where(and(eq(follows.targetType, targetType), eq(follows.targetId, targetId)));
  for (const f of fols) {
    await createNotification({ userId: f.followerUserId, ...notif });
  }
  return fols.length;
}

/* ------------------------------ Activity -------------------------------- */

export async function createActivity(data: {
  type: "result" | "trophy" | "badge" | "event" | "join";
  actorDriverId?: number | null;
  trackId?: number | null;
  title: string;
  body?: string | null;
  link?: string | null;
}) {
  const db = await requireDb();
  await db.insert(activity).values({
    type: data.type,
    actorDriverId: data.actorDriverId ?? null,
    trackId: data.trackId ?? null,
    title: data.title,
    body: data.body ?? null,
    link: data.link ?? null,
  });
}

export async function listActivity(limit = 40) {
  const db = await requireDb();
  return db.select().from(activity).orderBy(desc(activity.createdAt)).limit(limit);
}

/** Activity filtered to the drivers + tracks a user follows. */
export async function listFollowingActivity(userId: number, limit = 40) {
  const db = await requireDb();
  const fols = await db.select().from(follows).where(eq(follows.followerUserId, userId));
  const driverIds = fols.filter((f) => f.targetType === "driver").map((f) => f.targetId);
  const trackIds = fols.filter((f) => f.targetType === "track").map((f) => f.targetId);
  if (driverIds.length === 0 && trackIds.length === 0) return [];
  const conds = [];
  if (driverIds.length) conds.push(inArray(activity.actorDriverId, driverIds));
  if (trackIds.length) conds.push(inArray(activity.trackId, trackIds));
  return db
    .select()
    .from(activity)
    .where(conds.length === 1 ? conds[0] : or(...conds))
    .orderBy(desc(activity.createdAt))
    .limit(limit);
}

/* -------------------------------- RSVPs --------------------------------- */

export async function toggleRsvp(eventId: number, userId: number, driverId: number | null) {
  const db = await requireDb();
  const existing = await db
    .select()
    .from(rsvps)
    .where(and(eq(rsvps.eventId, eventId), eq(rsvps.userId, userId)))
    .limit(1);
  if (existing.length > 0) {
    await db.delete(rsvps).where(eq(rsvps.id, existing[0].id));
    return { racing: false };
  }
  await db.insert(rsvps).values({ eventId, userId, driverId, status: "racing" });
  return { racing: true };
}

export async function listRsvps(eventId: number) {
  const db = await requireDb();
  return db
    .select({ rsvp: rsvps, driver: drivers })
    .from(rsvps)
    .leftJoin(drivers, eq(rsvps.driverId, drivers.id))
    .where(eq(rsvps.eventId, eventId));
}

export async function isRsvped(eventId: number, userId: number) {
  const db = await requireDb();
  const r = await db
    .select()
    .from(rsvps)
    .where(and(eq(rsvps.eventId, eventId), eq(rsvps.userId, userId)))
    .limit(1);
  return r.length > 0;
}

/* ----------------------------- Live sessions ---------------------------- */

export async function getRaceSessionById(id: number) {
  const db = await requireDb();
  const r = await db.select().from(raceSessions).where(eq(raceSessions.id, id)).limit(1);
  return r[0];
}

export async function setSessionStatus(id: number, status: "scheduled" | "live" | "official") {
  const db = await requireDb();
  await db.update(raceSessions).set({ status }).where(eq(raceSessions.id, id));
}

export async function setEventStatus(
  id: number,
  status: "scheduled" | "live" | "completed" | "cancelled",
) {
  const db = await requireDb();
  await db.update(events).set({ status }).where(eq(events.id, id));
}

/** Any track currently running a LIVE event. */
export async function listLiveEvents() {
  const db = await requireDb();
  return db
    .select({ event: events, trackName: tracks.name, trackSlug: tracks.slug })
    .from(events)
    .innerJoin(tracks, eq(events.trackId, tracks.id))
    .where(eq(events.status, "live"))
    .orderBy(desc(events.startsAt));
}

/* ---------------------------- Season standings -------------------------- */

/** Points standings for a track, optionally filtered by class label. */
export async function getStandings(trackId: number, classLabel?: string) {
  const db = await requireDb();
  const conditions = [eq(events.trackId, trackId)];
  if (classLabel) conditions.push(eq(raceSessions.classLabel, classLabel));
  const rows = await db
    .select({
      driverId: results.driverId,
      driverName: results.driverName,
      carNumber: results.carNumber,
      points: sql<number>`COALESCE(SUM(${results.points}),0)`,
      starts: sql<number>`COUNT(*)`,
      wins: sql<number>`SUM(CASE WHEN ${results.finishPos} = 1 THEN 1 ELSE 0 END)`,
    })
    .from(results)
    .innerJoin(raceSessions, eq(results.sessionId, raceSessions.id))
    .innerJoin(events, eq(raceSessions.eventId, events.id))
    .where(and(...conditions))
    .groupBy(results.driverId, results.driverName, results.carNumber)
    .orderBy(sql`SUM(${results.points}) DESC`);
  return rows;
}

/** Distinct class labels seen at a track (for standings filter). */
export async function getTrackClasses(trackId: number) {
  const db = await requireDb();
  const rows = await db
    .selectDistinct({ classLabel: raceSessions.classLabel })
    .from(raceSessions)
    .innerJoin(events, eq(raceSessions.eventId, events.id))
    .where(eq(events.trackId, trackId));
  return rows.map((r) => r.classLabel).filter(Boolean) as string[];
}

/* ------------------------------- Stats ---------------------------------- */

/* ------------------------------- Admin ---------------------------------- */

export async function getAdminStats() {
  const db = await requireDb();
  const [u, d, t, e, p] = await Promise.all([
    db.select({ c: sql<number>`count(*)` }).from(users),
    db.select({ c: sql<number>`count(*)` }).from(drivers),
    db.select({ c: sql<number>`count(*)` }).from(tracks),
    db.select({ c: sql<number>`count(*)` }).from(events),
    db.select({ c: sql<number>`count(*)` }).from(posts),
  ]);
  return {
    users: Number(u[0]?.c ?? 0),
    drivers: Number(d[0]?.c ?? 0),
    tracks: Number(t[0]?.c ?? 0),
    events: Number(e[0]?.c ?? 0),
    posts: Number(p[0]?.c ?? 0),
  };
}

export async function listAllUsers() {
  const db = await requireDb();
  return db.select().from(users).orderBy(desc(users.createdAt)).limit(500);
}

export async function setUserRole(userId: number, role: "user" | "admin") {
  const db = await requireDb();
  await db.update(users).set({ role }).where(eq(users.id, userId));
}

export async function adminDeleteTrack(trackId: number) {
  const db = await requireDb();
  // Clean up dependent rows to avoid orphans.
  const evs = await db.select({ id: events.id }).from(events).where(eq(events.trackId, trackId));
  for (const ev of evs) {
    const sess = await db.select({ id: raceSessions.id }).from(raceSessions).where(eq(raceSessions.eventId, ev.id));
    for (const s of sess) {
      await db.delete(results).where(eq(results.sessionId, s.id));
    }
    await db.delete(raceSessions).where(eq(raceSessions.eventId, ev.id));
  }
  await db.delete(events).where(eq(events.trackId, trackId));
  await db.delete(customTrophies).where(eq(customTrophies.trackId, trackId));
  await db.delete(trackMembers).where(eq(trackMembers.trackId, trackId));
  await db.delete(tracks).where(eq(tracks.id, trackId));
}

export async function adminUpdateDriver(driverId: number, patch: Partial<InsertDriver>) {
  const db = await requireDb();
  await db.update(drivers).set(patch).where(eq(drivers.id, driverId));
}

export async function adminDeleteDriver(driverId: number) {
  const db = await requireDb();
  await db.delete(driverBadges).where(eq(driverBadges.driverId, driverId));
  await db.delete(driverPhotos).where(eq(driverPhotos.driverId, driverId));
  await db.delete(trophyAwards).where(eq(trophyAwards.driverId, driverId));
  await db.delete(drivers).where(eq(drivers.id, driverId));
}

/** Merge duplicate driver: move badges/awards/results from source to target, delete source. */
export async function adminMergeDrivers(sourceId: number, targetId: number) {
  const db = await requireDb();
  await db.update(results).set({ driverId: targetId }).where(eq(results.driverId, sourceId));
  await db.update(trophyAwards).set({ driverId: targetId }).where(eq(trophyAwards.driverId, sourceId));
  // Badges have a unique (driverId,badgeKey); move only those not already on target.
  const srcBadges = await db.select().from(driverBadges).where(eq(driverBadges.driverId, sourceId));
  const tgtBadges = await db.select().from(driverBadges).where(eq(driverBadges.driverId, targetId));
  const tgtKeys = new Set(tgtBadges.map((b) => b.badgeKey));
  for (const b of srcBadges) {
    if (!tgtKeys.has(b.badgeKey)) {
      await db.update(driverBadges).set({ driverId: targetId }).where(eq(driverBadges.id, b.id));
    } else {
      await db.delete(driverBadges).where(eq(driverBadges.id, b.id));
    }
  }
  await db.update(driverPhotos).set({ driverId: targetId }).where(eq(driverPhotos.driverId, sourceId));
  await db.delete(drivers).where(eq(drivers.id, sourceId));
}

export async function adminDeleteComment(commentId: number) {
  const db = await requireDb();
  await db.delete(comments).where(eq(comments.id, commentId));
}

export async function listRecentComments(limit = 50) {
  const db = await requireDb();
  return db
    .select({ comment: comments, authorName: users.displayName, authorRealName: users.name })
    .from(comments)
    .leftJoin(users, eq(comments.userId, users.id))
    .orderBy(desc(comments.createdAt))
    .limit(limit);
}

export async function getNetworkStats() {
  const db = await requireDb();
  const [trackCount, driverCount, eventCount] = await Promise.all([
    db.select({ c: sql<number>`count(*)` }).from(tracks),
    db.select({ c: sql<number>`count(*)` }).from(drivers),
    db.select({ c: sql<number>`count(*)` }).from(events),
  ]);
  const next = await db
    .select({ event: events, trackName: tracks.name })
    .from(events)
    .innerJoin(tracks, eq(events.trackId, tracks.id))
    .where(sql`${events.startsAt} >= NOW() AND ${events.status} != 'cancelled'`)
    .orderBy(events.startsAt)
    .limit(1);
  return {
    tracks: Number(trackCount[0]?.c ?? 0),
    drivers: Number(driverCount[0]?.c ?? 0),
    events: Number(eventCount[0]?.c ?? 0),
    nextEvent: next[0] ?? null,
  };
}
