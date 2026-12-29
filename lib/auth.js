import crypto from "node:crypto";
import { cookies } from "next/headers";
import { q1 } from "./db";

const COOKIE_NAME = "budget_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 jours

function secret() {
  return process.env.AUTH_SECRET || "budget-app-dev-secret-change-me";
}

export function hashPassword(password, saltHex) {
  return crypto
    .pbkdf2Sync(String(password), Buffer.from(saltHex, "hex"), 200000, 32, "sha256")
    .toString("hex");
}

export function newSalt() {
  return crypto.randomBytes(16).toString("hex");
}

export function newInviteCode() {
  return crypto.randomBytes(3).toString("hex").toUpperCase();
}

function sign(payload) {
  return crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function makeToken(userId) {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Math.floor(Date.now() / 1000) + MAX_AGE })
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.uid || !data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data.uid;
  } catch {
    return null;
  }
}

export function attachSession(res, userId) {
  res.cookies.set(COOKIE_NAME, makeToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
  return res;
}

export function clearSession(res) {
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export async function fetchUserById(uid) {
  const row = await q1(
    `SELECT u.id, u.username, u.display_name, u.household_id,
            h.name AS household_name, h.invite_code
     FROM users u JOIN households h ON h.id = u.household_id
     WHERE u.id = $1`,
    [uid]
  );
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    display_name: row.display_name,
    household_id: row.household_id,
    household_name: row.household_name,
    invite_code: row.invite_code,
  };
}

export async function getSessionUser() {
  const store = await cookies();
  const uid = verifyToken(store.get(COOKIE_NAME)?.value);
  if (!uid) return null;
  return fetchUserById(uid);
}
