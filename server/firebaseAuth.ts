import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import type { NextFunction, Request, Response } from "express";

function getFirebaseAdminAuth() {
  if (!getApps().length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
    if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not configured");
    const serviceAccount = JSON.parse(raw) as {
      project_id: string;
      client_email: string;
      private_key: string;
    };
    initializeApp({
      credential: cert({
        projectId: serviceAccount.project_id,
        clientEmail: serviceAccount.client_email,
        privateKey: serviceAccount.private_key,
      }),
    });
  }
  return getAuth();
}

export async function requireFirebaseUser(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  const header = _req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) {
    res.status(401).json({ error: "Sign in is required." });
    return;
  }
  try {
    const decoded = await getFirebaseAdminAuth().verifyIdToken(token, true);
    res.locals.firebaseUser = {
      uid: decoded.uid,
      phoneNumber: decoded.phone_number ?? null,
      displayName: decoded.name ?? null,
    };
    next();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid authentication token";
    if (message.includes("FIREBASE_SERVICE_ACCOUNT_JSON")) {
      res.status(503).json({ error: "Server authentication is not configured. Add Firebase Admin credentials." });
      return;
    }
    res.status(401).json({ error: "Your sign-in session is invalid or expired. Please sign in again." });
  }
}
