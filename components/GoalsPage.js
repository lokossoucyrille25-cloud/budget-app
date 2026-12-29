"use client";

import { useState } from "react";
import { fcfa } from "@/lib/format";

export default function GoalsPage({ data, goals, setGoals, api, toast }) {
  const T = data.totals;
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [saved, setSaved] = useState("");
  const [deadline, setDeadline] = useState("");
  const [busy, setBusy] = useState(false);

  async function createGoal(e) {
    e.preventDefault();
    if (!name.trim() || !(Number(target) > 0)) {
      toast("Indiquez un nom et un montant cible supérieur à 0.", "err");
      return;
    }
    setBusy(true);
    try {
      const res = await api("/api/goals", "POST", {
        name: name.trim(),
        target: Number(target),
        saved: Number(saved) || 0,
        deadline: deadline || null,
      });
      setGoals(res.goals);
      setName("");
      setTarget("");
      setSaved("");
      setDeadline("");
      toast("Objectif créé ✅", "ok");
    } catch (err) {
      toast(err.message, "err");
    } finally {
      setBusy(false);
    }
  }

  async function deleteGoal(goal) {
    if (!window.confirm(`Supprimer l'objectif « ${goal.name} » ?`)) return;
    try {
      const res = await api(`/api/goals?id=${goal.id}`, "DELETE");
      setGoals(res.goals);
      toast("Objectif supprimé.", "ok");
    } catch (err) {
      toast(err.message, "err");
    }
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>🎯 Objectifs &amp; Épargne</h1>
          <div className="caption">
            Solde disponible ce mois : {fcfa(T.solde)}
          </div>
        </div>
      </div>

      <div className="card">
        <h2>➕ Nouvel objectif d&apos;épargne</h2>
        <form className="form-row" onSubmit={createGoal} style={{ marginTop: 10 }}>
          <div className="field grow">
            <label>Nom de l&apos;objectif</label>
            <input
              className="inp"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex : Fonds d'urgence, Voiture…"
            />
          </div>
          <div className="field narrow">
            <label>Montant cible (FCFA)</label>
            <input
              className="inp"
              type="number"
              min="0"
              step="1000"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="0"
            />
          </div>
          <div className="field narrow">
            <label>Déjà épargné (FCFA)</label>
            <input
              className="inp"
              type="number"
              min="0"
              step="1000"
              value={saved}
              onChange={(e) => setSaved(e.target.value)}
              placeholder="0"
            />
          </div>
          <div className="field">
            <label>Échéance (optionnel)</label>
            <input
              className="inp"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </div>
          <button className="btn" type="submit" disabled={busy}>
            {busy ? "Création…" : "Créer l'objectif"}
          </button>
        </form>
      </div>

      {goals.length === 0 ? (
        <div className="card">
          <div className="empty">
            Aucun objectif pour l&apos;instant. Créez-en un pour suivre votre épargne !
          </div>
        </div>
      ) : (
        <div className="grid grid-2">
          {goals.map((g) => (
            <GoalCard
              key={g.id}
              goal={g}
              solde={T.solde}
              setGoals={setGoals}
              api={api}
              toast={toast}
              onDelete={() => deleteGoal(g)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function GoalCard({ goal, solde, setGoals, api, toast, onDelete }) {
  const [addAmount, setAddAmount] = useState("");
  const [busy, setBusy] = useState(false);

  const pct = goal.target > 0 ? Math.min(100, (goal.saved / goal.target) * 100) : 0;
  const done = goal.target > 0 && goal.saved >= goal.target;
  const remaining = Math.max(0, goal.target - goal.saved);

  async function addToGoal(amount) {
    const add = Number(amount);
    if (!(add > 0)) {
      toast("Saisissez un montant supérieur à 0.", "err");
      return;
    }
    setBusy(true);
    try {
      const res = await api("/api/goals", "PATCH", { id: goal.id, add });
      setGoals(res.goals);
      setAddAmount("");
      toast("Épargne ajoutée ✅", "ok");
    } catch (err) {
      toast(err.message, "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <div className="goal-head">
        <div>
          <h2 style={{ margin: 0 }}>{goal.name}</h2>
          {goal.deadline && (
            <div className="caption" style={{ color: "var(--muted)", fontSize: "0.84rem" }}>
              Échéance : {goal.deadline}
            </div>
          )}
        </div>
        {done && <span className="pill" style={{ background: "#d5f5e3", color: "#1b7a46" }}>🎉 Atteint</span>}
      </div>

      <div className="goal-amounts">
        <span>{fcfa(goal.saved)} épargnés</span>
        <span>Objectif : {fcfa(goal.target)}</span>
      </div>

      <div className={`progress ${done ? "done" : ""}`}>
        <div style={{ width: `${pct}%` }} />
      </div>

      <div className="caption" style={{ color: "var(--muted)", fontSize: "0.85rem", marginTop: 6 }}>
        {done ? "🎉 Objectif atteint !" : `${pct.toFixed(1)} % — reste ${fcfa(remaining)}`}
      </div>

      <div className="goal-actions">
        <div className="field narrow" style={{ margin: 0 }}>
          <label>Montant (FCFA)</label>
          <input
            className="inp inp-sm"
            type="number"
            min="0"
            step="1000"
            value={addAmount}
            onChange={(e) => setAddAmount(e.target.value)}
            placeholder="0"
            style={{ width: 120 }}
          />
        </div>
        <button
          type="button"
          className="btn btn-sm btn-success"
          onClick={() => addToGoal(addAmount)}
          disabled={busy}
        >
          💰 Épargner
        </button>
        {solde > 0 && (
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => addToGoal(solde)}
            disabled={busy}
            title="Ajouter tout le solde positif du mois à cet objectif"
          >
            ➕ Ajouter le solde du mois ({fcfa(solde)})
          </button>
        )}
        <button type="button" className="btn btn-sm btn-danger" onClick={onDelete} disabled={busy}>
          🗑️ Supprimer
        </button>
      </div>
    </div>
  );
}
