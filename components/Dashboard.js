"use client";

import { fcfa, ymLabel } from "@/lib/format";
import { Donut, BudgetBars, Gauge } from "./Charts";

export default function Dashboard({ data, householdName, goals }) {
  const T = data.totals;
  const cats = data.categories;

  const depassees = cats.filter((c) => c.planned > 0 && c.realized > c.planned).map((c) => c.name);
  const proches = cats
    .filter((c) => c.planned > 0 && c.realized >= 0.8 * c.planned && c.realized <= c.planned)
    .map((c) => c.name);

  const badges = [];
  if (T.tot_rev > 0) badges.push(["🚀", "Premier pas", "Revenus enregistrés"]);
  if (T.solde > 0) badges.push(["💚", "Dans le vert", "Solde positif ce mois"]);
  if (T.tot_rev > 0 && T.taux_epargne >= 20)
    badges.push(["🏆", "Épargnant 20 %", "Épargne ≥ 20 % des revenus"]);
  if (cats.length && cats.some((c) => c.planned > 0) && cats.every((c) => c.realized <= c.planned))
    badges.push(["🛡️", "Discipline", "Aucun budget dépassé"]);
  if (data.month.closed) badges.push(["✅", "Mois clôturé", "Mois bouclé et archivé"]);
  if ((goals || []).some((g) => g.target > 0 && g.saved >= g.target))
    badges.push(["🎯", "Objectif atteint", "Un objectif d'épargne est financé"]);

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>📊 Tableau de Bord Financier</h1>
          <div className="caption">
            {ymLabel(data.month.ym)} • {householdName}
          </div>
        </div>
      </div>

      <div className="grid grid-5">
        <div className="metric green">
          <div className="m-label">💵 Revenus</div>
          <div className="m-value">{fcfa(T.tot_rev)}</div>
          <div className="m-sub">Total du mois</div>
        </div>
        <div className="metric red">
          <div className="m-label">🏠 Charges Fixes</div>
          <div className="m-value">{fcfa(T.tot_cf)}</div>
          <div className="m-sub">{data.fixed.length} poste(s)</div>
        </div>
        <div className="metric blue">
          <div className="m-label">🛒 Dép. Variables</div>
          <div className="m-value">{fcfa(T.tot_var_real)}</div>
          <div className="m-sub">Budget : {fcfa(T.tot_var_prevu)}</div>
        </div>
        <div className="metric red">
          <div className="m-label">📉 Total Dép.</div>
          <div className="m-value">{fcfa(T.tot_dep)}</div>
          <div className="m-sub">Fixes + variables</div>
        </div>
        <div className={`metric ${T.solde >= 0 ? "green" : "red"}`}>
          <div className="m-label">💰 Solde</div>
          <div className="m-value">{fcfa(T.solde)}</div>
          <div className="m-sub">{T.taux_epargne.toFixed(1)} % d&apos;épargne</div>
        </div>
      </div>

      <div>
        {T.solde < 0 && (
          <div className="alert err">⚠️ Déficit de {fcfa(Math.abs(T.solde))} ce mois-ci !</div>
        )}
        {T.solde >= 0 && T.tot_rev > 0 && T.taux_epargne < 10 && (
          <div className="alert warn">
            📌 Taux d&apos;épargne faible (&lt; 10 %). Objectif recommandé : 20 %.
          </div>
        )}
        {T.tot_rev > 0 && T.taux_epargne >= 10 && (
          <div className="alert ok">
            ✅ Bonne santé financière ! Épargne : {fcfa(T.solde)} ({T.taux_epargne.toFixed(1)} %)
          </div>
        )}
        {T.tot_rev === 0 && T.tot_dep === 0 && (
          <div className="alert info">
            👋 Bienvenue ! Commencez par saisir vos revenus, puis vos dépenses et charges fixes.
          </div>
        )}
        {depassees.map((name) => (
          <div className="alert err" key={name}>
            🚨 Budget « {name} » dépassé !
          </div>
        ))}
        {proches.length > 0 && (
          <div className="alert warn">
            ⏳ Budgets presque atteints (≥ 80 %) : {proches.join(", ")}
          </div>
        )}
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Répartition des dépenses</h2>
          {T.tot_cf + T.tot_var_real > 0 ? (
            <Donut
              slices={[
                { label: "Charges Fixes", value: T.tot_cf, color: "#e74c3c" },
                { label: "Dépenses Variables", value: T.tot_var_real, color: "#3498db" },
              ]}
            />
          ) : (
            <div className="empty">Aucune dépense enregistrée pour ce mois.</div>
          )}
        </div>
        <div className="card">
          <h2>Budget Prévu vs Réalisé</h2>
          <BudgetBars categories={cats} />
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Jauge Capacité d&apos;Épargne</h2>
          <Gauge value={T.taux_epargne} />
        </div>
        <div className="card">
          <h2>🏅 Badges</h2>
          {badges.length ? (
            <div className="badges">
              {badges.map(([icon, title, desc]) => (
                <div className="badge" key={title}>
                  <div className="b-icon">{icon}</div>
                  <div className="b-title">{title}</div>
                  <div className="b-desc">{desc}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty">
              Saisissez vos revenus et dépenses pour débloquer vos premiers badges.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
