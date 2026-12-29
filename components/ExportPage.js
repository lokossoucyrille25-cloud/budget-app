"use client";

import { useState } from "react";
import { fcfa, ymLabel } from "@/lib/format";

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(v) {
  const s = String(v ?? "");
  if (/[";\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export default function ExportPage({ data, household, api, toast, onJoined }) {
  const T = data.totals;
  const ym = data.month.ym;
  const catName = Object.fromEntries(data.categories.map((c) => [c.id, c.name]));

  const [pngUrl, setPngUrl] = useState("");
  const [code, setCode] = useState("");
  const [joinBusy, setJoinBusy] = useState(false);

  function buildCsv() {
    const lines = [];
    const add = (...cells) => lines.push(cells.map(csvCell).join(";"));
    const sep = () => lines.push("");

    add("Rapport Budget Mensuel");
    add("Foyer", household?.name || "");
    add("Mois", ymLabel(ym));
    add("Généré le", new Date().toLocaleString("fr-FR"));
    sep();

    add("RÉSUMÉ");
    add("Indicateur", "Montant");
    add("Revenus totaux", Math.round(T.tot_rev));
    add("Charges fixes", Math.round(T.tot_cf));
    add("Dépenses variables", Math.round(T.tot_var_real));
    add("Total dépenses", Math.round(T.tot_dep));
    add("Solde", Math.round(T.solde));
    add("Taux d'épargne (%)", T.taux_epargne.toFixed(1));
    sep();

    add("CATÉGORIES");
    add("Catégorie", "Budget prévu", "Réalisé", "Écart");
    for (const c of data.categories) {
      add(c.name, Math.round(c.planned), Math.round(c.realized), Math.round(c.ecart));
    }
    sep();

    add("REVENUS");
    add("Type", "Libellé", "Quantité", "Prix unitaire", "Total");
    for (const i of data.incomes) {
      add(i.kind, i.label, i.quantity, Math.round(i.unit_price), Math.round(i.total));
    }
    sep();

    add("CHARGES FIXES");
    add("Poste", "Montant", "Note", "Récurrent");
    for (const f of data.fixed) {
      add(f.label, Math.round(f.amount), f.note, f.recurring ? "Oui" : "Non");
    }
    sep();

    add("DÉPENSES DÉTAILLÉES");
    add("Jour", "Catégorie", "Montant", "Note");
    for (const e of data.expenses) {
      add(e.day, catName[e.category_id] || "", Math.round(e.amount), e.note);
    }
    return "﻿" + lines.join("\r\n");
  }

  function exportCsv() {
    const blob = new Blob([buildCsv()], { type: "text/csv;charset=utf-8" });
    downloadBlob(blob, `budget-${ym}.csv`);
    toast("Export CSV téléchargé ✅", "ok");
  }

  function exportJson() {
    const payload = {
      exported_at: new Date().toISOString(),
      household: household?.name || "",
      ...data,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    downloadBlob(blob, `budget-${ym}.json`);
    toast("Export JSON téléchargé ✅", "ok");
  }

  function generatePng() {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    const font = "system-ui, -apple-system, 'Segoe UI', sans-serif";

    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#0f1937");
    g.addColorStop(1, "#223a70");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 58px ${font}`;
    ctx.fillText("BILAN FINANCIER", 70, 118);
    ctx.fillStyle = "#a9c1f5";
    ctx.font = `500 32px ${font}`;
    ctx.fillText(`${household?.name || "Mon foyer"} • ${ymLabel(ym)}`, 70, 172);

    const cards = [
      { label: "💵 REVENUS", value: fcfa(T.tot_rev), color: "#ffffff" },
      { label: "📉 DÉPENSES", value: fcfa(T.tot_dep), color: "#ffffff" },
      { label: "💰 SOLDE", value: fcfa(T.solde), color: T.solde >= 0 ? "#4ade80" : "#ff7a6e" },
      { label: "📊 TAUX D'ÉPARGNE", value: `${T.taux_epargne.toFixed(1)} %`, color: "#ffffff" },
    ];
    cards.forEach((c, i) => {
      const x = 70 + (i % 2) * 490;
      const y = 230 + Math.floor(i / 2) * 215;
      const w = 450;
      const h = 185;
      roundRect(ctx, x, y, w, h, 28);
      ctx.fillStyle = "rgba(255,255,255,0.09)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.2)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#a9c1f5";
      ctx.font = `700 26px ${font}`;
      ctx.fillText(c.label, x + 32, y + 56);
      ctx.fillStyle = c.color;
      ctx.font = `800 46px ${font}`;
      ctx.fillText(c.value, x + 32, y + 132);
    });

    // Top 5 catégories
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 34px ${font}`;
    ctx.fillText("Top catégories de dépenses", 70, 700);

    const top = [...data.categories]
      .filter((c) => c.realized > 0)
      .sort((a, b) => b.realized - a.realized)
      .slice(0, 5);

    if (top.length === 0) {
      ctx.fillStyle = "#a9c1f5";
      ctx.font = `500 28px ${font}`;
      ctx.fillText("Aucune dépense variable enregistrée ce mois.", 70, 760);
    } else {
      const max = Math.max(...top.map((c) => c.realized));
      top.forEach((c, i) => {
        const y = 760 + i * 92;
        ctx.fillStyle = "#e6eeff";
        ctx.font = `600 28px ${font}`;
        ctx.fillText(c.name.slice(0, 28), 70, y);
        ctx.textAlign = "right";
        ctx.fillText(fcfa(c.realized), 1010, y);
        ctx.textAlign = "left";
        const bw = 940;
        roundRect(ctx, 70, y + 16, bw, 22, 11);
        ctx.fillStyle = "rgba(255,255,255,0.12)";
        ctx.fill();
        const over = c.planned > 0 && c.realized > c.planned;
        roundRect(ctx, 70, y + 16, Math.max(22, (c.realized / max) * bw), 22, 11);
        ctx.fillStyle = over ? "#ff7a6e" : "#5aa9ff";
        ctx.fill();
      });
    }

    ctx.fillStyle = "#8fa8e0";
    ctx.font = `500 26px ${font}`;
    ctx.textAlign = "center";
    ctx.fillText("Généré avec Budget Mensuel • FCFA", W / 2, 1298);
    ctx.textAlign = "left";

    setPngUrl(canvas.toDataURL("image/png"));
    toast("Image de bilan générée ✅", "ok");
  }

  function downloadPng() {
    const a = document.createElement("a");
    a.href = pngUrl;
    a.download = `bilan-${ym}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function joinHousehold(e) {
    e.preventDefault();
    if (!code.trim()) {
      toast("Saisissez un code d'invitation.", "err");
      return;
    }
    setJoinBusy(true);
    try {
      const res = await api("/api/household/join", "POST", { code: code.trim() });
      if (res.joined) {
        setCode("");
        await onJoined(res.user);
        toast(res.message || "Foyer rejoint ✅", "ok");
      } else {
        toast(res.message || "Vous êtes déjà dans ce foyer.", "ok");
      }
    } catch (err) {
      toast(err.message, "err");
    } finally {
      setJoinBusy(false);
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(household?.invite_code || "");
      toast("Code copié ✅", "ok");
    } catch {
      toast("Copie impossible — sélectionnez le code manuellement.", "err");
    }
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>📤 Export &amp; Partage</h1>
          <div className="caption">Exportez votre bilan ou partagez votre budget en famille</div>
        </div>
      </div>

      <div className="grid grid-3">
        <div className="card">
          <h2>📊 Rapport CSV (Excel)</h2>
          <p className="caption" style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
            Tableau complet du mois (résumé, catégories, revenus, charges, dépenses) ouvrable
            dans Excel ou LibreOffice.
          </p>
          <button type="button" className="btn btn-block" onClick={exportCsv}>
            ⬇️ Télécharger le CSV
          </button>
        </div>
        <div className="card">
          <h2>🗂️ Sauvegarde JSON</h2>
          <p className="caption" style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
            Toutes les données du mois au format structuré, pour archivage ou ré-import.
          </p>
          <button type="button" className="btn btn-block" onClick={exportJson}>
            ⬇️ Télécharger le JSON
          </button>
        </div>
        <div className="card">
          <h2>🖼️ Image de bilan</h2>
          <p className="caption" style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
            Une carte visuelle prête à partager sur WhatsApp ou les réseaux sociaux.
          </p>
          <button type="button" className="btn btn-block" onClick={generatePng}>
            🎨 Générer l&apos;image
          </button>
        </div>
      </div>

      {pngUrl && (
        <div className="card">
          <h2>🖼️ Aperçu du bilan</h2>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start", marginTop: 10 }}>
            <img className="png-preview" src={pngUrl} alt="Aperçu du bilan financier" />
            <button type="button" className="btn btn-success" onClick={downloadPng}>
              ⬇️ Télécharger l&apos;image PNG
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-2">
        <div className="card">
          <h2>👨‍👩‍👧 Inviter mon conjoint / ma famille</h2>
          <p className="caption" style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
            Partagez ce code : l&apos;autre personne crée son compte puis saisit le code dans
            « Rejoindre un foyer » pour partager le même budget.
          </p>
          <div className="code-box">{household?.invite_code || "—"}</div>
          <button type="button" className="btn btn-ghost btn-block" onClick={copyCode}>
            📋 Copier le code
          </button>
        </div>

        <div className="card">
          <h2>🔗 Rejoindre un foyer</h2>
          <p className="caption" style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
            Si votre conjoint(e) ou un proche vous a donné un code d&apos;invitation, saisissez-le
            ici pour partager son budget.
          </p>
          <form onSubmit={joinHousehold} className="form-row" style={{ marginTop: 10 }}>
            <div className="field grow">
              <label>Code d&apos;invitation</label>
              <input
                className="inp"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Ex : A1B2C3"
              />
            </div>
            <button type="submit" className="btn" disabled={joinBusy}>
              {joinBusy ? "Connexion…" : "Rejoindre"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
