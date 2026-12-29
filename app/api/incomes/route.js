import { q } from "@/lib/db";
import { requireUser, ok, bad, readBody, cleanText, toNumber, findMonth } from "@/lib/api";
import { computeMonth } from "@/lib/month";

export const dynamic = "force-dynamic";

const VALID_KINDS = ["certificat", "garde", "autre"];

export async function PUT(req) {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    const body = await readBody(req);
    const month = await findMonth(user.household_id, cleanText(body.ym, 7));
    if (!month) return bad("Mois introuvable.", 404);
    const kind = cleanText(body.kind, 20);
    if (!VALID_KINDS.includes(kind)) return bad("Type de revenu invalide.");
    if (!Array.isArray(body.rows)) return bad("Données invalides.");

    const rows = [];
    for (const r of body.rows) {
      const label = cleanText(r?.label, 100);
      if (!label) continue;
      const quantity = Math.max(toNumber(r?.quantity, 0), 0);
      const unit_price = Math.max(toNumber(r?.unit_price, 0), 0);
      rows.push([month.id, kind, label, Math.round(quantity * 10000) / 10000, Math.round(unit_price * 10000) / 10000, user.id]);
    }

    await q(`DELETE FROM incomes WHERE month_id = $1 AND kind = $2`, [month.id, kind]);
    for (const row of rows) {
      await q(
        `INSERT INTO incomes (month_id, kind, label, quantity, unit_price, user_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        row
      );
    }
    const data = await computeMonth(month);
    return ok({ data });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}
