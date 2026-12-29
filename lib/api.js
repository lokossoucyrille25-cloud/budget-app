import { getSessionUser } from "./auth";
import { getMonthByYm } from "./month";

export function ok(data, status = 200) {
  return Response.json(data, { status });
}

export function bad(message, status = 400) {
  return Response.json({ error: message }, { status });
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) return { user: null, res: bad("Non authentifié. Veuillez vous reconnecter.", 401) };
  return { user, res: null };
}

/** Lit le corps JSON de la requête (objet vide si invalide). */
export async function readBody(req) {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    return {};
  }
}

export function toNumber(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function cleanText(v, max = 120) {
  return String(v ?? "").trim().slice(0, max);
}

/** Retourne le mois (ligne) du foyer pour ym, ou null. */
export async function findMonth(householdId, ym) {
  if (!ym || !/^\d{4}-\d{2}$/.test(String(ym))) return null;
  return getMonthByYm(householdId, String(ym));
}

export function isClosed(month) {
  return Boolean(month?.closed);
}
