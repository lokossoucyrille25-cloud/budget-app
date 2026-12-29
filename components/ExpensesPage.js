"use client";

import { useEffect, useState } from "react";
import { fcfa, parseSms, currentYm } from "@/lib/format";
import { Heatmap } from "./Charts";

function defaultDay(ym) {
  if (ym === currentYm()) return new Date().getDate();
  return 1;
}

export default function ExpensesPage({ data, mutate, toast }) {
  const ym = data.month.ym;
  const cats = data.categories;
  const expenses = data.expenses;
  const T = data.totals;
  const catName = Object.fromEntries(cats.map((c) => [c.id, c.name]));

  const [amount, setAmount] = useState("");
  const [catId, setCatId] = useState(cats[0]?.id ?? "");
  const [day, setDay] = useState(defaultDay(ym));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const [smsText, setSmsText] = useState("");
  const [smsCands, setSmsCands] = useState(null);
  const [smsBusy, setSmsBusy] = useState(false);

  const [newCatName, setNewCatName] = useState("");
  const [newCatBudget, setNewCatBudget] = useState("");

  useEffect(() => {
    if (!cats.some((c) => c.id === Number(catId))) {
      setCatId(cats[0]?.id ?? "");
    }
  }, [cats, catId]);

  useEffect(() => {
    setDay(defaultDay(ym));
    setSmsCands(null);
  }, [ym]);

  async function addExpense(e) {
    e.preventDefault();
    const amt = Number(amount);
    if (!(amt > 0)) {
      toast("Le montant doit être supérieur à 0.", "err");
      return;
    }
    if (!catId) {
      toast("Créez d'abord une catégorie de budget.", "err");
      return;
    }
    setBusy(true);
    try {
      await mutate("/api/expenses", "POST", {
        ym,
        category_id: Number(catId),
        day: Math.min(Math.max(Number(day) || 1, 1), 31),
        amount: amt,
        note,
      });
      setAmount("");
      setNote("");
      toast("Dépense ajoutée ✅", "ok");
    } catch (err) {
      toast(err.message, "err");
    } finally {
      setBusy(false);
    }
  }

  async function addCategory(e) {
    e.preventDefault();
    if (!newCatName.trim()) {
      toast("Le nom de la catégorie est requis.", "err");
      return;
    }
    try {
      await mutate("/api/categories", "POST", {
        ym,
        name: newCatName.trim(),
        planned: Number(newCatBudget) || 0,
      });
      setNewCatName("");
      setNewCatBudget("");
      toast("Catégorie ajoutée ✅", "ok");
    } catch (err) {
      toast(err.message, "err");
    }
  }

  function analyzeSms() {
    const parsed = parseSms(smsText);
    if (!parsed.length) {
      toast("Aucun montant détecté dans le texte.", "err");
      setSmsCands(null);
      return;
    }
    setSmsCands(parsed.map((c) => ({ ...c, category_id: cats[0]?.id ?? "" })));
  }

  async function importSms() {
    const rows = (smsCands || [])
      .filter((c) => c.include && Number(c.amount) > 0 && c.category_id)
      .map((c) => ({
        category_id: Number(c.category_id),
        day: defaultDay(ym),
        amount: Number(c.amount),
        note: c.note,
      }));
    if (!rows.length) {
      toast("Aucune dépense sélectionnée.", "err");
      return;
    }
    setSmsBusy(true);
    try {
      const res = await mutate("/api/expenses", "POST", { ym, rows });
      setSmsCands(null);
      setSmsText("");
      toast(`${res.added || rows.length} dépense(s) importée(s) ! ✅`, "ok");
    } catch (err) {
      toast(err.message, "err");
    } finally {
      setSmsBusy(false);
    }
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>💸 Dépenses Variables</h1>
          <div className="caption">
            {fcfa(T.tot_var_real)} réalisés sur {fcfa(T.tot_var_prevu)} prévus
          </div>
        </div>
      </div>

      {data.month.closed && (
        <div className="closed-banner">
          🔒 Ce mois est clôturé. Rouvrez-le depuis l&apos;Historique pour le modifier.
        </div>
      )}

      <div className="card">
        <h2>➕ Saisie rapide d&apos;une dépense</h2>
        {cats.length === 0 ? (
          <div className="alert warn">Créez d&apos;abord une catégorie de budget ci-dessous.</div>
        ) : (
          <form className="form-row" onSubmit={addExpense} style={{ marginTop: 10 }}>
            <div className="field narrow">
              <label>Montant (FCFA)</label>
              <input
                className="inp"
                type="number"
                min="0"
                step="500"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
              />
            </div>
            <div className="field">
              <label>Catégorie</label>
              <select className="inp" value={catId} onChange={(e) => setCatId(e.target.value)}>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field narrow">
              <label>Jour</label>
              <input
                className="inp"
                type="number"
                min="1"
                max="31"
                value={day}
                onChange={(e) => setDay(e.target.value)}
              />
            </div>
            <div className="field grow">
              <label>Note (optionnel)</label>
              <input
                className="inp"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex : marché, taxi…"
              />
            </div>
            <button className="btn" type="submit" disabled={busy}>
              {busy ? "Ajout…" : "Ajouter la dépense"}
            </button>
          </form>
        )}
      </div>

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>
          <h2>🧾 Dépenses du mois</h2>
          <span className="pill">{expenses.length} dépense(s)</span>
        </div>
        {expenses.length === 0 ? (
          <div className="empty">Aucune dépense enregistrée. Utilisez la saisie rapide ci-dessus.</div>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: 74 }}>Jour</th>
                  <th>Catégorie</th>
                  <th className="num" style={{ width: 130 }}>Montant</th>
                  <th>Note</th>
                  <th style={{ width: 84 }}></th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((exp) => (
                  <ExpenseRow
                    key={exp.id}
                    exp={exp}
                    cats={cats}
                    mutate={mutate}
                    toast={toast}
                    ym={ym}
                  />
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={2} style={{ fontWeight: 700 }}>
                    Total dépenses variables
                  </td>
                  <td className="num" style={{ fontWeight: 800 }}>
                    {fcfa(T.tot_var_real)}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h2>🗂️ Catégories &amp; Budgets prévus</h2>
        <div className="tbl-wrap" style={{ marginTop: 10 }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Catégorie</th>
                <th className="num" style={{ width: 150 }}>Budget prévu (FCFA)</th>
                <th className="num" style={{ width: 130 }}>Réalisé</th>
                <th style={{ width: 84 }}></th>
              </tr>
            </thead>
            <tbody>
              {cats.map((cat) => (
                <CategoryRow key={cat.id} cat={cat} mutate={mutate} toast={toast} ym={ym} />
              ))}
            </tbody>
          </table>
        </div>
        <form className="form-row" onSubmit={addCategory} style={{ marginTop: 12 }}>
          <div className="field grow">
            <label>Nouvelle catégorie</label>
            <input
              className="inp"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Ex : Éducation"
            />
          </div>
          <div className="field narrow">
            <label>Budget (FCFA)</label>
            <input
              className="inp"
              type="number"
              min="0"
              step="500"
              value={newCatBudget}
              onChange={(e) => setNewCatBudget(e.target.value)}
              placeholder="0"
            />
          </div>
          <button className="btn btn-ghost" type="submit">
            ➕ Ajouter une catégorie
          </button>
        </form>
      </div>

      {cats.length > 0 && (
        <div className="card">
          <h2>🗓️ Heatmap des dépenses journalières</h2>
          <div style={{ marginTop: 10 }}>
            <Heatmap categories={cats} expenses={expenses} />
          </div>
        </div>
      )}

      <div className="card">
        <h2>📱 Importer des dépenses depuis des SMS Mobile Money</h2>
        <p className="caption" style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
          Collez un ou plusieurs SMS (Orange Money, Wave, MTN MoMo, Moov…) : les montants et
          libellés seront détectés automatiquement.
        </p>
        <textarea
          className="inp"
          rows={4}
          value={smsText}
          onChange={(e) => setSmsText(e.target.value)}
          placeholder="Ex : Achat chez BOUTIQUE ALI 2500 FCFA le 12/12 …"
        />
        <div style={{ marginTop: 10 }}>
          <button type="button" className="btn btn-ghost" onClick={analyzeSms}>
            🔍 Analyser les SMS
          </button>
        </div>

        {smsCands && smsCands.length > 0 && cats.length > 0 && (
          <div style={{ marginTop: 14 }}>
            <div className="sms-list">
              {smsCands.map((c, i) => (
                <div className="sms-row" key={i}>
                  <input
                    type="checkbox"
                    checked={c.include}
                    onChange={(e) => {
                      const next = [...smsCands];
                      next[i] = { ...c, include: e.target.checked };
                      setSmsCands(next);
                    }}
                    aria-label="Inclure"
                  />
                  <input
                    className="inp inp-sm"
                    type="number"
                    min="0"
                    step="100"
                    value={c.amount}
                    onChange={(e) => {
                      const next = [...smsCands];
                      next[i] = { ...c, amount: e.target.value };
                      setSmsCands(next);
                    }}
                    aria-label="Montant"
                  />
                  <select
                    className="inp inp-sm"
                    value={c.category_id}
                    onChange={(e) => {
                      const next = [...smsCands];
                      next[i] = { ...c, category_id: e.target.value };
                      setSmsCands(next);
                    }}
                    aria-label="Catégorie"
                  >
                    {cats.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  <input
                    className="inp inp-sm"
                    value={c.note}
                    onChange={(e) => {
                      const next = [...smsCands];
                      next[i] = { ...c, note: e.target.value };
                      setSmsCands(next);
                    }}
                    aria-label="Note"
                  />
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => setSmsCands(smsCands.filter((_, j) => j !== i))}
                    title="Retirer"
                  >
                    🗑️
                  </button>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 12 }}>
              <button type="button" className="btn btn-success" onClick={importSms} disabled={smsBusy}>
                {smsBusy ? "Import…" : "✅ Ajouter les dépenses sélectionnées"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ExpenseRow({ exp, cats, mutate, toast, ym }) {
  const [day, setDay] = useState(exp.day);
  const [catId, setCatId] = useState(exp.category_id);
  const [amount, setAmount] = useState(exp.amount);
  const [note, setNote] = useState(exp.note);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setDay(exp.day);
    setCatId(exp.category_id);
    setAmount(exp.amount);
    setNote(exp.note);
  }, [exp.id, exp.day, exp.category_id, exp.amount, exp.note]);

  const dirty =
    Number(day) !== exp.day ||
    Number(catId) !== exp.category_id ||
    Number(amount) !== exp.amount ||
    note !== exp.note;

  async function save() {
    setBusy(true);
    try {
      await mutate("/api/expenses", "PATCH", {
        id: exp.id,
        category_id: Number(catId),
        day: Math.min(Math.max(Number(day) || 1, 1), 31),
        amount: Number(amount) || 0,
        note,
      });
      toast("Dépense mise à jour ✅", "ok");
    } catch (err) {
      toast(err.message, "err");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm("Supprimer cette dépense ?")) return;
    setBusy(true);
    try {
      await mutate(`/api/expenses?id=${exp.id}`, "DELETE");
      toast("Dépense supprimée.", "ok");
    } catch (err) {
      toast(err.message, "err");
      setBusy(false);
    }
  }

  return (
    <tr>
      <td>
        <input
          className="inp inp-sm"
          type="number"
          min="1"
          max="31"
          value={day}
          onChange={(e) => setDay(e.target.value)}
          style={{ width: 64 }}
        />
      </td>
      <td>
        <select className="inp inp-sm" value={catId} onChange={(e) => setCatId(e.target.value)}>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </td>
      <td className="num">
        <input
          className="inp inp-sm"
          type="number"
          min="0"
          step="100"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          style={{ width: 110, textAlign: "right" }}
        />
      </td>
      <td>
        <input className="inp inp-sm" value={note} onChange={(e) => setNote(e.target.value)} />
      </td>
      <td>
        <div style={{ display: "flex", gap: 4 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={save}
            disabled={!dirty || busy}
            title="Enregistrer"
          >
            💾
          </button>
          <button
            type="button"
            className="icon-btn danger"
            onClick={remove}
            disabled={busy}
            title="Supprimer"
          >
            🗑️
          </button>
        </div>
      </td>
    </tr>
  );
}

function CategoryRow({ cat, mutate, toast, ym }) {
  const [name, setName] = useState(cat.name);
  const [planned, setPlanned] = useState(cat.planned);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setName(cat.name);
    setPlanned(cat.planned);
  }, [cat.id, cat.name, cat.planned]);

  const dirty = name !== cat.name || Number(planned) !== cat.planned;

  async function save() {
    setBusy(true);
    try {
      await mutate("/api/categories", "PATCH", {
        id: cat.id,
        ym,
        name: name.trim(),
        planned: Number(planned) || 0,
      });
      toast("Catégorie mise à jour ✅", "ok");
    } catch (err) {
      toast(err.message, "err");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Supprimer la catégorie « ${cat.name} » ?`)) return;
    setBusy(true);
    try {
      await mutate(`/api/categories?id=${cat.id}&ym=${encodeURIComponent(ym)}`, "DELETE");
      toast("Catégorie supprimée.", "ok");
    } catch (err) {
      toast(err.message, "err");
      setBusy(false);
    }
  }

  return (
    <tr>
      <td>
        <input className="inp inp-sm" value={name} onChange={(e) => setName(e.target.value)} />
      </td>
      <td className="num">
        <input
          className="inp inp-sm"
          type="number"
          min="0"
          step="500"
          value={planned}
          onChange={(e) => setPlanned(e.target.value)}
          style={{ width: 120, textAlign: "right" }}
        />
      </td>
      <td className="num">
        <span className={cat.planned > 0 && cat.realized > cat.planned ? "down" : ""}>
          {fcfa(cat.realized)}
        </span>
      </td>
      <td>
        <div style={{ display: "flex", gap: 4 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={save}
            disabled={!dirty || busy}
            title="Enregistrer"
          >
            💾
          </button>
          <button
            type="button"
            className="icon-btn danger"
            onClick={remove}
            disabled={busy}
            title="Supprimer"
          >
            🗑️
          </button>
        </div>
      </td>
    </tr>
  );
}
