import { q, q1 } from "@/lib/db";
import { requireUser, ok, bad, readBody, cleanText, toNumber, findMonth } from "@/lib/api";
import { computeMonth } from "@/lib/month";

export const dynamic = "force-dynamic";

export async function POST(req) {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    const body = await readBody(req);
    const month = await findMonth(user.household_id, cleanText(body.ym, 7));
    if (!month) return bad("Mois introuvable.", 404);
    const name = cleanText(body.name, 60);
    const planned = Math.max(toNumber(body.planned, 0), 0);
    if (!name) return bad("Le nom de la catégorie est requis.");

    let cat = await q1(`SELECT id FROM categories WHERE household_id = $1 AND name = $2`, [
      user.household_id,
      name,
    ]);
    if (!cat) {
      cat = await q1(
        `INSERT INTO categories (household_id, name, position)
         VALUES ($1, $2, (SELECT COALESCE(MAX(position), -1) + 1 FROM categories WHERE household_id = $1))
         RETURNING id`,
        [user.household_id, name]
      );
    }
    await q(
      `INSERT INTO month_budgets (month_id, category_id, planned) VALUES ($1, $2, $3)
       ON CONFLICT (month_id, category_id) DO UPDATE SET planned = EXCLUDED.planned`,
      [month.id, cat.id, planned]
    );
    const data = await computeMonth(month);
    return ok({ data });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}

export async function PATCH(req) {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    const body = await readBody(req);
    const month = await findMonth(user.household_id, cleanText(body.ym, 7));
    if (!month) return bad("Mois introuvable.", 404);
    const id = toNumber(body.id, 0);
    const name = cleanText(body.name, 60);
    const planned = Math.max(toNumber(body.planned, 0), 0);
    if (!id) return bad("Catégorie introuvable.");
    if (!name) return bad("Le nom de la catégorie est requis.");

    const cat = await q1(`SELECT id FROM categories WHERE id = $1 AND household_id = $2`, [
      id,
      user.household_id,
    ]);
    if (!cat) return bad("Catégorie introuvable.", 404);

    try {
      await q(`UPDATE categories SET name = $1 WHERE id = $2 AND household_id = $3`, [
        name,
        id,
        user.household_id,
      ]);
    } catch (e) {
      if (String(e?.message || "").includes("duplicate key")) {
        return bad("Une catégorie porte déjà ce nom.");
      }
      throw e;
    }
    await q(
      `INSERT INTO month_budgets (month_id, category_id, planned) VALUES ($1, $2, $3)
       ON CONFLICT (month_id, category_id) DO UPDATE SET planned = EXCLUDED.planned`,
      [month.id, id, planned]
    );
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
    const month = await findMonth(user.household_id, cleanText(url.searchParams.get("ym"), 7));
    if (!month) return bad("Mois introuvable.", 404);
    if (!id) return bad("Catégorie introuvable.");

    const cat = await q1(`SELECT id, name FROM categories WHERE id = $1 AND household_id = $2`, [
      id,
      user.household_id,
    ]);
    if (!cat) return bad("Catégorie introuvable.", 404);

    const used = await q1(
      `SELECT 1 AS x FROM expenses e JOIN months m ON m.id = e.month_id
       WHERE e.category_id = $1 AND m.household_id = $2 LIMIT 1`,
      [id, user.household_id]
    );
    if (used) return bad(`« ${cat.name} » a des dépenses : suppression impossible.`);

    await q(`DELETE FROM month_budgets WHERE category_id = $1`, [id]);
    await q(`DELETE FROM categories WHERE id = $1 AND household_id = $2`, [id, user.household_id]);
    const data = await computeMonth(month);
    return ok({ data });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}
