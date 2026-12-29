import { q } from "@/lib/db";
import { requireUser, ok, bad, readBody, cleanText, toNumber, findMonth } from "@/lib/api";
import { computeMonth } from "@/lib/month";

export const dynamic = "force-dynamic";

export async function PUT(req) {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    const body = await readBody(req);
    const month = await findMonth(user.household_id, cleanText(body.ym, 7));
    if (!month) return bad("Mois introuvable.", 404);
    if (!Array.isArray(body.rows)) return bad("Données invalides.");

    const rows = [];
    for (const r of body.rows) {
      const label = cleanText(r?.label, 100);
      if (!label) continue;
      const amount = Math.max(toNumber(r?.amount, 0), 0);
      const note = cleanText(r?.note, 200);
      const recurring = r?.recurring === undefined ? true : Boolean(r.recurring);
      rows.push([month.id, label, Math.round(amount * 10000) / 10000, note, recurring]);
    }

    await q(`DELETE FROM fixed_charges WHERE month_id = $1`, [month.id]);
    for (const row of rows) {
      await q(
        `INSERT INTO fixed_charges (month_id, label, amount, note, recurring)
         VALUES ($1, $2, $3, $4, $5)`,
        row
      );
    }
    const data = await computeMonth(month);
    return ok({ data });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}
