# Turn4 — Build TODO

## Foundation & Theme
- [x] Global dark "night-race" theme in index.css (asphalt black bg, Turn4 orange #FF5A1F, Victory Gold #FFC21A, Race Red #E11D2A, Track Green, Electric Blue)
- [x] Bold italic condensed display font (Anton/Oswald) + Inter body via Google Fonts
- [x] Checkered-flag texture accents + scoreboard number styling
- [x] Mobile-first responsive layout primitives

## Data Schema (drizzle)
- [x] Extend users with role enum (driver/track_owner/fan) + onboarding fields
- [x] drivers table (carNumber, hometown, homeTrackId, bio, stats, avatar/cover keys)
- [x] tracks table (name, slug, location, city, state, type backyard/oval, bannerKey, ownerUserId, claimed)
- [x] events table (trackId, name, date, classes, entry details, status)
- [x] raceSessions table (eventId, name, classLabel, status incl. LIVE placeholder)
- [x] results table (sessionId, driverId, finishPos, laps, points)
- [x] achievements/badges table (driverId, badge type enum, earnedAt) — exact names
- [x] follows table
- [x] posts table
- [x] reactions table (checkered/trophy/fire)
- [x] comments table
- [x] customTrophies + trophyAwards tables (custom track trophies)
- [x] Generate migration + apply via webdev_execute_sql

## Backend (tRPC routers + db helpers)
- [x] auth/profile: complete onboarding (pick role), get my profile
- [x] drivers: list, getBySlug/id, upsert my profile, customize, gallery
- [x] tracks: list, getBySlug, create, update
- [x] events: list by track, create/update, next/upcoming
- [x] results: submit (manual/paste/CSV), byTrack, byDriver (LIVE not launched)
- [x] badges: list for driver, award (owner/admin) — exact badge names
- [x] follows: follow/unfollow, counts
- [x] feed: list posts, create post (auth), react, comment
- [x] search: tracks + drivers
- [x] stats: network stats for ticker
- [x] Seed data (real tracks + drivers from old site)

## Frontend Pages
- [x] Home: hero + LIVE ticker strip + driver cards row + featured tracks + value props
- [x] Auth/onboarding flow (role selection: Driver / Track Owner / Fan)
- [x] Drivers directory
- [x] Driver profile (racing card, scoreboard stats, Trophy Case, tabs Results/Gallery/About)
- [x] Tracks directory
- [x] Track page (banner, location, Next Event countdown, results history, driver roster, events, trophies)
- [x] Event create (track owner)
- [x] Community Feed (post cards, reactions, comments, create post)
- [x] Search results page
- [x] Dashboard "My Garage"
- [x] Global nav + mobile bottom nav + footer

## Polish & Deploy
- [x] Brand assets (favicon, logo, hero) via image generation + manus-upload-file --webdev
- [x] Loading / empty / error states
- [x] Vitest tests (slugify, badges/constants, scoring rules, CSV parsing)
- [x] Mobile responsiveness pass + screenshots
- [x] Checkpoint + deploy live

## Owner Additions (requested)
- [x] Extra-strong mobile-first focus: large tap targets, mobile bottom nav, phone-optimized layouts
- [x] Custom track trophies: design + award; appear in driver Trophy Case (video-game feel)

## Owner Addition: Heavy Driver-Profile Customization (player/trading card)
- [x] Card themes/skins: chrome, carbon, flames, retro, classic, midnight + accent/secondary color
- [x] Banner image + avatar/helmet look + big custom car number
- [x] Nickname / tagline flair
- [x] Win streak + home-track flair on the card
- [~] Pinned highlight reel of best photos (gallery live; pin-to-card schema present, UI = next)
- [~] Feature/arrange favorite trophies (schema present; ordering UI = next)
- [x] Customizer UI in dashboard with live preview
- [x] Schema: cardTheme, nickname, tagline, featuredTrophyIds, pinnedPhotoIds, winStreak, secondaryColor
- [x] Document live-now vs. easy-next customization options

## Owner Addition: Profile Layout + Shareable Card
- [~] Reorder profile sections (sectionOrder schema + render order live; reorder UI = next)
- [x] Auto-generated shareable racing card image (server SVG /api/card/:slug.svg + download/share)
- [x] Schema: sectionOrder field

## Owner Addition: Track Results Entry + Driver Claiming
- [x] Track owner results-entry flow (event+session, finishing order)
- [x] Auto-match results to drivers by car number/name; link to profiles
- [x] Auto-update connected drivers' stats + auto-award badges (First Win, Feature Winner)
- [x] Driver claiming flow (unclaimed seed drivers claimable)
- [ ] Deferred note: fuzzy-match review UI for ambiguous names

## Owner Addition: CSV Results Import
- [x] CSV upload option (in addition to manual/paste entry)
- [x] Parse CSV, map columns, load into preview rows before import
- [x] Auto-match rows; unmatched stored as driverName-only results
- [x] Same submit path as manual entry (stats + badges auto-update)

## Deferred (easy next steps, documented for user)
- [ ] Live race results (schema + LIVE badge present; realtime not launched per spec)
- [ ] Drag-and-drop section/trophy/photo arranging (currently order is stored + rendered)
- [ ] Parts marketplace (buy/sell/trade) — future module

## Next Build Wave (continuing)
- [x] Section reorder UI on driver profile (up/down arrows, saves to sectionOrder)
- [x] Featured trophies selector on customizer (pick which trophies show first)
- [ ] Pinned photos selector (pin up to 3 photos to the card highlight reel)
- [x] Driver leaderboard / points standings page
- [x] Fan dashboard (followed drivers + tracks feed, upcoming events)
- [ ] Post delete button for own posts in feed
- [x] Track owner dashboard (quick links: post results, add event, award, design trophy)
- [ ] Notifications / activity feed for badge/trophy awards
- [x] "Not Found" and error boundary polish
- [ ] SEO meta tags (og:image using /api/card/:slug.svg, title, description per page)

## Track Ownership Auto-Pairing
- [ ] Add ownerEmail column to tracks table (for pre-assigning owner by email)
- [ ] On login: if user email matches a track's ownerEmail, auto-set ownerUserId + mark claimed + set turn4Role=track_owner
- [ ] Set nolan@propix3d.com as ownerEmail for Pro Pix Racing now
- [ ] "Claim This Track" button on unclaimed track pages for track owners
- [ ] Admin: easy way to assign ownerEmail to any track via the dashboard


## ============ NEXT FEATURE SET (waves) ============

## Wave 1 (ASAP)
- [x] Live race results: track owner opens a session as LIVE, posts results per heat/feature live, LIVE badge shows on track/event/home
- [x] Live results auto-update driver stats + standings as posted
- [x] Notifications: in-app notify when track posts results, trophy/badge earned, new follower, race night live
- [x] Notifications bell/inbox UI + unread count
- [x] Driver avatar + cover uploads (UI present) + track banner uploads
- [x] Import existing avatar/hero images from Supabase (only Nolan's #7 graphic existed; imported)
- [x] Season standings & points championships per track + per class (points table + class filter)

## Wave 2
- [x] Scalable search & filters: by name, car number, state, class (filter chips, debounced)
- [x] Follow/feed improvements: feed surfaces results, trophies via Racing Activity strip
- [x] Auto-generate feed activity items for results/trophies
- [x] Event RSVP / "I'm racing this" — drivers signal attendance, shown on event

## Wave 3
- [x] Shareable result cards / race recaps — auto-generated podium/win SVG at /api/recap/:sessionId.svg + Share Recap button on driver results

## Wave 4
- [x] Driver-vs-driver head-to-head & rivalries (/h2h — pick any two drivers, career stats + shared-race win comparison)
- [~] Photo/video galleries per event (/track/:slug/gallery — UI + upload scaffolded; event-scoped media table + real retrieval = next iteration)
- [x] Track schedules synced to calendar (.ics export at /track/:slug/schedule)
- [x] Admin tools: manage tracks (set owner email), view/moderate drivers + feed (/admin, admin-role only)

## Multi-Owner Track Membership
- [x] track_members table (trackId, userId, role: owner|promoter|staff, inviteEmail for pending invites)
- [x] Auth checks: isTrackMember() helper replaces single ownerUserId checks everywhere
- [x] Invite flow: track owner enters email → pending invite → auto-accepts on login
- [x] Track owner dashboard shows all tracks user is a member of (owned + member)
- [x] Track page Team tab for owners: list members, invite by email + role, remove members
- [x] Auto-link: on login, check pending invites by email and auto-accept
- [x] Keep ownerUserId as the primary owner (can't be removed); members are additional

## Dual Role: Driver + Track Owner/Promoter
- [x] Unified "My Garage" dashboard shows BOTH driver card + tracks sections always
- [x] Removed forced redirects that bounced track_owners away from My Garage
- [x] Build/Claim driver card + Add track CTAs both present for any user
- [x] Onboarding clarifies you can race AND run a track from one account
- [x] My Garage exposes both contexts; per-track quick actions (Go Live/Results/Event/Trophy) inline

## Owner Control Center (site admin)
- [x] Set nolan@propix3d.com as admin (+ demotteglass + n.mckim11); ADMIN_EMAILS allowlist grants admin on every login
- [x] Admin overview stats: users, drivers, tracks, events, posts counts
- [x] Manage tracks: assign owner email, delete track (cascades events/results/trophies)
- [x] Manage drivers: edit (name/car#/hometown), delete + merge duplicates (moves results/trophies/badges)
- [x] Moderate feed: delete posts AND comments
- [x] Manage users: view all, toggle role (user/admin)
- [x] All admin endpoints use adminProcedure (owner-only, secure)

## Self-Connecting Race Results System
- [x] Schema: result_claims table (driverId/userId/trackId/sourceDriverId/status), tracks.autoTrustClaims, drivers.autoCreated
- [x] Fuzzy-match helper (name normalize + car number, levenshtein) confident vs uncertain + tests
- [x] Results submit: match preview endpoint (X of Y confident, uncertain rows w/ candidates)
- [x] Auto-create lightweight unclaimed driver cards for unmatched rows
- [x] Self-claim procedure: claim source driver's results at a track (relink + recompute stats)
- [x] Owner approval: pending-claims list, approve/reject; auto-trust setting bypasses approval
- [x] Self-claim UI ("Is this you?") on track results table
- [x] Track-owner pending-claims approval UI + auto-trust toggle (Team tab)
- [x] Backfill existing The Handle results (15 rows: 10 auto-created unclaimed cards, all claimable)
- [x] Tests for fuzzy match (26 passing); deploy

## Reassign Result to Driver
- [x] db.reassignResult(resultId, newDriverId): update driverId, recompute old + new driver stats
- [x] results.reassign tRPC: perms = track member of the result's track OR admin
- [x] Track results: include resultId + whether driver is missing (Unassigned)
- [x] Results UI: Reassign dialog with driver search/select (owner/admin only)
- [x] Orphaned (null driverId) rows show "Unassigned" + reassign option
- [x] Deploy + explain

## Push to GitHub + Supabase migration
- [x] Push codebase to nmckim3413/turn4 (force, clobbered old history; commit e9891b6)
- [ ] Translate schema MySQL->Postgres, create in Supabase
- [ ] Migrate all current data into Supabase
- [ ] Re-point app DB connection to Supabase (rewrite mysql2->postgres) + verify
