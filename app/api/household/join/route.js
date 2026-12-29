import { q, q1 } from "@/lib/db";
import { fetchUserById } from "@/lib/auth";
import { requireUser, ok, bad, readBody, cleanText } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    const body = await readBody(req);
    const code = cleanText(body.code, 20).toUpperCase();
    if (!code) return bad("Saisissez un code d'invitation.");
    const target = await q1(`SELECT id, name FROM households WHERE invite_code = $1`, [code]);
    if (!target) return bad("Code d'invitation introuvable.");
    if (target.id === user.household_id) {
      return ok({ joined: false, message: "Vous êtes déjà dans ce foyer.", user });
    }
    await q(`UPDATE users SET household_id = $1 WHERE id = $2`, [target.id, user.id]);
    const updated = await fetchUserById(user.id);
    return ok({
      joined: true,
      message: `Vous avez rejoint le foyer « ${target.name} ».`,
      user: updated,
    });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}
