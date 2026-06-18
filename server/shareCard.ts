import type { Express, Request, Response } from "express";
import * as db from "./db";

function esc(s: string | null | undefined): string {
  if (!s) return "";
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function themeBg(theme: string, accent: string): string {
  switch (theme) {
    case "chrome":
      return "linear:#1a1f29|#3a4252|#11141b";
    case "carbon":
      return "solid:#14171d";
    case "flames":
      return `radial:${accent}|#2a0f06|#0c0a0a`;
    case "retro":
      return `linear:#2a1656|${accent}`;
    case "midnight":
      return "linear:#0a0f1f|#111a33|#060912";
    default:
      return `linear:${accent}33|#11151d`;
  }
}

/**
 * Renders a driver's racing card as an SVG image.
 * Lightweight, dependency-free, and shareable (Open Graph friendly).
 */
function buildSvg(d: {
  name: string;
  carNumber: string | null;
  nickname: string | null;
  tagline: string | null;
  hometown: string | null;
  accentColor: string | null;
  secondaryColor: string | null;
  cardTheme: string;
  wins: number;
  podiums: number;
  starts: number;
  points: number;
  winStreak: number;
  trophyCount: number;
  homeTrackName: string | null;
}): string {
  const W = 600;
  const H = 840;
  const accent = d.accentColor || "#FF5A1F";
  const secondary = d.secondaryColor || "#FFC21A";
  const bg = themeBg(d.cardTheme, accent);

  let bgDef = "";
  let bgFill = "#11151d";
  if (bg.startsWith("linear:")) {
    const stops = bg.replace("linear:", "").split("|");
    bgDef = `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">${stops
      .map((c, i) => `<stop offset="${(i / (stops.length - 1)) * 100}%" stop-color="${c}"/>`)
      .join("")}</linearGradient>`;
    bgFill = "url(#bg)";
  } else if (bg.startsWith("radial:")) {
    const stops = bg.replace("radial:", "").split("|");
    bgDef = `<radialGradient id="bg" cx="50%" cy="115%" r="90%">${stops
      .map((c, i) => `<stop offset="${(i / (stops.length - 1)) * 100}%" stop-color="${c}"/>`)
      .join("")}</radialGradient>`;
    bgFill = "url(#bg)";
  } else if (bg.startsWith("solid:")) {
    bgFill = bg.replace("solid:", "");
  }

  const initials = d.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    ${bgDef}
    <style>
      .display { font-family: 'Arial Black', Impact, sans-serif; font-style: italic; font-weight: 900; }
      .body { font-family: Arial, sans-serif; }
    </style>
  </defs>
  <rect width="${W}" height="${H}" rx="28" fill="${bgFill}"/>
  <rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="24" fill="none" stroke="${accent}" stroke-width="6"/>

  <!-- Header -->
  <text x="40" y="74" class="display" font-size="40" fill="#ffffff">TURN<tspan fill="${accent}">4</tspan></text>
  <rect x="${W - 150}" y="36" width="110" height="56" rx="10" fill="${secondary}"/>
  <text x="${W - 95}" y="78" text-anchor="middle" class="display" font-size="40" fill="#0b0e13">#${esc(d.carNumber || "0")}</text>

  <!-- Portrait -->
  <circle cx="${W / 2}" cy="265" r="92" fill="#0b0e13" stroke="${accent}" stroke-width="8"/>
  <text x="${W / 2}" y="290" text-anchor="middle" class="display" font-size="64" fill="#ffffffcc">${esc(initials)}</text>

  <!-- Name plate -->
  ${d.nickname ? `<text x="${W / 2}" y="400" text-anchor="middle" class="body" font-size="18" letter-spacing="4" fill="${secondary}">"${esc(d.nickname.toUpperCase())}"</text>` : ""}
  <text x="${W / 2}" y="448" text-anchor="middle" class="display" font-size="46" fill="#ffffff">${esc(d.name.toUpperCase())}</text>
  ${d.tagline ? `<text x="${W / 2}" y="480" text-anchor="middle" class="body" font-size="18" fill="#ffffffaa">${esc(d.tagline)}</text>` : ""}
  ${
    d.hometown || d.homeTrackName
      ? `<text x="${W / 2}" y="510" text-anchor="middle" class="body" font-size="16" fill="#ffffff99">${esc([d.hometown, d.homeTrackName].filter(Boolean).join(" · "))}</text>`
      : ""
  }

  <!-- Stat bar -->
  <rect x="40" y="690" width="${W - 80}" height="86" rx="16" fill="#0b0e13cc" stroke="${accent}55" stroke-width="2"/>
  ${[
    { k: "WINS", v: d.wins },
    { k: "PODIUMS", v: d.podiums },
    { k: "STARTS", v: d.starts },
    { k: "PTS", v: d.points },
  ]
    .map((s, i) => {
      const x = 40 + ((W - 80) / 4) * (i + 0.5);
      return `<text x="${x}" y="735" text-anchor="middle" class="display" font-size="32" fill="${accent}">${s.v}</text>
      <text x="${x}" y="758" text-anchor="middle" class="body" font-size="12" letter-spacing="2" fill="#ffffff88">${s.k}</text>`;
    })
    .join("")}

  <text x="40" y="805" class="body" font-size="15" fill="#ffffffaa">🏆 ${d.trophyCount} trophies</text>
  ${d.winStreak > 0 ? `<text x="${W - 40}" y="805" text-anchor="end" class="body" font-size="15" fill="${accent}">🔥 ${d.winStreak} win streak</text>` : ""}
</svg>`;
}

export function registerShareCard(app: Express) {
  app.get("/api/card/:slug.svg", async (req: Request, res: Response) => {
    try {
      const driver = await db.getDriverBySlug(req.params.slug);
      if (!driver) {
        res.status(404).send("Not found");
        return;
      }
      const [badges, awards, homeTrack] = await Promise.all([
        db.listDriverBadges(driver.id),
        db.listTrophyAwardsForDriver(driver.id),
        driver.homeTrackId ? db.getTrackById(driver.homeTrackId) : Promise.resolve(undefined),
      ]);
      const svg = buildSvg({
        name: driver.name,
        carNumber: driver.carNumber,
        nickname: driver.nickname,
        tagline: driver.tagline,
        hometown: driver.hometown,
        accentColor: driver.accentColor,
        secondaryColor: driver.secondaryColor,
        cardTheme: driver.cardTheme,
        wins: driver.wins,
        podiums: driver.podiums,
        starts: driver.starts,
        points: driver.points,
        winStreak: driver.winStreak,
        trophyCount: badges.length + awards.length,
        homeTrackName: homeTrack?.name ?? null,
      });
      res.setHeader("Content-Type", "image/svg+xml");
      res.setHeader("Cache-Control", "public, max-age=300");
      res.send(svg);
    } catch (err) {
      res.status(500).json({ error: String(err) });
    }
  });
}
