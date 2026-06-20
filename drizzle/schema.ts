import {
  boolean,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing the auth flow.
 * `role` here is the platform admin flag (kept from template).
 * `turn4Role` is the community role chosen during onboarding.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  // Turn4 community role; null until onboarding is completed.
  turn4Role: mysqlEnum("turn4Role", ["driver", "track_owner", "fan"]),
  displayName: varchar("displayName", { length: 120 }),
  avatarKey: varchar("avatarKey", { length: 255 }),
  onboarded: boolean("onboarded").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/** Tracks — including backyard tracks. */
export const tracks = mysqlTable(
  "tracks",
  {
    id: int("id").autoincrement().primaryKey(),
    ownerUserId: int("ownerUserId"),
    name: varchar("name", { length: 160 }).notNull(),
    slug: varchar("slug", { length: 180 }).notNull().unique(),
    city: varchar("city", { length: 120 }),
    state: varchar("state", { length: 60 }),
    trackType: mysqlEnum("trackType", ["dirt_oval", "asphalt", "road_course", "backyard", "other"])
      .default("dirt_oval")
      .notNull(),
    surface: varchar("surface", { length: 60 }),
    description: text("description"),
    bannerKey: varchar("bannerKey", { length: 255 }),
    logoKey: varchar("logoKey", { length: 255 }),
    claimed: boolean("claimed").default(false).notNull(),
    // Pre-assigned owner email — auto-linked when a user with this email signs in.
    ownerEmail: varchar("ownerEmail", { length: 320 }),
    // When true, driver self-claims at this track finalize instantly (no owner approval).
    autoTrustClaims: boolean("autoTrustClaims").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    ownerIdx: index("tracks_owner_idx").on(t.ownerUserId),
    ownerEmailIdx: index("tracks_owner_email_idx").on(t.ownerEmail),
  }),
);

export type Track = typeof tracks.$inferSelect;
export type InsertTrack = typeof tracks.$inferInsert;

/** Drivers — one optional driver profile per user. */
export const drivers = mysqlTable(
  "drivers",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().unique(),
    name: varchar("name", { length: 160 }).notNull(),
    slug: varchar("slug", { length: 180 }).notNull().unique(),
    carNumber: varchar("carNumber", { length: 8 }),
    hometown: varchar("hometown", { length: 160 }),
    homeTrackId: int("homeTrackId"),
    bio: text("bio"),
    avatarKey: varchar("avatarKey", { length: 255 }),
    coverKey: varchar("coverKey", { length: 255 }),
    accentColor: varchar("accentColor", { length: 16 }).default("#FF5A1F"),
    secondaryColor: varchar("secondaryColor", { length: 16 }).default("#FFC21A"),
    cardTheme: mysqlEnum("cardTheme", ["classic", "chrome", "carbon", "flames", "retro", "midnight"]) 
      .default("classic")
      .notNull(),
    nickname: varchar("nickname", { length: 60 }),
    tagline: varchar("tagline", { length: 160 }),
    winStreak: int("winStreak").default(0).notNull(),
    // JSON string arrays for ordering/featuring (kept as text for flexibility).
    featuredTrophyIds: text("featuredTrophyIds"),
    pinnedPhotoIds: text("pinnedPhotoIds"),
    sectionOrder: text("sectionOrder"),
    // Seed/unclaimed drivers have userId <= 0; claimed once a real user takes them.
    claimed: boolean("claimed").default(false).notNull(),
    // True for lightweight cards auto-created from a results row (name + car number only).
    autoCreated: boolean("autoCreated").default(false).notNull(),
    // Aggregate stats (can be denormalized / recomputed later from results).
    wins: int("wins").default(0).notNull(),
    podiums: int("podiums").default(0).notNull(),
    starts: int("starts").default(0).notNull(),
    points: int("points").default(0).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    homeTrackIdx: index("drivers_home_track_idx").on(t.homeTrackId),
  }),
);

export type Driver = typeof drivers.$inferSelect;
export type InsertDriver = typeof drivers.$inferInsert;

/** Driver gallery photos. */
export const driverPhotos = mysqlTable(
  "driver_photos",
  {
    id: int("id").autoincrement().primaryKey(),
    driverId: int("driverId").notNull(),
    imageKey: varchar("imageKey", { length: 255 }).notNull(),
    caption: varchar("caption", { length: 240 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => ({
    driverIdx: index("driver_photos_driver_idx").on(t.driverId),
  }),
);

export type DriverPhoto = typeof driverPhotos.$inferSelect;
export type InsertDriverPhoto = typeof driverPhotos.$inferInsert;

/**
 * Standard achievement badges. Badge keys are fixed per spec.
 * tier reflects the medal color shown in the trophy case.
 */
export const driverBadges = mysqlTable(
  "driver_badges",
  {
    id: int("id").autoincrement().primaryKey(),
    driverId: int("driverId").notNull(),
    badgeKey: mysqlEnum("badgeKey", [
      "first_win",
      "feature_winner",
      "backyard_champ",
      "podium_streak",
      "fast_lap",
      "rookie_of_the_year",
    ]).notNull(),
    tier: mysqlEnum("tier", ["gold", "silver", "bronze", "special"]).default("gold").notNull(),
    awardedByUserId: int("awardedByUserId"),
    note: varchar("note", { length: 240 }),
    earnedAt: timestamp("earnedAt").defaultNow().notNull(),
  },
  (t) => ({
    driverIdx: index("driver_badges_driver_idx").on(t.driverId),
    uniq: uniqueIndex("driver_badges_uniq").on(t.driverId, t.badgeKey),
  }),
);

export type DriverBadge = typeof driverBadges.$inferSelect;
export type InsertDriverBadge = typeof driverBadges.$inferInsert;

/**
 * Custom trophies designed by track owners (video-game style awards).
 * A template defines the look; an award grants it to a specific driver.
 */
export const customTrophies = mysqlTable(
  "custom_trophies",
  {
    id: int("id").autoincrement().primaryKey(),
    trackId: int("trackId").notNull(),
    createdByUserId: int("createdByUserId").notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    description: varchar("description", { length: 300 }),
    tier: mysqlEnum("tier", ["gold", "silver", "bronze", "special"]).default("gold").notNull(),
    color: varchar("color", { length: 16 }).default("#FFC21A").notNull(),
    icon: mysqlEnum("icon", [
      "trophy",
      "flag",
      "star",
      "medal",
      "crown",
      "bolt",
      "wheel",
      "fire",
    ]).default("trophy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => ({
    trackIdx: index("custom_trophies_track_idx").on(t.trackId),
  }),
);

export type CustomTrophy = typeof customTrophies.$inferSelect;
export type InsertCustomTrophy = typeof customTrophies.$inferInsert;

/** An award = a custom trophy granted to a driver (optionally tied to an event). */
export const trophyAwards = mysqlTable(
  "trophy_awards",
  {
    id: int("id").autoincrement().primaryKey(),
    trophyId: int("trophyId").notNull(),
    driverId: int("driverId").notNull(),
    eventId: int("eventId"),
    awardedByUserId: int("awardedByUserId").notNull(),
    note: varchar("note", { length: 240 }),
    awardedAt: timestamp("awardedAt").defaultNow().notNull(),
  },
  (t) => ({
    driverIdx: index("trophy_awards_driver_idx").on(t.driverId),
    trophyIdx: index("trophy_awards_trophy_idx").on(t.trophyId),
  }),
);

export type TrophyAward = typeof trophyAwards.$inferSelect;
export type InsertTrophyAward = typeof trophyAwards.$inferInsert;

/** Events — race nights at a track. */
export const events = mysqlTable(
  "events",
  {
    id: int("id").autoincrement().primaryKey(),
    trackId: int("trackId").notNull(),
    createdByUserId: int("createdByUserId").notNull(),
    name: varchar("name", { length: 180 }).notNull(),
    // UTC unix ms for the event start.
    startsAt: timestamp("startsAt").notNull(),
    classes: text("classes"),
    entryDetails: text("entryDetails"),
    status: mysqlEnum("status", ["scheduled", "live", "completed", "cancelled"])
      .default("scheduled")
      .notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (t) => ({
    trackIdx: index("events_track_idx").on(t.trackId),
    startsIdx: index("events_starts_idx").on(t.startsAt),
  }),
);

export type Event = typeof events.$inferSelect;
export type InsertEvent = typeof events.$inferInsert;

/**
 * Race Sessions — the middle layer of the results hierarchy.
 * Events -> Race Sessions -> Results. (Live not launched yet.)
 */
export const raceSessions = mysqlTable(
  "race_sessions",
  {
    id: int("id").autoincrement().primaryKey(),
    eventId: int("eventId").notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    classLabel: varchar("classLabel", { length: 120 }),
    sessionType: mysqlEnum("sessionType", ["practice", "qualifying", "heat", "feature", "other"])
      .default("feature")
      .notNull(),
    status: mysqlEnum("status", ["scheduled", "live", "official"]).default("scheduled").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => ({
    eventIdx: index("race_sessions_event_idx").on(t.eventId),
  }),
);

export type RaceSession = typeof raceSessions.$inferSelect;
export type InsertRaceSession = typeof raceSessions.$inferInsert;

/** Results — finishing order, laps, points per session per driver. */
export const results = mysqlTable(
  "results",
  {
    id: int("id").autoincrement().primaryKey(),
    sessionId: int("sessionId").notNull(),
    driverId: int("driverId"),
    // Free-text name fallback so non-registered drivers can appear in results.
    driverName: varchar("driverName", { length: 160 }),
    carNumber: varchar("carNumber", { length: 8 }),
    finishPos: int("finishPos"),
    laps: int("laps"),
    points: int("points"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => ({
    sessionIdx: index("results_session_idx").on(t.sessionId),
    driverIdx: index("results_driver_idx").on(t.driverId),
  }),
);

export type Result = typeof results.$inferSelect;
export type InsertResult = typeof results.$inferInsert;

/** Driver self-claims on result rows, optionally requiring track-owner approval. */
export const resultClaims = mysqlTable(
  "result_claims",
  {
    id: int("id").autoincrement().primaryKey(),
    // The driver profile the claimant wants results linked to (their own card).
    driverId: int("driverId").notNull(),
    // The user making the claim.
    userId: int("userId").notNull(),
    // The track the results belong to (for owner approval routing).
    trackId: int("trackId").notNull(),
    // The unclaimed/auto driver whose results are being claimed (source identity).
    sourceDriverId: int("sourceDriverId"),
    // Snapshot of what's being claimed for the approval card.
    claimName: varchar("claimName", { length: 160 }),
    claimCarNumber: varchar("claimCarNumber", { length: 8 }),
    status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => ({
    trackIdx: index("result_claims_track_idx").on(t.trackId, t.status),
    userIdx: index("result_claims_user_idx").on(t.userId),
  }),
);

export type ResultClaim = typeof resultClaims.$inferSelect;
export type InsertResultClaim = typeof resultClaims.$inferInsert;

/** Follows — fans/anyone follow drivers or tracks. */
export const follows = mysqlTable(
  "follows",
  {
    id: int("id").autoincrement().primaryKey(),
    followerUserId: int("followerUserId").notNull(),
    targetType: mysqlEnum("targetType", ["driver", "track"]).notNull(),
    targetId: int("targetId").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => ({
    uniq: uniqueIndex("follows_uniq").on(t.followerUserId, t.targetType, t.targetId),
    targetIdx: index("follows_target_idx").on(t.targetType, t.targetId),
  }),
);

export type Follow = typeof follows.$inferSelect;
export type InsertFollow = typeof follows.$inferInsert;

/** Community feed posts. */
export const posts = mysqlTable(
  "posts",
  {
    id: int("id").autoincrement().primaryKey(),
    authorUserId: int("authorUserId").notNull(),
    body: text("body"),
    imageKey: varchar("imageKey", { length: 255 }),
    trackId: int("trackId"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => ({
    createdIdx: index("posts_created_idx").on(t.createdAt),
    authorIdx: index("posts_author_idx").on(t.authorUserId),
  }),
);

export type Post = typeof posts.$inferSelect;
export type InsertPost = typeof posts.$inferInsert;

/** Racing-themed reactions on posts. */
export const reactions = mysqlTable(
  "reactions",
  {
    id: int("id").autoincrement().primaryKey(),
    postId: int("postId").notNull(),
    userId: int("userId").notNull(),
    type: mysqlEnum("type", ["checkered", "trophy", "fire"]).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => ({
    uniq: uniqueIndex("reactions_uniq").on(t.postId, t.userId, t.type),
    postIdx: index("reactions_post_idx").on(t.postId),
  }),
);

export type Reaction = typeof reactions.$inferSelect;
export type InsertReaction = typeof reactions.$inferInsert;

/** Comments on posts. */
export const comments = mysqlTable(
  "comments",
  {
    id: int("id").autoincrement().primaryKey(),
    postId: int("postId").notNull(),
    userId: int("userId").notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => ({
    postIdx: index("comments_post_idx").on(t.postId),
  }),
);

export type Comment = typeof comments.$inferSelect;
export type InsertComment = typeof comments.$inferInsert;

/** Track membership — supports multiple owners/promoters per track. */
export const trackMembers = mysqlTable(
  "track_members",
  {
    id: int("id").autoincrement().primaryKey(),
    trackId: int("trackId").notNull(),
    userId: int("userId"),
    // Email for pending invites (before the person has signed up).
    inviteEmail: varchar("inviteEmail", { length: 320 }),
    role: mysqlEnum("role", ["owner", "promoter", "staff"]).default("promoter").notNull(),
    status: mysqlEnum("status", ["active", "pending"]).default("pending").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => ({
    trackIdx: index("track_members_track_idx").on(t.trackId),
    userIdx: index("track_members_user_idx").on(t.userId),
    emailIdx: index("track_members_email_idx").on(t.inviteEmail),
    uniqUser: uniqueIndex("track_members_uniq_user").on(t.trackId, t.userId),
  }),
);

export type TrackMember = typeof trackMembers.$inferSelect;
export type InsertTrackMember = typeof trackMembers.$inferInsert;

/** In-app notifications. */
export const notifications = mysqlTable(
  "notifications",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    type: mysqlEnum("type", [
      "result_posted",
      "trophy_earned",
      "badge_earned",
      "new_follower",
      "race_night",
      "live_results",
    ]).notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    body: varchar("body", { length: 400 }),
    link: varchar("link", { length: 300 }),
    read: boolean("read").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => ({
    userIdx: index("notifications_user_idx").on(t.userId, t.read),
    createdIdx: index("notifications_created_idx").on(t.createdAt),
  }),
);

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

/** Event RSVPs — drivers signal they're racing. */
export const rsvps = mysqlTable(
  "rsvps",
  {
    id: int("id").autoincrement().primaryKey(),
    eventId: int("eventId").notNull(),
    userId: int("userId").notNull(),
    driverId: int("driverId"),
    status: mysqlEnum("status", ["racing", "interested"]).default("racing").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => ({
    uniq: uniqueIndex("rsvps_uniq").on(t.eventId, t.userId),
    eventIdx: index("rsvps_event_idx").on(t.eventId),
  }),
);

export type Rsvp = typeof rsvps.$inferSelect;
export type InsertRsvp = typeof rsvps.$inferInsert;

/** Activity feed items — auto-generated from results, trophies, etc. */
export const activity = mysqlTable(
  "activity",
  {
    id: int("id").autoincrement().primaryKey(),
    type: mysqlEnum("type", ["result", "trophy", "badge", "event", "join"]).notNull(),
    actorDriverId: int("actorDriverId"),
    trackId: int("trackId"),
    title: varchar("title", { length: 240 }).notNull(),
    body: varchar("body", { length: 400 }),
    link: varchar("link", { length: 300 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (t) => ({
    createdIdx: index("activity_created_idx").on(t.createdAt),
  }),
);

export type Activity = typeof activity.$inferSelect;
export type InsertActivity = typeof activity.$inferInsert;
