import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import type { Express, Request, Response } from "express";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" ? value : undefined;
}

export function registerOAuthRoutes(app: Express) {
  app.get("/api/oauth/callback", async (req: Request, res: Response) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");

    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }

    try {
      const tokenResponse = await sdk.exchangeCodeForToken(code, state);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);

      if (!userInfo.openId) {
        res.status(400).json({ error: "openId missing from user info" });
        return;
      }

      await db.upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
        lastSignedIn: new Date(),
      });

      // Auto-link tracks pre-assigned to this email address + accept pending invites.
      if (userInfo.email) {
        try {
          const user = await db.getUserByOpenId(userInfo.openId);
          if (user) {
            const linked = await db.autoLinkTracksByEmail(user.id, userInfo.email);
            const accepted = await db.acceptPendingTrackInvites(user.id, userInfo.email);
            if (linked > 0 || accepted > 0) {
              // Promote to track_owner role and mark onboarded if not already.
              await db.updateUserProfile(user.id, {
                turn4Role: "track_owner",
                onboarded: true,
                displayName: user.displayName ?? user.name ?? undefined,
              });
              console.log(`[OAuth] Auto-linked ${linked} track(s), accepted ${accepted} invite(s) for ${userInfo.email}`);
            }
          }
        } catch (linkErr) {
          // Non-fatal — don't block login if auto-link fails.
          console.error("[OAuth] Auto-link/invite failed:", linkErr);
        }
      }

      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: userInfo.name || "",
        expiresInMs: ONE_YEAR_MS,
      });

      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      let returnPath = "/";
      try {
        const p = sdk.decodeReturnPath(state);
        if (p.startsWith("/")) returnPath = p;
      } catch {
        // ignore
      }
      res.redirect(302, returnPath);
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}
