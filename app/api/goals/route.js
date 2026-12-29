import { q, q1 } from "@/lib/db";
import { requireUser, ok, bad, readBody, cleanText, toNumber } from "@/lib/api";

export const dynamic = "force-dynamic";

async function listGoals(householdId) {
  const rows = await q(
    `SELECT id, name, target::float8 AS target, saved::float8 AS saved, deadline
     FROM goals WHERE household_id = $1 ORDER BY id`,
    [householdId]
  );
  return rows.map((g) => ({
    id: g.id,
    name: g.name,
    target: Number(g.target) || 0,
    saved: Number(g.saved) || 0,
    deadline: g.deadline || null,
  }));
}

export async function GET() {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    return ok({ goals: await listGoals(user.household_id) });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}

export async function POST(req) {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    const body = await readBody(req);
    const name = cleanText(body.name, 100);
    const target = toNumber(body.target, 0);
    const saved = Math.max(toNumber(body.saved, 0), 0);
    const deadline = body.deadline ? cleanText(body.deadline, 20) : null;
    if (!name || !(target > 0)) return bad("Indiquez un nom et un montant cible > 0.");
    await q(
      `INSERT INTO goals (household_id, name, target, saved, deadline) VALUES ($1, $2, $3, $4, $5)`,
      [user.household_id, name, target, saved, deadline]
    );
    return ok({ goals: await listGoals(user.household_id) });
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
    if (!id) return bad("Objectif introuvable.");
    const goal = await q1(`SELECT id FROM goals WHERE id = $1 AND household_id = $2`, [
      id,
      user.household_id,
    ]);
    if (!goal) return bad("Objectif introuvable.", 404);

    if (body.saved !== undefined && body.saved !== null) {
      const saved = Math.max(toNumber(body.saved, 0), 0);
      await q(`UPDATE goals SET saved = $1 WHERE id = $2 AND household_id = $3`, [
        saved,
        id,
        user.household_id,
      ]);
    } else {
      const add = toNumber(body.add, 0);
      if (!(add > 0)) return bad("Montant à épargner invalide.");
      await q(`UPDATE goals SET saved = saved + $1 WHERE id = $2 AND household_id = $3`, [
        add,
        id,
        user.household_id,
      ]);
    }
    return ok({ goals: await listGoals(user.household_id) });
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
    if (!id) return bad("Objectif introuvable.");
    await q(`DELETE FROM goals WHERE id = $1 AND household_id = $2`, [id, user.household_id]);
    return ok({ goals: await listGoals(user.household_id) });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}
