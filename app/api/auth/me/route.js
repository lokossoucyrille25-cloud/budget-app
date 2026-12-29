import { getSessionUser } from "@/lib/auth";
import { ok, bad } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return bad("Non authentifié.", 401);
    return ok({ user });
  } catch (e) {
    return bad("Erreur serveur : " + (e?.message || "inconnue"), 500);
  }
}
