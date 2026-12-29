import { q, q1 } from "@/lib/db";
import { requireUser, ok, bad, readBody, cleanText, toNumber, findMonth } from "@/lib/api";
import { computeMonth, getMonthById } from "@/lib/month";

export const dynamic = "force-dynamic";

async function categoryOk(categoryId, householdId) {
  const row = await q1(`SELECT id FROM categories WHERE id = $1 AND household_id = $2`, [
    categoryId,
    householdId,
  ]);
  return Boolean(row);
}

export async function POST(req) {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    const body = await readBody(req);
    const month = await findMonth(user.household_id, cleanText(body.ym, 7));
    if (!month) return bad("Mois introuvable.", 404);

    const rows = Array.isArray(body.rows) ? body.rows : [body];
    const clean = [];
    for (const r of rows) {
      const category_id = toNumber(r.category_id, 0);
      const day = Math.min(Math.max(Math.trunc(toNumber(r.day, 1)), 1), 31);
      const amount = toNumber(r.amount, 0);
      const note = cleanText(r.note, 200);
      if (!category_id || !(amount > 0)) continue;
      if (!(await categoryOk(category_id, user.household_id))) {
        return bad("Catégorie invalide.");
      }
      clean.push([month.id, category_id, day, amount, note, user.id]);
    }
    if (!clean.length) return bad("Le montant doit être supérieur à 0 et la catégorie valide.");

    for (const row of clean) {
      await q(
        `INSERT INTO expenses (month_id, category_id, day, amount, note, user_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        row
      );
    }
    const data = await computeMonth(month);
    return ok({ data, added: clean.length });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}

export async function PATCH(req) {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    const body = await readBody(req);
    const id = toNumber(body.id, 0);
    const category_id = toNumber(body.category_id, 0);
    const day = Math.min(Math.max(Math.trunc(toNumber(body.day, 1)), 1), 31);
    const amount = toNumber(body.amount, 0);
    const note = cleanText(body.note, 200);
    if (!id) return bad("Dépense introuvable.");
    if (!(amount > 0)) return bad("Le montant doit être supérieur à 0.");
    if (!(await categoryOk(category_id, user.household_id))) return bad("Catégorie invalide.");

    const updated = await q1(
      `UPDATE expenses e SET category_id = $1, day = $2, amount = $3, note = $4
       FROM months m
       WHERE e.id = $5 AND m.id = e.month_id AND m.household_id = $6
       RETURNING e.month_id`,
      [category_id, day, amount, note, id, user.household_id]
    );
    if (!updated) return bad("Dépense introuvable.", 404);
    const month = await getMonthById(updated.month_id, user.household_id);
    const data = await computeMonth(month);
    return ok({ data });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}

export async function DELETE(req) {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    const url = new URL(req.url);
    const id = toNumber(url.searchParams.get("id"), 0);
    if (!id) return bad("Dépense introuvable.");
    const deleted = await q1(
      `DELETE FROM expenses e
       USING months m
       WHERE e.id = $1 AND m.id = e.month_id AND m.household_id = $2
       RETURNING e.month_id`,
      [id, user.household_id]
    );
    if (!deleted) return bad("Dépense introuvable.", 404);
    const month = await getMonthById(deleted.month_id, user.household_id);
    const data = await computeMonth(month);
    return ok({ data });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}
