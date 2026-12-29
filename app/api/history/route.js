import { q } from "@/lib/db";
import { requireUser, ok, bad } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    const rows = await q(
      `SELECT m.ym, m.closed,
              COALESCE((SELECT SUM(i.quantity * i.unit_price) FROM incomes i WHERE i.month_id = m.id), 0)::float8 AS tot_rev,
              COALESCE((SELECT SUM(f.amount) FROM fixed_charges f WHERE f.month_id = m.id), 0)::float8 AS tot_cf,
              COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.month_id = m.id), 0)::float8 AS tot_var_real
       FROM months m WHERE m.household_id = $1 ORDER BY m.ym`,
      [user.household_id]
    );
    const history = rows.map((r) => {
      const tot_rev = Number(r.tot_rev) || 0;
      const tot_cf = Number(r.tot_cf) || 0;
      const tot_var_real = Number(r.tot_var_real) || 0;
      const tot_dep = tot_cf + tot_var_real;
      const solde = tot_rev - tot_dep;
      const taux_epargne = tot_rev > 0 ? (solde / tot_rev) * 100 : 0;
      return {
        ym: r.ym,
        closed: Boolean(r.closed),
        tot_rev,
        tot_cf,
        tot_var_real,
        tot_dep,
        solde,
        taux_epargne,
      };
    });
    return ok({ history });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}
