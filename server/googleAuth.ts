import { randomBytes } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";
import { neon } from "@neondatabase/serverless";

export type VioraUser = { id: string; googleId: string; email: string; name: string; avatarUrl: string | null };

let sqlClient: ReturnType<typeof neon> | null = null;
function getSql() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  if (!sqlClient) sqlClient = neon(process.env.DATABASE_URL);
  return sqlClient;
}
function getOAuthClient() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_CALLBACK_URL) {
    throw new Error("Google OAuth environment variables are not configured");
  }
  return new OAuth2Client(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL);
}

export async function initializeAuthDatabase() {
  const sql = getSql();
  await sql`CREATE TABLE IF NOT EXISTS viora_users (
    id TEXT PRIMARY KEY,
    google_id TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
}

export function startGoogleOAuth(req: Request, res: Response) {
  try {
    const client = getOAuthClient();
    const state = randomBytes(24).toString("hex");
    if (!req.session) req.session = {};
    req.session.oauthState = state;
    req.session.authMode = req.query.mode === "login" ? "login" : "signup";
    const requestedReturn = typeof req.query.returnTo === "string" ? req.query.returnTo : "/";
    req.session.returnTo = requestedReturn.startsWith("/") && !requestedReturn.startsWith("//") ? requestedReturn : "/";
    const url = client.generateAuthUrl({
      access_type: "online",
      prompt: "select_account",
      scope: ["openid", "email", "profile"],
      state,
    });
    res.redirect(url);
  } catch {
    res.status(503).send("Google sign-in is not configured. Set the OAuth environment variables and try again.");
  }
}

export async function finishGoogleOAuth(req: Request, res: Response) {
  const state = typeof req.query.state === "string" ? req.query.state : "";
  const code = typeof req.query.code === "string" ? req.query.code : "";
  if (!state || !code || state !== req.session?.oauthState) {
    res.status(400).send("Google sign-in could not be verified. Please try again.");
    return;
  }
  try {
    const client = getOAuthClient();
    const { tokens } = await client.getToken(code);
    if (!tokens.id_token) throw new Error("Google did not return an ID token");
    const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: process.env.GOOGLE_CLIENT_ID });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || !payload.email_verified) {
      throw new Error("A verified Google email is required");
    }
    const id = `google:${payload.sub}`;
    const name = payload.name || payload.email.split("@")[0];
    const avatar = payload.picture || null;
    const sql = getSql();
    const rows = await sql`
      INSERT INTO viora_users (id, google_id, email, full_name, avatar_url)
      VALUES (${id}, ${payload.sub}, ${payload.email.toLowerCase()}, ${name}, ${avatar})
      ON CONFLICT (google_id) DO UPDATE SET
        email = EXCLUDED.email, full_name = EXCLUDED.full_name,
        avatar_url = EXCLUDED.avatar_url, updated_at = NOW()
      RETURNING id, google_id, email, full_name, avatar_url
    `;
    const user = rows[0] as { id: string; google_id: string; email: string; full_name: string; avatar_url: string | null } | undefined;
    if (!user) throw new Error("Could not save account");
    req.session!.user = {
      id: user.id, googleId: user.google_id, email: user.email,
      name: user.full_name, avatarUrl: user.avatar_url,
    };
    delete req.session!.oauthState;
    delete req.session!.authMode;
    const returnTo = req.session!.returnTo || "/";
    delete req.session!.returnTo;
    res.redirect(returnTo);
  } catch (error) {
    console.error("Google OAuth callback failed:", error);
    res.redirect("/?authError=google");
  }
}

export function getCurrentUser(req: Request, res: Response) {
  res.json({ user: req.session?.user ?? null });
}

export function logoutUser(req: Request, res: Response) {
  req.session = null;
  res.clearCookie("viora_session");
  res.status(200).json({ ok: true });
}

export function requireGoogleUser(_req: Request, res: Response, next: NextFunction) {
  const user = _req.session?.user as VioraUser | undefined;
  if (!user?.id || !user.googleId) {
    res.status(401).json({ error: "Sign in is required." });
    return;
  }
  res.locals.authUser = user;
  next();
}
