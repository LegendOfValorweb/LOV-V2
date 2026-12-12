import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";
import { storage } from "./storage";
import { accounts } from "@shared/schema";
import { eq } from "drizzle-orm";
import { db } from "./db";

const JWT_SECRET = process.env.JWT_SECRET || "lov-secret-key-2024";
const COOKIE_NAME = "lov_auth_token";

export interface AuthRequest extends Request {
  user?: any;
}

export function generateToken(payload: any): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "24h" });
}

export function verifyToken(token: string): any {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

export async function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  // Accept token from Authorization Bearer header (cross-origin) or cookie (same-origin)
  let token: string | undefined;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7);
  } else {
    token = req.cookies?.[COOKIE_NAME] ?? readCookie(req, COOKIE_NAME);
  }
  
  if (!token) {
    return res.status(401).json({ error: "Unauthorized", message: "No token provided" });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: "Unauthorized", message: "Invalid token" });
  }

  const account = await storage.getAccount(decoded.id);
  if (!account) {
    return res.status(401).json({ error: "Unauthorized", message: "Account not found" });
  }

  // Duplicate login protection: one active session per player account. Admins are
  // exempt — they routinely run the control panel and the game from more than one
  // device, and a second login must not lock the panel out of its own actions.
  // The token is still a signed, unexpired JWT for that admin either way.
  if (account.role !== "admin" && account.currentSessionId && account.currentSessionId !== decoded.sessionId) {
    res.clearCookie(COOKIE_NAME);
    return res.status(401).json({ error: "Session expired", message: "You have been logged in from another device" });
  }

  req.user = account;
  next();
}

// Attaches the session account when a valid token is present, but never rejects
// the request. Used by routes that are open to players yet behave differently
// for an admin (e.g. the admin player editor).
export async function optionalAuthMiddleware(req: AuthRequest, _res: Response, next: NextFunction) {
  let token: string | undefined;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7);
  } else {
    token = req.cookies?.[COOKIE_NAME] ?? readCookie(req, COOKIE_NAME);
  }
  if (token) {
    const decoded = verifyToken(token);
    if (decoded) {
      const account = await storage.getAccount(decoded.id);
      if (account) req.user = account;
    }
  }
  next();
}

export function adminMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Forbidden", message: "Admin access required" });
  }
  next();
}

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? ("none" as const) : ("lax" as const),
  maxAge: 24 * 60 * 60 * 1000, // 24 hours
};

export { COOKIE_NAME };
