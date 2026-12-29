"use client";

import { useEffect, useState } from "react";
import { fcfa } from "@/lib/format";
import { SimpleBars } from "./Charts";

export default function FixedPage({ data, mutate, toast }) {
  const ym = data.month.ym;
  const T = data.totals;
  const [draft, setDraft] = useState([]);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDraft(
      data.fixed.map((f) => ({
        label: f.label,
        amount: f.amount,
        note: f.note,
        recurring: f.recurring,
      }))
    );
    setDirty(false);
  }, [data]);

  function update(i, patch) {
    const next = [...draft];
    next[i] = { ...next[i], ...patch };
    setDraft(next);
    setDirty(true);
  }

  function addRow() {
    setDraft([...draft, { label: "", amount: 0, note: "", recurring: true }]);
    setDirty(true);
  }

  function removeRow(i) {
    setDraft(draft.filter((_, j) => j !== i));
    setDirty(true);
  }

  async function save() {
    setBusy(true);
    try {
      await mutate("/api/fixed", "PUT", { ym, rows: draft });
      setDirty(false);
      toast("Charges fixes enregistrées ✅", "ok");
    } catch (err) {
      toast(err.message, "err");
    } finally {
      setBusy(false);
    }
  }

  const total = draft.reduce((s, r) => s + (Number(r.amount) || 0), 0);

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>🏠 Charges Fixes</h1>
          <div className="caption">
            {fcfa(T.tot_cf)} ce mois • {data.fixed.length} poste(s)
          </div>
        </div>
      </div>

      {data.month.closed && (
        <div className="closed-banner">
          🔒 Ce mois est clôturé. Rouvrez-le depuis l&apos;Historique pour le modifier.
        </div>
      )}

      <div className="card">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Poste</th>
                <th className="num" style={{ width: 140 }}>Montant (FCFA)</th>
                <th>Note</th>
                <th style={{ width: 92 }}>Récurrent</th>
                <th style={{ width: 52 }}></th>
              </tr>
            </thead>
            <tbody>
              {draft.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="empty">Aucune charge fixe. Ajoutez-en une ci-dessous.</div>
                  </td>
                </tr>
              ) : (
                draft.map((r, i) => (
                  <tr key={i}>
                    <td>
                      <input
                        className="inp inp-sm"
                        value={r.label}
                        onChange={(e) => update(i, { label: e.target.value })}
                        placeholder="Ex : Loyer"
                      />
                    </td>
                    <td className="num">
                      <input
                        className="inp inp-sm"
                        type="number"
                        min="0"
                        step="500"
                        value={r.amount}
                        onChange={(e) => update(i, { amount: e.target.value })}
                        style={{ width: 120, textAlign: "right" }}
                      />
                    </td>
                    <td>
                      <input
                        className="inp inp-sm"
                        value={r.note}
                        onChange={(e) => update(i, { note: e.target.value })}
                        placeholder="Optionnel"
                      />
                    </td>
                    <td>
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={Boolean(r.recurring)}
                          onChange={(e) => update(i, { recurring: e.target.checked })}
                        />
                        <span>Chaque mois</span>
                      </label>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => removeRow(i)}
                        title="Supprimer"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr>
                <td style={{ fontWeight: 700 }}>Total charges fixes</td>
                <td className="num" style={{ fontWeight: 800 }}>
                  {fcfa(total)}
                </td>
                <td colSpan={3}></td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <button type="button" className="btn btn-ghost" onClick={addRow}>
            ➕ Ajouter une charge
          </button>
          <button type="button" className="btn btn-success" onClick={save} disabled={busy || !dirty}>
            {busy ? "Enregistrement…" : "💾 Enregistrer"}
          </button>
        </div>
      </div>

      <div className="card">
        <h2>Répartition des charges fixes</h2>
        <div style={{ marginTop: 10 }}>
          <SimpleBars
            items={draft
              .filter((r) => Number(r.amount) > 0)
              .map((r) => ({ name: r.label || "(sans nom)", value: Number(r.amount) }))}
          />
        </div>
      </div>
    </div>
  );
}
