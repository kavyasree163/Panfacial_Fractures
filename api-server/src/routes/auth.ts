import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import * as crypto from "crypto";

const router: IRouter = Router();

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "fracture-salt-2024").digest("hex");
}

function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

function generateUid(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

const tokens = new Map<string, string>(); // token -> userId

router.post("/register", async (req, res) => {
  const { email, password, fullName, specialization, hospital } = req.body;
  if (!email || !password || !fullName) {
    return res.status(400).json({ error: "validation", message: "Email, password, and full name are required" });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "validation", message: "Password must be at least 6 characters" });
  }
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existing.length > 0) {
    return res.status(400).json({ error: "conflict", message: "Email already registered" });
  }
  const uid = generateUid();
  const passwordHash = hashPassword(password);
  const [user] = await db.insert(usersTable).values({
    uid,
    email,
    passwordHash,
    fullName,
    specialization: specialization || null,
    hospital: hospital || null,
  }).returning();
  const token = generateToken();
  tokens.set(token, user.uid);
  return res.status(201).json({
    token,
    user: {
      id: user.uid,
      email: user.email,
      fullName: user.fullName,
      specialization: user.specialization,
      hospital: user.hospital,
      createdAt: user.createdAt?.toISOString(),
    },
  });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "validation", message: "Email and password are required" });
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ error: "unauthorized", message: "Invalid email or password" });
  }
  const token = generateToken();
  tokens.set(token, user.uid);
  return res.json({
    token,
    user: {
      id: user.uid,
      email: user.email,
      fullName: user.fullName,
      specialization: user.specialization,
      hospital: user.hospital,
      createdAt: user.createdAt?.toISOString(),
    },
  });
});

router.get("/me", async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "unauthorized", message: "No token provided" });
  }
  const token = authHeader.slice(7);
  const userId = tokens.get(token);
  if (!userId) {
    return res.status(401).json({ error: "unauthorized", message: "Invalid token" });
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.uid, userId)).limit(1);
  if (!user) {
    return res.status(404).json({ error: "not_found", message: "User not found" });
  }
  return res.json({
    id: user.uid,
    email: user.email,
    fullName: user.fullName,
    specialization: user.specialization,
    hospital: user.hospital,
    createdAt: user.createdAt?.toISOString(),
  });
});

export { tokens };
export default router;
