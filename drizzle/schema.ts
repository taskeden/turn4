import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

// ─── Enums ────────────────────────────────────────────────────────────────────
export const userRoleEnum = pgEnum("user_role", ["user", "admin"]);
export const turn4RoleEnum = pgEnum("turn4_role", ["driver", "track_owner", "fan"]);
export const trackTypeEnum = pgEnum("track_type", ["dirt_oval", "asphalt", "road_course", "backyard", "other"]);
export const cardThemeEnum = pgEnum("card_theme", ["classic", "chrome", "carbon", "flames", "retro", "midnight"]);
export const badgeKeyEnum = pgEnum("badge_key", ["first_win", "feature_winner", "backyard_champ", "podium_streak", "fast_lap", "rookie_of_the_year"]);
export const tierEnum = pgEnum("tier", ["gold", "silver", "bronze", "special"]);
export const trophyIconEnum = pgEnum("trophy_icon", ["trophy", "flag", "star", "medal", "crown", "bolt", "wheel", "fire"]);
export const eventStatusEnum = pgEnum("event_status", ["scheduled", "live", "completed", "cancelled"]);
export const sessionTypeEnum = pgEnum("session_type", ["practice", "qualifying", "heat", "feature", "other"]);
export const sessionStatusEnum = pgEnum("session_status", ["scheduled", "live", "official"]);
export const followTargetEnum = pgEnum("follow_target", ["driver", "track"]);
export const reactionTypeEnum = pgEnum("reaction_type", ["checkered", "trophy", "fire"]);
export const trackMemberRoleEnum = pgEnum("track_member_role", ["owner", "promoter", "staff"]);
export const trackMemberStatusEnum = pgEnum("track_member_status", ["active", "pending"]);
export const notifTypeEnum = pgEnum("notif_type", ["result_posted", "trophy_earned", "badge_earned", "new_follower", "race_night", "live_results"]);
export const rsvpStatusEnum = pgEnum("rsvp_status", ["racing", "interested"]);
export const activityTypeEnum = pgEnum("activity_type", ["result", "trophy", "badge", "event", "join"]);
export const claimStatusEnum = pgEnum("claim_status", ["pending", "approved", "rejected"]);

// ─── Tables ───────────────────────────────────────────────────────────────────

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: userRoleEnum("role").default("user").notNull(),
  turn4Role: turn4RoleEnum("turn4Role"),
  displayName: varchar("displayName", { length: 120 }),
  avatarKey: varchar("avatarKey", { length: 255 }),
  onboarded: boolean("onboarded").default(false).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn", { withTimezone: true }).defaultNow().notNull(),
});
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const tracks = pgTable(
  "tracks",
  {
    id: serial("id").primaryKey(),
    ownerUserId: integer("ownerUserId"),
    name: varchar("name", { length: 160 }).notNull(),
    slug: varchar("slug", { length: 180 }).notNull().unique(),
    city: varchar("city", { length: 120 }),
    state: varchar("state", { length: 60 }),
    trackType: trackTypeEnum("trackType").default("dirt_oval").notNull(),
    surface: varchar("surface", { length: 60 }),
    description: text("description"),
    bannerKey: varchar("bannerKey", { length: 255 }),
    logoKey: varchar("logoKey", { length: 255 }),
    claimed: boolean("claimed").default(false).notNull(),
    ownerEmail: varchar("ownerEmail", { length: 320 }),
    autoTrustClaims: boolean("autoTrustClaims").default(false).notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    ownerIdx: index("tracks_owner_idx").on(t.ownerUserId),
    ownerEmailIdx: index("tracks_owner_email_idx").on(t.ownerEmail),
  }),
);
export type Track = typeof tracks.$inferSelect;
export type InsertTrack = typeof tracks.$inferInsert;

export const drivers = pgTable(
  "drivers",
  {
    id: serial("id").primaryKey(),
    userId: integer("userId").notNull().unique(),
    name: varchar("name", { length: 160 }).notNull(),
    slug: varchar("slug", { length: 180 }).notNull().unique(),
    carNumber: varchar("carNumber", { length: 8 }),
    hometown: varchar("hometown", { length: 160 }),
    homeTrackId: integer("homeTrackId"),
    bio: text("bio"),
    avatarKey: varchar("avatarKey", { length: 255 }),
    coverKey: varchar("coverKey", { length: 255 }),
    accentColor: varchar("accentColor", { length: 16 }).default("#FF5A1F"),
    secondaryColor: varchar("secondaryColor", { length: 16 }).default("#FFC21A"),
    cardTheme: cardThemeEnum("cardTheme").default("classic").notNull(),
    nickname: varchar("nickname", { length: 60 }),
    tagline: varchar("tagline", { length: 160 }),
    winStreak: integer("winStreak").default(0).notNull(),
    featuredTrophyIds: text("featuredTrophyIds"),
    pinnedPhotoIds: text("pinnedPhotoIds"),
    sectionOrder: text("sectionOrder"),
    claimed: boolean("claimed").default(false).notNull(),
    autoCreated: boolean("autoCreated").default(false).notNull(),
    wins: integer("wins").default(0).notNull(),
    podiums: integer("podiums").default(0).notNull(),
    starts: integer("starts").default(0).notNull(),
    points: integer("points").default(0).notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    homeTrackIdx: index("drivers_home_track_idx").on(t.homeTrackId),
  }),
);
export type Driver = typeof drivers.$inferSelect;
export type InsertDriver = typeof drivers.$inferInsert;

export const driverPhotos = pgTable(
  "driver_photos",
  {
    id: serial("id").primaryKey(),
    driverId: integer("driverId").notNull(),
    imageKey: varchar("imageKey", { length: 255 }).notNull(),
    caption: varchar("caption", { length: 240 }),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ driverIdx: index("driver_photos_driver_idx").on(t.driverId) }),
);
export type DriverPhoto = typeof driverPhotos.$inferSelect;
export type InsertDriverPhoto = typeof driverPhotos.$inferInsert;

export const driverBadges = pgTable(
  "driver_badges",
  {
    id: serial("id").primaryKey(),
    driverId: integer("driverId").notNull(),
    badgeKey: badgeKeyEnum("badgeKey").notNull(),
    tier: tierEnum("tier").default("gold").notNull(),
    awardedByUserId: integer("awardedByUserId"),
    note: varchar("note", { length: 240 }),
    earnedAt: timestamp("earnedAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    driverIdx: index("driver_badges_driver_idx").on(t.driverId),
    uniq: uniqueIndex("driver_badges_uniq").on(t.driverId, t.badgeKey),
  }),
);
export type DriverBadge = typeof driverBadges.$inferSelect;
export type InsertDriverBadge = typeof driverBadges.$inferInsert;

export const customTrophies = pgTable(
  "custom_trophies",
  {
    id: serial("id").primaryKey(),
    trackId: integer("trackId").notNull(),
    createdByUserId: integer("createdByUserId").notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    description: varchar("description", { length: 300 }),
    tier: tierEnum("tier").default("gold").notNull(),
    color: varchar("color", { length: 16 }).default("#FFC21A").notNull(),
    icon: trophyIconEnum("icon").default("trophy").notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ trackIdx: index("custom_trophies_track_idx").on(t.trackId) }),
);
export type CustomTrophy = typeof customTrophies.$inferSelect;
export type InsertCustomTrophy = typeof customTrophies.$inferInsert;

export const trophyAwards = pgTable(
  "trophy_awards",
  {
    id: serial("id").primaryKey(),
    trophyId: integer("trophyId").notNull(),
    driverId: integer("driverId").notNull(),
    eventId: integer("eventId"),
    awardedByUserId: integer("awardedByUserId").notNull(),
    note: varchar("note", { length: 240 }),
    awardedAt: timestamp("awardedAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    driverIdx: index("trophy_awards_driver_idx").on(t.driverId),
    trophyIdx: index("trophy_awards_trophy_idx").on(t.trophyId),
  }),
);
export type TrophyAward = typeof trophyAwards.$inferSelect;
export type InsertTrophyAward = typeof trophyAwards.$inferInsert;

export const events = pgTable(
  "events",
  {
    id: serial("id").primaryKey(),
    trackId: integer("trackId").notNull(),
    createdByUserId: integer("createdByUserId").notNull(),
    name: varchar("name", { length: 180 }).notNull(),
    startsAt: timestamp("startsAt", { withTimezone: true }).notNull(),
    classes: text("classes"),
    entryDetails: text("entryDetails"),
    status: eventStatusEnum("status").default("scheduled").notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    trackIdx: index("events_track_idx").on(t.trackId),
    startsIdx: index("events_starts_idx").on(t.startsAt),
  }),
);
export type Event = typeof events.$inferSelect;
export type InsertEvent = typeof events.$inferInsert;

export const raceSessions = pgTable(
  "race_sessions",
  {
    id: serial("id").primaryKey(),
    eventId: integer("eventId").notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    classLabel: varchar("classLabel", { length: 120 }),
    sessionType: sessionTypeEnum("sessionType").default("feature").notNull(),
    status: sessionStatusEnum("status").default("scheduled").notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ eventIdx: index("race_sessions_event_idx").on(t.eventId) }),
);
export type RaceSession = typeof raceSessions.$inferSelect;
export type InsertRaceSession = typeof raceSessions.$inferInsert;

export const results = pgTable(
  "results",
  {
    id: serial("id").primaryKey(),
    sessionId: integer("sessionId").notNull(),
    driverId: integer("driverId"),
    driverName: varchar("driverName", { length: 160 }),
    carNumber: varchar("carNumber", { length: 8 }),
    finishPos: integer("finishPos"),
    laps: integer("laps"),
    points: integer("points"),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    sessionIdx: index("results_session_idx").on(t.sessionId),
    driverIdx: index("results_driver_idx").on(t.driverId),
  }),
);
export type Result = typeof results.$inferSelect;
export type InsertResult = typeof results.$inferInsert;

export const resultClaims = pgTable(
  "result_claims",
  {
    id: serial("id").primaryKey(),
    driverId: integer("driverId").notNull(),
    userId: integer("userId").notNull(),
    trackId: integer("trackId").notNull(),
    sourceDriverId: integer("sourceDriverId"),
    claimName: varchar("claimName", { length: 160 }),
    claimCarNumber: varchar("claimCarNumber", { length: 8 }),
    status: claimStatusEnum("status").default("pending").notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    trackIdx: index("result_claims_track_idx").on(t.trackId, t.status),
    userIdx: index("result_claims_user_idx").on(t.userId),
  }),
);
export type ResultClaim = typeof resultClaims.$inferSelect;
export type InsertResultClaim = typeof resultClaims.$inferInsert;

export const follows = pgTable(
  "follows",
  {
    id: serial("id").primaryKey(),
    followerUserId: integer("followerUserId").notNull(),
    targetType: followTargetEnum("targetType").notNull(),
    targetId: integer("targetId").notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    uniq: uniqueIndex("follows_uniq").on(t.followerUserId, t.targetType, t.targetId),
    targetIdx: index("follows_target_idx").on(t.targetType, t.targetId),
  }),
);
export type Follow = typeof follows.$inferSelect;
export type InsertFollow = typeof follows.$inferInsert;

export const posts = pgTable(
  "posts",
  {
    id: serial("id").primaryKey(),
    authorUserId: integer("authorUserId").notNull(),
    body: text("body"),
    imageKey: varchar("imageKey", { length: 255 }),
    trackId: integer("trackId"),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    createdIdx: index("posts_created_idx").on(t.createdAt),
    authorIdx: index("posts_author_idx").on(t.authorUserId),
  }),
);
export type Post = typeof posts.$inferSelect;
export type InsertPost = typeof posts.$inferInsert;

export const reactions = pgTable(
  "reactions",
  {
    id: serial("id").primaryKey(),
    postId: integer("postId").notNull(),
    userId: integer("userId").notNull(),
    type: reactionTypeEnum("type").notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    uniq: uniqueIndex("reactions_uniq").on(t.postId, t.userId, t.type),
    postIdx: index("reactions_post_idx").on(t.postId),
  }),
);
export type Reaction = typeof reactions.$inferSelect;
export type InsertReaction = typeof reactions.$inferInsert;

export const comments = pgTable(
  "comments",
  {
    id: serial("id").primaryKey(),
    postId: integer("postId").notNull(),
    userId: integer("userId").notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ postIdx: index("comments_post_idx").on(t.postId) }),
);
export type Comment = typeof comments.$inferSelect;
export type InsertComment = typeof comments.$inferInsert;

export const trackMembers = pgTable(
  "track_members",
  {
    id: serial("id").primaryKey(),
    trackId: integer("trackId").notNull(),
    userId: integer("userId"),
    inviteEmail: varchar("inviteEmail", { length: 320 }),
    role: trackMemberRoleEnum("role").default("promoter").notNull(),
    status: trackMemberStatusEnum("status").default("pending").notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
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

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: integer("userId").notNull(),
    type: notifTypeEnum("type").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    body: varchar("body", { length: 400 }),
    link: varchar("link", { length: 300 }),
    read: boolean("read").default(false).notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    userIdx: index("notifications_user_idx").on(t.userId, t.read),
    createdIdx: index("notifications_created_idx").on(t.createdAt),
  }),
);
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

export const rsvps = pgTable(
  "rsvps",
  {
    id: serial("id").primaryKey(),
    eventId: integer("eventId").notNull(),
    userId: integer("userId").notNull(),
    driverId: integer("driverId"),
    status: rsvpStatusEnum("status").default("racing").notNull(),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    uniq: uniqueIndex("rsvps_uniq").on(t.eventId, t.userId),
    eventIdx: index("rsvps_event_idx").on(t.eventId),
  }),
);
export type Rsvp = typeof rsvps.$inferSelect;
export type InsertRsvp = typeof rsvps.$inferInsert;

export const activity = pgTable(
  "activity",
  {
    id: serial("id").primaryKey(),
    type: activityTypeEnum("type").notNull(),
    actorDriverId: integer("actorDriverId"),
    trackId: integer("trackId"),
    title: varchar("title", { length: 240 }).notNull(),
    body: varchar("body", { length: 400 }),
    link: varchar("link", { length: 300 }),
    createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ createdIdx: index("activity_created_idx").on(t.createdAt) }),
);
export type Activity = typeof activity.$inferSelect;
export type InsertActivity = typeof activity.$inferInsert;
