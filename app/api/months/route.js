import { q, q1 } from "@/lib/db";
import { requireUser, ok, bad, readBody, cleanText, findMonth } from "@/lib/api";
import { createMonth } from "@/lib/month";
import { currentYm } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    let months = await q(
      `SELECT id, ym, closed FROM months WHERE household_id = $1 ORDER BY ym DESC`,
      [user.household_id]
    );
    if (!months.length) {
      await createMonth(user.household_id, currentYm(), { seedDefaults: true });
      months = await q(
        `SELECT id, ym, closed FROM months WHERE household_id = $1 ORDER BY ym DESC`,
        [user.household_id]
      );
    }
    return ok({
      user,
      household: { name: user.household_name, invite_code: user.invite_code },
      months: months.map((m) => ({ id: m.id, ym: m.ym, closed: Boolean(m.closed) })),
    });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}

export async function POST(req) {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    const body = await readBody(req);
    const ym = cleanText(body.ym, 7);
    if (!/^\d{4}-\d{2}$/.test(ym)) return bad("Mois invalide (format AAAA-MM).");

    const existing = await findMonth(user.household_id, ym);
    if (existing) {
      return ok({ month: { id: existing.id, ym: existing.ym, closed: Boolean(existing.closed) }, exists: true });
    }
    let copyFromId = null;
    if (body.copy_from_ym) {
      const src = await findMonth(user.household_id, cleanText(body.copy_from_ym, 7));
      if (src) copyFromId = src.id;
    }
    const month = await createMonth(user.household_id, ym, { copyFromId, seedDefaults: !copyFromId });
    return ok({ month: { id: month.id, ym: month.ym, closed: Boolean(month.closed) }, exists: false });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}

export async function PATCH(req) {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    const body = await readBody(req);
    const ym = cleanText(body.ym, 7);
    const month = await findMonth(user.household_id, ym);
    if (!month) return bad("Mois introuvable.", 404);
    const closed = Boolean(body.closed);
    await q(`UPDATE months SET closed = $1 WHERE id = $2 AND household_id = $3`, [
      closed,
      month.id,
      user.household_id,
    ]);
    return ok({ month: { id: month.id, ym: month.ym, closed } });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}
