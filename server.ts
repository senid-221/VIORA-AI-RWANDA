import "dotenv/config";
import express from "express";
import path from "node:path";
import { createHash } from "node:crypto";
import cookieSession from "cookie-session";
import type { Request, Response, NextFunction, Router } from "express";
import { createVioraApiRouter } from "./server/vioraApi.ts";
import { createVioraStore } from "./server/vioraStore.ts";
import { finishGoogleOAuth, getCurrentUser, initializeAuthDatabase, logoutUser, requireGoogleUser, startGoogleOAuth } from "./server/googleAuth.ts";
import { createInstitutionRouter, initializeInstitutionDatabase } from "./server/institutionApi.ts";
import { createClinicalRouter, initializeClinicalDatabase } from "./server/clinicalApi.ts";

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(cookieSession({
    name: "viora_session",
    keys: [process.env.SESSION_SECRET || "local-development-only-change-this-secret"],
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
  }));
  app.use(express.json({ limit: "1mb" }));
  app.use((_req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", process.env.APP_URL ?? "http://localhost:3000");
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");
    if (_req.method === "OPTIONS") { res.sendStatus(204); return; }
    next();
  });

  await initializeAuthDatabase();
  await initializeInstitutionDatabase();
  await initializeClinicalDatabase();
  app.get("/api/auth/google", startGoogleOAuth);
  app.get("/api/auth/google/callback", finishGoogleOAuth);
  app.get("/api/auth/me", getCurrentUser);
  app.post("/api/auth/logout", logoutUser);
  app.use("/api/institution", requireGoogleUser, createInstitutionRouter());
  app.use("/api/clinical", requireGoogleUser, createClinicalRouter());

  app.get("/api/v1/health", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      authConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.DATABASE_URL && process.env.SESSION_SECRET),
      database: "neon-postgresql",
    });
  });

  // Neon stores account identities. Wellness records remain prototype JSON data for now.
  const userRouters = new Map<string, Router>();
  app.use("/api/v1", requireGoogleUser, (req: Request, res: Response, next: NextFunction) => {
    const user = res.locals.authUser as { id: string; name?: string } | undefined;
    if (!user?.id) { res.status(401).json({ error: "Sign in is required." }); return; }
    let router = userRouters.get(user.id);
    if (!router) {
      const safeId = createHash("sha256").update(user.id).digest("hex");
      const storePath = path.resolve(process.cwd(), ".viora-data", `${safeId}.json`);
      const store = createVioraStore({ storePath });
      store.updateProfile({ name: user.name || "Viora Member" });
      router = createVioraApiRouter({ store });
      userRouters.set(user.id, router);
    }
    router(req, res, next);
  });

  if (isProd) {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => { res.sendFile(path.join(distDir, "index.html")); });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => console.log(`Viora AI listening on http://0.0.0.0:${PORT}`));
}

startServer().catch((error) => {
  console.error("Viora server startup failed:", error);
  process.exit(1);
});
