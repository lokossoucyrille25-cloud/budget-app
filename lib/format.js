export const MOIS_FR = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

export const KINDS = {
  certificat: "🩺 Certificats Médicaux",
  garde: "🌙 Gardes & Astreintes",
  autre: "💼 Autres Revenus",
};

export const KIND_ORDER = ["certificat", "garde", "autre"];

export function fcfa(x) {
  const n = Math.round(Number(x) || 0);
  return `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} FCFA`;
}

export function num(x) {
  return Math.round(Number(x) || 0);
}

export function ymLabel(ym) {
  if (!ym) return "";
  const [y, m] = ym.split("-");
  return `${MOIS_FR[Number(m) - 1]} ${y}`;
}

export function currentYm() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function nextYm(ym) {
  let [y, m] = ym.split("-").map(Number);
  m += 1;
  if (m === 13) {
    y += 1;
    m = 1;
  }
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}`;
}

/** Extrait des montants de SMS Mobile Money (Orange Money, Wave, MTN MoMo, Moov…). */
export function parseSms(text) {
  const results = [];
  for (const rawLine of String(text || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    let m = line.match(/(\d[\d\s .,]{2,})\s*(?:FCFA|F\s?CFA|XOF|francs?)/i);
    if (!m) {
      m = line.match(
        /(?:montant|somme|pay[ée]|d[ée]bit|achat|transaction|re[çc]u|envoy[ée])[^\d]{0,20}(\d[\d\s .,]{2,})/i
      );
    }
    if (!m) continue;
    const raw = m[1]
      .replace(/[   ]/g, "")
      .replace(/(\d),(\d{3})(?!\d)/g, "$1$2")
      .replace(/,/g, ".");
    const val = parseFloat(raw);
    if (!(val > 0)) continue;
    const lm = line.match(
      /(?<![A-Za-zÀ-ÿ])(?:chez|[àa]|pour|marchand|b[ée]n[ée]ficiaire)\s+([A-Za-zÀ-ÿ' -]{2,30})/i
    );
    const label = lm ? lm[1].trim() : line.slice(0, 45);
    results.push({ amount: val, note: label, include: true });
  }
  return results;
}
