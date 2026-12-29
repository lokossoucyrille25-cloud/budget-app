import { NextResponse } from "next/server";
import { q, q1 } from "@/lib/db";
import { hashPassword, newSalt, newInviteCode, attachSession, fetchUserById } from "@/lib/auth";
import { createMonth } from "@/lib/month";
import { bad, readBody, cleanText } from "@/lib/api";
import { DEFAULT_CATEGORIES } from "@/lib/defaults";
import { currentYm } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const body = await readBody(req);
  const username = cleanText(body.username, 40).toLowerCase();
  const displayName = cleanText(body.display_name, 60) || username;
  const password = String(body.password || "");

  if (!username || !password) return bad("Identifiant et mot de passe requis.");
  if (!/^[a-z0-9._-]{2,40}$/.test(username)) {
    return bad("Identifiant invalide (2 à 40 caractères : lettres, chiffres, . _ -).");
  }
  if (password.length < 4) return bad("Mot de passe trop court (4 caractères minimum).");

  const existing = await q1(`SELECT 1 AS x FROM users WHERE username = $1`, [username]);
  if (existing) return bad("Cet identifiant existe déjà.");

  const salt = newSalt();
  const hash = hashPassword(password, salt);
  const code = newInviteCode();

  let row;
  try {
    row = await q1(
      `WITH h AS (
         INSERT INTO households (name, invite_code) VALUES ($1, $2) RETURNING id
       ), u AS (
         INSERT INTO users (username, display_name, password_hash, salt, household_id)
         SELECT $3, $4, $5, $6, h.id FROM h
         RETURNING id, household_id
       )
       SELECT id, household_id FROM u`,
      [`Foyer de ${displayName}`, code, username, displayName, hash, salt]
    );
  } catch (e) {
    if (String(e?.message || "").includes("duplicate key")) return bad("Cet identifiant existe déjà.");
    throw e;
  }

  // Catégories par défaut du foyer
  const values = DEFAULT_CATEGORIES.map((_, i) => `($1, $${i + 2}, ${i})`).join(", ");
  await q(`INSERT INTO categories (household_id, name, position) VALUES ${values}`, [
    row.household_id,
    ...DEFAULT_CATEGORIES.map((c) => c[0]),
  ]);

  // Premier mois avec valeurs par défaut
  await createMonth(row.household_id, currentYm(), { seedDefaults: true });

  const user = await fetchUserById(row.id);
  const res = NextResponse.json({ user });
  attachSession(res, user.id);
  return res;
}
