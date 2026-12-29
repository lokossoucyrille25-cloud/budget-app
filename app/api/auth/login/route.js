import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { q1 } from "@/lib/db";
import { hashPassword, attachSession, fetchUserById } from "@/lib/auth";
import { bad, readBody, cleanText } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const body = await readBody(req);
  const username = cleanText(body.username, 40).toLowerCase();
  const password = String(body.password || "");
  if (!username || !password) return bad("Identifiant et mot de passe requis.");

  const row = await q1(`SELECT id, password_hash, salt FROM users WHERE username = $1`, [username]);
  let ok = false;
  if (row) {
    const candidate = Buffer.from(hashPassword(password, row.salt), "hex");
    const expected = Buffer.from(row.password_hash, "hex");
    ok = candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
  }
  if (!ok) return bad("Identifiant ou mot de passe incorrect.", 401);

  const user = await fetchUserById(row.id);
  const res = NextResponse.json({ user });
  attachSession(res, user.id);
  return res;
}
