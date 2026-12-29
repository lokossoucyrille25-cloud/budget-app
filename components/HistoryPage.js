"use client";

import { useEffect, useState } from "react";
import { fcfa, ymLabel, MOIS_FR } from "@/lib/format";
import { VBarChart, LineChart } from "./Charts";

function shortYm(ym) {
  const [y, m] = ym.split("-");
  const name = MOIS_FR[Number(m) - 1] || "";
  return `${name.slice(0, 4)}. ${String(y).slice(2)}`;
}

export default function HistoryPage({ ym, data, api, toast, onChanged }) {
  const [history, setHistory] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    api("/api/history")
      .then((r) => {
        if (alive) setHistory(r.history);
      })
      .catch((err) => toast(err.message, "err"));
    return () => {
      alive = false;
    };
  }, [api, toast, data.month.closed, data.month.ym]);

  async function toggleClosed() {
    const next = !data.month.closed;
    if (next && !window.confirm(`Clôturer ${ymLabel(ym)} ? Le mois sera marqué comme terminé.`)) return;
    setBusy(true);
    try {
      await api("/api/months", "PATCH", { ym, closed: next });
      await onChanged();
      toast(next ? "Mois clôturé 🔒" : "Mois rouvert 🔓", "ok");
    } catch (err) {
      toast(err.message, "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>📈 Historique &amp; Évolution</h1>
          <div className="caption">Comparez vos mois et suivez votre taux d&apos;épargne</div>
        </div>
        <button
          type="button"
          className={`btn ${data.month.closed ? "btn-ghost" : "btn-danger"}`}
          onClick={toggleClosed}
          disabled={busy}
        >
          {data.month.closed
            ? `🔓 Rouvrir ${ymLabel(ym)}`
            : `🔒 Clôturer ${ymLabel(ym)}`}
        </button>
      </div>

      {!history ? (
        <div className="card">
          <div className="empty">Chargement de l&apos;historique…</div>
        </div>
      ) : history.length === 0 ? (
        <div className="card">
          <div className="empty">Aucun mois enregistré pour le moment.</div>
        </div>
      ) : (
        <>
          <div className="card">
            <h2>Revenus, dépenses et solde par mois</h2>
            <div style={{ marginTop: 10 }}>
              <VBarChart
                items={history.map((h) => ({
                  label: shortYm(h.ym),
                  values: [
                    { name: "Revenus", value: h.tot_rev, color: "#2ecc71" },
                    { name: "Dépenses", value: h.tot_dep, color: "#e74c3c" },
                    { name: "Solde", value: h.solde, color: "#3498db" },
                  ],
                }))}
              />
            </div>
          </div>

          <div className="card">
            <h2>Évolution du taux d&apos;épargne</h2>
            <div style={{ marginTop: 10 }}>
              <LineChart
                points={history.map((h) => ({
                  label: ymLabel(h.ym),
                  short: shortYm(h.ym),
                  value: h.taux_epargne,
                }))}
              />
            </div>
          </div>

          <div className="card">
            <h2>Détail des mois</h2>
            <div className="tbl-wrap" style={{ marginTop: 10 }}>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Mois</th>
                    <th className="num">Revenus</th>
                    <th className="num">Charges fixes</th>
                    <th className="num">Dép. variables</th>
                    <th className="num">Total dépenses</th>
                    <th className="num">Solde</th>
                    <th className="num">Taux</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.ym} style={h.ym === ym ? { background: "#f2f6ff" } : undefined}>
                      <td style={{ fontWeight: h.ym === ym ? 800 : 600 }}>{ymLabel(h.ym)}</td>
                      <td className="num">{fcfa(h.tot_rev)}</td>
                      <td className="num">{fcfa(h.tot_cf)}</td>
                      <td className="num">{fcfa(h.tot_var_real)}</td>
                      <td className="num">{fcfa(h.tot_dep)}</td>
                      <td className={`num ${h.solde >= 0 ? "up" : "down"}`} style={{ fontWeight: 700 }}>
                        {fcfa(h.solde)}
                      </td>
                      <td className="num">{h.taux_epargne.toFixed(1)} %</td>
                      <td>
                        <span className="pill">{h.closed ? "🔒 Clôturé" : "🟢 Ouvert"}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
