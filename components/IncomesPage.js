"use client";

import { useEffect, useState } from "react";
import { fcfa, KINDS, KIND_ORDER } from "@/lib/format";

export default function IncomesPage({ data, mutate, toast }) {
  const ym = data.month.ym;
  const T = data.totals;
  const [kind, setKind] = useState("certificat");
  const [draft, setDraft] = useState([]);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const rows = data.incomes
      .filter((i) => i.kind === kind)
      .map((i) => ({
        label: i.label,
        quantity: i.quantity,
        unit_price: i.unit_price,
      }));
    setDraft(rows);
    setDirty(false);
  }, [data, kind]);

  function update(i, patch) {
    const next = [...draft];
    next[i] = { ...next[i], ...patch };
    setDraft(next);
    setDirty(true);
  }

  function addRow() {
    setDraft([...draft, { label: "", quantity: 1, unit_price: 0 }]);
    setDirty(true);
  }

  function removeRow(i) {
    setDraft(draft.filter((_, j) => j !== i));
    setDirty(true);
  }

  async function save() {
    setBusy(true);
    try {
      await mutate("/api/incomes", "PUT", { ym, kind, rows: draft });
      setDirty(false);
      toast("Revenus enregistrés ✅", "ok");
    } catch (err) {
      toast(err.message, "err");
    } finally {
      setBusy(false);
    }
  }

  const subtotal = draft.reduce(
    (s, r) => s + (Number(r.quantity) || 0) * (Number(r.unit_price) || 0),
    0
  );

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>💵 Revenus</h1>
          <div className="caption">
            Total du mois : {fcfa(T.tot_rev)} • Certificats {fcfa(T.tot_cert)} • Gardes{" "}
            {fcfa(T.tot_gardes)} • Autres {fcfa(T.tot_autres)}
          </div>
        </div>
      </div>

      {data.month.closed && (
        <div className="closed-banner">
          🔒 Ce mois est clôturé. Rouvrez-le depuis l&apos;Historique pour le modifier.
        </div>
      )}

      <div className="card">
        <div className="tabs">
          {KIND_ORDER.map((k) => (
            <button
              key={k}
              type="button"
              className={kind === k ? "active" : ""}
              onClick={() => setKind(k)}
            >
              {KINDS[k]}
            </button>
          ))}
        </div>

        <div className="tbl-wrap" style={{ marginTop: 12 }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Libellé</th>
                <th className="num" style={{ width: 100 }}>Quantité</th>
                <th className="num" style={{ width: 150 }}>Prix unitaire</th>
                <th className="num" style={{ width: 130 }}>Total</th>
                <th style={{ width: 52 }}></th>
              </tr>
            </thead>
            <tbody>
              {draft.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="empty">Aucune ligne pour ce type de revenu.</div>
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
                        placeholder="Libellé"
                      />
                    </td>
                    <td className="num">
                      <input
                        className="inp inp-sm"
                        type="number"
                        min="0"
                        step="1"
                        value={r.quantity}
                        onChange={(e) => update(i, { quantity: e.target.value })}
                        style={{ width: 76, textAlign: "right" }}
                      />
                    </td>
                    <td className="num">
                      <input
                        className="inp inp-sm"
                        type="number"
                        min="0"
                        step="500"
                        value={r.unit_price}
                        onChange={(e) => update(i, { unit_price: e.target.value })}
                        style={{ width: 120, textAlign: "right" }}
                      />
                    </td>
                    <td className="num" style={{ fontWeight: 700 }}>
                      {fcfa((Number(r.quantity) || 0) * (Number(r.unit_price) || 0))}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => removeRow(i)}
                        title="Supprimer la ligne"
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
                <td colSpan={3} style={{ fontWeight: 700 }}>
                  Sous-total {KINDS[kind]}
                </td>
                <td className="num" style={{ fontWeight: 800 }}>
                  {fcfa(subtotal)}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <button type="button" className="btn btn-ghost" onClick={addRow}>
            ➕ Ajouter une ligne
          </button>
          <button type="button" className="btn btn-success" onClick={save} disabled={busy || !dirty}>
            {busy ? "Enregistrement…" : "💾 Enregistrer"}
          </button>
        </div>
      </div>
    </div>
  );
}
