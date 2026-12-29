import { requireUser, ok, bad, findMonth } from "@/lib/api";import { computeMonth } from "@/lib/month";
import { currentYm } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const { user, res } = await requireUser();
  if (res) return res;
  try {
    const url = new URL(req.url);
    const ym = url.searchParams.get("ym") || currentYm();
    const month = await findMonth(user.household_id, ym);
    if (!month) return bad("Mois introuvable.", 404);
    const data = await computeMonth(month);
    return ok(data);
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}
