import { q, q1, insertMany } from "./db";
import { DEFAULT_CATEGORIES, DEFAULT_FIXED, DEFAULT_INCOMES } from "./defaults";

/** Crée un mois (idempotent). copyFromId : copie budgets, charges récurrentes et revenus. */
export async function createMonth(householdId, ym, { copyFromId = null, seedDefaults = false } = {}) {
  await q(
    `INSERT INTO months (household_id, ym) VALUES ($1, $2)
     ON CONFLICT (household_id, ym) DO NOTHING`,
    [householdId, ym]
  );
  const month = await q1(`SELECT id, household_id, ym, closed FROM months WHERE household_id = $1 AND ym = $2`, [
    householdId,
    ym,
  ]);
  if (!month) throw new Error("Impossible de créer le mois.");

  if (copyFromId) {
    await q(
      `INSERT INTO month_budgets (month_id, category_id, planned)
       SELECT $1, category_id, planned FROM month_budgets WHERE month_id = $2
       ON CONFLICT DO NOTHING`,
      [month.id, copyFromId]
    );
    await q(
      `INSERT INTO fixed_charges (month_id, label, amount, note, recurring)
       SELECT $1, label, amount, note, recurring FROM fixed_charges
       WHERE month_id = $2 AND recurring = TRUE ORDER BY id`,
      [month.id, copyFromId]
    );
    await q(
      `INSERT INTO incomes (month_id, kind, label, quantity, unit_price)
       SELECT $1, kind, label, 0, unit_price FROM incomes WHERE month_id = $2 ORDER BY id`,
      [month.id, copyFromId]
    );
  } else if (seedDefaults) {
    const existing = await q1(`SELECT 1 AS x FROM month_budgets WHERE month_id = $1 LIMIT 1`, [month.id]);
    if (!existing) {
      await seedMonthDefaults(householdId, month.id);
    }
  }
  return month;
}

export async function seedMonthDefaults(householdId, monthId) {
  for (const [name, budget] of DEFAULT_CATEGORIES) {
    let cat = await q1(`SELECT id FROM categories WHERE household_id = $1 AND name = $2`, [householdId, name]);
    if (!cat) {
      cat = await q1(
        `INSERT INTO categories (household_id, name, position)
         VALUES ($1, $2, (SELECT COALESCE(MAX(position), -1) + 1 FROM categories WHERE household_id = $1))
         RETURNING id`,
        [householdId, name]
      );
    }
    await q(
      `INSERT INTO month_budgets (month_id, category_id, planned) VALUES ($1, $2, $3)
       ON CONFLICT (month_id, category_id) DO UPDATE SET planned = EXCLUDED.planned`,
      [monthId, cat.id, budget]
    );
  }
  await insertMany(
    "fixed_charges",
    ["month_id", "label", "amount", "note", "recurring"],
    DEFAULT_FIXED.map(([label, amount, note]) => [monthId, label, amount, note, true])
  );
  await insertMany(
    "incomes",
    ["month_id", "kind", "label", "quantity", "unit_price"],
    DEFAULT_INCOMES.map(([kind, label, qty, price]) => [monthId, kind, label, qty, price])
  );
}

export async function getMonthByYm(householdId, ym) {
  return q1(`SELECT id, household_id, ym, closed FROM months WHERE household_id = $1 AND ym = $2`, [
    householdId,
    ym,
  ]);
}

export async function getMonthById(id, householdId) {
  return q1(`SELECT id, household_id, ym, closed FROM months WHERE id = $1 AND household_id = $2`, [
    id,
    householdId,
  ]);
}

/** Calcule toutes les données d'un mois (catégories, dépenses, revenus, charges, totaux). */
export async function computeMonth(month) {
  const mid = month.id;
  const hid = month.household_id;

  const cats = await q(
    `SELECT c.id, c.name, COALESCE(mb.planned, 0)::float8 AS planned
     FROM categories c
     LEFT JOIN month_budgets mb ON mb.category_id = c.id AND mb.month_id = $1
     WHERE c.household_id = $2
     ORDER BY c.position, c.id`,
    [mid, hid]
  );
  const catName = Object.fromEntries(cats.map((c) => [c.id, c.name]));
  void catName;

  const expRows = await q(
    `SELECT id, category_id, day, amount::float8 AS amount, note
     FROM expenses WHERE month_id = $1 ORDER BY day, id`,
    [mid]
  );
  const realized = {};
  for (const c of cats) realized[c.id] = 0;
  for (const e of expRows) {
    realized[e.category_id] = (realized[e.category_id] || 0) + Number(e.amount);
  }

  const categories = cats.map((c) => {
    const planned = Number(c.planned) || 0;
    const real = realized[c.id] || 0;
    const pct = planned > 0 ? (real / planned) * 100 : real > 0 ? 100 : 0;
    return {
      id: c.id,
      name: c.name,
      planned,
      realized: real,
      ecart: planned - real,
      pct,
    };
  });

  const incRows = await q(
    `SELECT id, kind, label, quantity::float8 AS quantity, unit_price::float8 AS unit_price
     FROM incomes WHERE month_id = $1 ORDER BY id`,
    [mid]
  );
  const incomes = incRows.map((r) => ({
    id: r.id,
    kind: r.kind,
    label: r.label,
    quantity: Number(r.quantity) || 0,
    unit_price: Number(r.unit_price) || 0,
    total: (Number(r.quantity) || 0) * (Number(r.unit_price) || 0),
  }));

  const fcRows = await q(
    `SELECT id, label, amount::float8 AS amount, note, recurring
     FROM fixed_charges WHERE month_id = $1 ORDER BY id`,
    [mid]
  );
  const fixed = fcRows.map((r) => ({
    id: r.id,
    label: r.label,
    amount: Number(r.amount) || 0,
    note: r.note || "",
    recurring: Boolean(r.recurring),
  }));

  const sumKind = (k) => incomes.filter((i) => i.kind === k).reduce((s, i) => s + i.total, 0);
  const tot_cert = sumKind("certificat");
  const tot_gardes = sumKind("garde");
  const tot_autres = sumKind("autre");
  const tot_rev = tot_cert + tot_gardes + tot_autres;
  const tot_cf = fixed.reduce((s, f) => s + f.amount, 0);
  const tot_var_prevu = categories.reduce((s, c) => s + c.planned, 0);
  const tot_var_real = categories.reduce((s, c) => s + c.realized, 0);
  const tot_dep = tot_cf + tot_var_real;
  const solde = tot_rev - tot_dep;
  const taux_epargne = tot_rev > 0 ? (solde / tot_rev) * 100 : 0;

  return {
    month: { id: month.id, ym: month.ym, closed: Boolean(month.closed) },
    categories,
    expenses: expRows.map((e) => ({
      id: e.id,
      category_id: e.category_id,
      day: e.day,
      amount: Number(e.amount) || 0,
      note: e.note || "",
    })),
    incomes,
    fixed,
    totals: {
      tot_cert,
      tot_gardes,
      tot_autres,
      tot_rev,
      tot_cf,
      tot_var_prevu,
      tot_var_real,
      tot_dep,
      solde,
      taux_epargne,
    },
  };
}

/** Charge un mois par ym et renvoie ses données calculées. */
export async function loadMonth(householdId, ym) {
  const month = await getMonthByYm(householdId, ym);
  if (!month) return null;
  return computeMonth(month);
}

/** Renvoie le mois courant du foyer, en le créant (avec valeurs par défaut) si besoin. */
export async function ensureCurrentMonth(householdId) {
  const d = new Date();
  const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const existing = await getMonthByYm(householdId, ym);
  if (existing) return existing;
  const any = await q1(`SELECT id FROM months WHERE household_id = $1 LIMIT 1`, [householdId]);
  if (any) return createMonth(householdId, ym, { seedDefaults: true });
  return createMonth(householdId, ym, { seedDefaults: true });
}
