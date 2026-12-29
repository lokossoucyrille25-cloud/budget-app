"use client";

import { useState } from "react";

export default function AuthScreen({ onAuth }) {
  const [tab, setTab] = useState("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Connexion
  const [lu, setLu] = useState("");
  const [lp, setLp] = useState("");

  // Inscription
  const [ru, setRu] = useState("");
  const [rn, setRn] = useState("");
  const [rp, setRp] = useState("");
  const [rp2, setRp2] = useState("");

  async function post(url, body) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Une erreur est survenue.");
        return;
      }
      onAuth(data.user);
    } catch {
      setError("Impossible de contacter le serveur. Vérifiez votre connexion.");
    } finally {
      setBusy(false);
    }
  }

  function submitLogin(e) {
    e.preventDefault();
    post("/api/auth/login", { username: lu, password: lp });
  }

  function submitRegister(e) {
    e.preventDefault();
    if (rp !== rp2) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    post("/api/auth/register", { username: ru, display_name: rn, password: rp });
  }

  return (
    <div className="auth-wrap">
      <div className="auth-hero">
        <img src="/logo.svg" alt="Logo Budget Mensuel" className="logo" />
        <h1>Budget Mensuel</h1>
        <p>
          Suivez vos revenus, vos dépenses et votre épargne en FCFA — seul ou en
          famille. Simple, rapide, pensé pour le quotidien.
        </p>
        <ul>
          <li>🩺 Certificats médicaux, gardes et autres revenus</li>
          <li>💸 Saisie rapide des dépenses et import de SMS Mobile Money</li>
          <li>🏠 Charges fixes, objectifs d&apos;épargne et badges</li>
          <li>👨‍👩‍👧 Budget partagé avec votre couple ou votre famille</li>
          <li>📤 Export JSON, CSV et image de bilan à partager</li>
        </ul>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <div className="tabs">
            <button
              type="button"
              className={tab === "login" ? "active" : ""}
              onClick={() => {
                setTab("login");
                setError("");
              }}
            >
              🔑 Connexion
            </button>
            <button
              type="button"
              className={tab === "register" ? "active" : ""}
              onClick={() => {
                setTab("register");
                setError("");
              }}
            >
              🆕 Créer un compte
            </button>
          </div>

          {error && <div className="alert err">{error}</div>}

          {tab === "login" ? (
            <form onSubmit={submitLogin} className="stack">
              <div className="field">
                <label htmlFor="lu">Identifiant</label>
                <input
                  id="lu"
                  className="inp"
                  value={lu}
                  onChange={(e) => setLu(e.target.value)}
                  autoComplete="username"
                  placeholder="ex : pythagore"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="lp">Mot de passe</label>
                <input
                  id="lp"
                  className="inp"
                  type="password"
                  value={lp}
                  onChange={(e) => setLp(e.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>
              <button className="btn btn-block" type="submit" disabled={busy}>
                {busy ? "Connexion…" : "Se connecter"}
              </button>
            </form>
          ) : (
            <form onSubmit={submitRegister} className="stack">
              <div className="field">
                <label htmlFor="ru">Identifiant (ex : pythagore)</label>
                <input
                  id="ru"
                  className="inp"
                  value={ru}
                  onChange={(e) => setRu(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="rn">Nom affiché</label>
                <input
                  id="rn"
                  className="inp"
                  value={rn}
                  onChange={(e) => setRn(e.target.value)}
                  placeholder="ex : Dr Pythagore"
                />
              </div>
              <div className="field">
                <label htmlFor="rp">Mot de passe (4 caractères min.)</label>
                <input
                  id="rp"
                  className="inp"
                  type="password"
                  value={rp}
                  onChange={(e) => setRp(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="rp2">Confirmer le mot de passe</label>
                <input
                  id="rp2"
                  className="inp"
                  type="password"
                  value={rp2}
                  onChange={(e) => setRp2(e.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
              <button className="btn btn-block" type="submit" disabled={busy}>
                {busy ? "Création…" : "Créer mon compte"}
              </button>
            </form>
          )}
          <p className="auth-sub" style={{ marginTop: 16, marginBottom: 0 }}>
            Vos données sont enregistrées de façon sécurisée dans votre espace
            personnel.
          </p>
        </div>
      </div>
    </div>
  );
}
