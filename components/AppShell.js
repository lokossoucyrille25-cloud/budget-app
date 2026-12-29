"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { currentYm, nextYm, ymLabel, fcfa } from "@/lib/format";
import Dashboard from "./Dashboard";
import ExpensesPage from "./ExpensesPage";
import IncomesPage from "./IncomesPage";
import FixedPage from "./FixedPage";
import GoalsPage from "./GoalsPage";
import HistoryPage from "./HistoryPage";
import ExportPage from "./ExportPage";

const NAV = [
  ["dashboard", "📊 Tableau de bord"],
  ["expenses", "💸 Dépenses"],
  ["incomes", "💵 Revenus"],
  ["fixed", "🏠 Charges fixes"],
  ["goals", "🎯 Objectifs"],
  ["history", "📈 Historique"],
  ["export", "📤 Export & partage"],
];

export default function AppShell({ user, onUserChange, onLogout }) {
  const [months, setMonths] = useState([]);
  const [household, setHousehold] = useState(null);
  const [ym, setYm] = useState("");
  const [data, setData] = useState(null);
  const [goals, setGoals] = useState([]);
  const [page, setPage] = useState("dashboard");
  const [toastState, setToastState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const toastTimer = useRef(null);

  const logoutRef = useRef(onLogout);
  logoutRef.current = onLogout;
  const userChangeRef = useRef(onUserChange);
  userChangeRef.current = onUserChange;

  const toast = useCallback((msg, type = "ok") => {
    setToastState({ msg, type });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastState(null), 3200);
  }, []);

  const api = useCallback(async (path, method = "GET", body) => {
    const res = await fetch(path, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    if (res.status === 401) {
      logoutRef.current?.();
      throw new Error("Session expirée. Veuillez vous reconnecter.");
    }
    let json = {};
    try {
      json = await res.json();
    } catch {
      json = {};
    }
    if (!res.ok) throw new Error(json.error || `Erreur serveur (${res.status}).`);
    return json;
  }, []);

  const mutate = useCallback(
    async (path, method, body) => {
      const res = await api(path, method, body);
      if (res && res.data) setData(res.data);
      return res;
    },
    [api]
  );

  const bootstrap = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [mRes, gRes] = await Promise.all([api("/api/months"), api("/api/goals")]);
      const list = mRes.months || [];
      setMonths(list);
      setHousehold(mRes.household || null);
      setGoals(gRes.goals || []);
      if (mRes.user) userChangeRef.current?.(mRes.user);
      const cur = currentYm();
      const initial = list.find((m) => m.ym === cur)?.ym || list[0]?.ym;
      if (initial) {
        const d = await api(`/api/month?ym=${encodeURIComponent(initial)}`);
        setData(d);
        setYm(initial);
      }
    } catch (e) {
      setLoadError(e?.message || "Impossible de charger vos données.");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  async function selectYm(newYm) {
    if (!newYm || newYm === ym) return;
    try {
      const d = await api(`/api/month?ym=${encodeURIComponent(newYm)}`);
      setData(d);
      setYm(newYm);
    } catch (e) {
      toast(e.message, "err");
    }
  }

  async function createNextMonth() {
    if (!ym) return;
    const target = nextYm(ym);
    try {
      const res = await api("/api/months", "POST", { ym: target, copy_from_ym: ym });
      const mRes = await api("/api/months");
      setMonths(mRes.months || []);
      setHousehold(mRes.household || household);
      const newYmValue = res.month.ym;
      const d = await api(`/api/month?ym=${encodeURIComponent(newYmValue)}`);
      setData(d);
      setYm(newYmValue);
      toast(
        res.exists ? "Ce mois existait déjà — affiché." : `Mois de ${ymLabel(newYmValue)} créé ✅`,
        "ok"
      );
    } catch (e) {
      toast(e.message, "err");
    }
  }

  async function refreshAll() {
    try {
      const [mRes, d] = await Promise.all([
        api("/api/months"),
        api(`/api/month?ym=${encodeURIComponent(ym)}`),
      ]);
      setMonths(mRes.months || []);
      setHousehold(mRes.household || null);
      setData(d);
    } catch (e) {
      toast(e.message, "err");
    }
  }

  async function afterJoined(newUser) {
    if (newUser) userChangeRef.current?.(newUser);
    const [mRes, gRes] = await Promise.all([api("/api/months"), api("/api/goals")]);
    const list = mRes.months || [];
    setMonths(list);
    setHousehold(mRes.household || null);
    setGoals(gRes.goals || []);
    const cur = currentYm();
    const target = list.find((m) => m.ym === cur)?.ym || list[0]?.ym;
    if (target) {
      const d = await api(`/api/month?ym=${encodeURIComponent(target)}`);
      setData(d);
      setYm(target);
    } else {
      setData(null);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    onLogout();
  }

  const householdName = household?.name || user.household_name || "";

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="side-top">
          <div className="brand">
            <img src="/logo.svg" alt="" className="brand-logo" />
            <span>Budget Mensuel</span>
          </div>
        </div>
        <div className="who">
          👤 {user.display_name || user.username}
          <br />
          🏡 {householdName}
        </div>
        <div className="divider" />
        <div className="side-controls">
          <div className="month-field">
            <label htmlFor="month-select">Mois</label>
            <select
              id="month-select"
              value={ym}
              onChange={(e) => selectYm(e.target.value)}
              disabled={loading || !months.length}
            >
              {months.map((m) => (
                <option key={m.id} value={m.ym}>
                  {ymLabel(m.ym)}
                  {m.closed ? " 🔒" : ""}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="btn btn-create"
            onClick={createNextMonth}
            disabled={!ym}
            title={ym ? `Créer ${ymLabel(nextYm(ym))}` : ""}
          >
            ➕ Mois suivant
          </button>
        </div>

        {data && (
          <div className="side-card">
            <div className="lbl">Solde mensuel</div>
            <div className="val">{fcfa(data.totals.solde)}</div>
            <div className="sub">{data.totals.taux_epargne.toFixed(1)} % d&apos;épargne</div>
          </div>
        )}

        <div className="divider" />

        <nav className="nav">
          {NAV.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={page === key ? "active" : ""}
              onClick={() => setPage(key)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div style={{ flex: 1 }} />

        <button type="button" className="btn btn-logout" onClick={handleLogout}>
          🚪 Déconnexion
        </button>
      </aside>

      <main className="main">
        {loading ? (
          <div className="card">
            <div className="empty">💰 Chargement de votre budget…</div>
          </div>
        ) : loadError ? (
          <div className="card">
            <div className="alert err">{loadError}</div>
            <button type="button" className="btn" onClick={bootstrap}>
              🔄 Réessayer
            </button>
          </div>
        ) : !data ? (
          <div className="card">
            <div className="empty">Aucun mois disponible. Rechargez la page.</div>
          </div>
        ) : (
          <>
            {page === "dashboard" && (
              <Dashboard data={data} householdName={householdName} goals={goals} />
            )}
            {page === "expenses" && <ExpensesPage data={data} mutate={mutate} toast={toast} />}
            {page === "incomes" && <IncomesPage data={data} mutate={mutate} toast={toast} />}
            {page === "fixed" && <FixedPage data={data} mutate={mutate} toast={toast} />}
            {page === "goals" && (
              <GoalsPage data={data} goals={goals} setGoals={setGoals} api={api} toast={toast} />
            )}
            {page === "history" && (
              <HistoryPage ym={ym} data={data} api={api} toast={toast} onChanged={refreshAll} />
            )}
            {page === "export" && (
              <ExportPage
                data={data}
                household={household}
                api={api}
                toast={toast}
                onJoined={afterJoined}
              />
            )}
          </>
        )}
      </main>

      {toastState && <div className={`toast ${toastState.type}`}>{toastState.msg}</div>}
    </div>
  );
}
