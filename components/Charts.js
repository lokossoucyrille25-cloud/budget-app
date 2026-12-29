"use client";

import { fcfa } from "@/lib/format";

/* ───────── Donut ───────── */
export function Donut({ slices }) {
  const total = slices.reduce((s, x) => s + Math.max(x.value, 0), 0);
  const R = 54;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const visible = slices.filter((s) => s.value > 0);

  return (
    <div className="donut-flex">
      <svg width="150" height="150" viewBox="0 0 140 140" role="img" aria-label="Répartition des dépenses">
        <circle cx="70" cy="70" r={R} fill="none" stroke="#eef2fb" strokeWidth="22" />
        {total > 0 &&
          visible.map((s, i) => {
            const len = (s.value / total) * C;
            const el = (
              <circle
                key={i}
                cx="70"
                cy="70"
                r={R}
                fill="none"
                stroke={s.color}
                strokeWidth="22"
                strokeDasharray={`${len} ${C - len}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 70 70)"
              />
            );
            offset += len;
            return el;
          })}
        <text x="70" y="66" textAnchor="middle" fontSize="11" fill="#64748b">
          Total
        </text>
        <text x="70" y="82" textAnchor="middle" fontSize="12" fontWeight="800" fill="#14213d">
          {fcfa(total).replace(" FCFA", "")}
        </text>
      </svg>
      <div className="donut-info">
        {slices.map((s, i) => (
          <div className="donut-row" key={i}>
            <span className="k">
              <span className="swatch" style={{ background: s.color }} />
              {s.label}
            </span>
            <span className="v">{fcfa(s.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────── Barres horizontales Budget prévu vs Réalisé ───────── */
export function BudgetBars({ categories }) {
  if (!categories.length) return <div className="empty">Aucune catégorie.</div>;
  const max = Math.max(1, ...categories.map((c) => Math.max(c.planned, c.realized)));
  return (
    <div>
      <div className="hbars">
        {categories.map((c) => (
          <div className="hbar-item" key={c.id}>
            <div className="hbar-head">
              <span className="name" title={c.name}>
                {c.name}
              </span>
              <span className="vals">
                {fcfa(c.realized)} / {fcfa(c.planned)}
              </span>
            </div>
            <div className="hbar-track" title={`Budget prévu : ${fcfa(c.planned)}`}>
              <div
                className="hbar-fill"
                style={{ width: `${(c.planned / max) * 100}%`, background: "#2ecc71" }}
              />
            </div>
            <div className="hbar-track" title={`Réalisé : ${fcfa(c.realized)}`}>
              <div
                className="hbar-fill"
                style={{
                  width: `${(c.realized / max) * 100}%`,
                  background: c.planned > 0 && c.realized > c.planned ? "#e74c3c" : "#3498db",
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="chart-legend">
        <span>
          <span className="dot" style={{ background: "#2ecc71" }} />
          Budget prévu
        </span>
        <span>
          <span className="dot" style={{ background: "#3498db" }} />
          Réalisé
        </span>
        <span>
          <span className="dot" style={{ background: "#e74c3c" }} />
          Dépassé
        </span>
      </div>
    </div>
  );
}

/* ───────── Barres simples (charges fixes) ───────── */
export function SimpleBars({ items }) {
  if (!items.length) return <div className="empty">Aucune charge fixe.</div>;
  const max = Math.max(1, ...items.map((i) => i.value));
  const palette = ["#2a5298", "#3498db", "#1abc9c", "#9b59b6", "#e67e22", "#e74c3c", "#16a085", "#8e44ad"];
  return (
    <div className="hbars">
      {items.map((it, i) => (
        <div className="hbar-item" key={i}>
          <div className="hbar-head">
            <span className="name" title={it.name}>
              {it.name}
            </span>
            <span className="vals">{fcfa(it.value)}</span>
          </div>
          <div className="hbar-track">
            <div
              className="hbar-fill"
              style={{
                width: `${(it.value / max) * 100}%`,
                background: it.color || palette[i % palette.length],
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ───────── Jauge taux d'épargne ───────── */
export function Gauge({ value }) {
  const MIN = -50;
  const MAX = 100;
  const cx = 110;
  const cy = 112;
  const r = 86;
  const clamp = (v) => Math.min(MAX, Math.max(MIN, v));
  const deg = (v) => 180 - 180 * ((clamp(v) - MIN) / (MAX - MIN));
  const pt = (d, radius = r) => {
    const rad = (d * Math.PI) / 180;
    return [cx + radius * Math.cos(rad), cy - radius * Math.sin(rad)];
  };
  const arc = (v1, v2, radius = r) => {
    const [x1, y1] = pt(deg(v1), radius);
    const [x2, y2] = pt(deg(v2), radius);
    const large = deg(v1) - deg(v2) > 180 ? 1 : 0;
    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2}`;
  };

  const v = clamp(value);
  const [nx, ny] = pt(deg(v), r - 16);
  const [tx1, ty1] = pt(deg(20), r - 8);
  const [tx2, ty2] = pt(deg(20), r + 8);
  const color = v >= 20 ? "#1e9e57" : v > 0 ? "#f39c12" : "#e74c3c";

  return (
    <div className="gauge-wrap">
      <svg width="220" height="140" viewBox="0 0 220 140" role="img" aria-label="Jauge du taux d'épargne">
        <path d={arc(MIN, 0)} fill="none" stroke="#fadbd8" strokeWidth="16" />
        <path d={arc(0, 20)} fill="none" stroke="#fef3c7" strokeWidth="16" />
        <path d={arc(20, MAX)} fill="none" stroke="#d5f5e3" strokeWidth="16" />
        {v > MIN && <path d={arc(MIN, v)} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" />}
        <line x1={tx1} y1={ty1} x2={tx2} y2={ty2} stroke="#1e3c72" strokeWidth="2.5" />
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#14213d" strokeWidth="3" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="5" fill="#14213d" />
        <text x={cx} y={cy - 26} textAnchor="middle" fontSize="22" fontWeight="800" fill={color}>
          {value.toFixed(1)} %
        </text>
        <text x="22" y="132" textAnchor="middle" fontSize="9" fill="#94a3b8">
          {MIN} %
        </text>
        <text x="110" y="132" textAnchor="middle" fontSize="9" fill="#94a3b8">
          objectif 20 %
        </text>
        <text x="198" y="132" textAnchor="middle" fontSize="9" fill="#94a3b8">
          {MAX} %
        </text>
      </svg>
    </div>
  );
}

/* ───────── Heatmap des dépenses journalières ───────── */
export function Heatmap({ categories, expenses }) {
  if (!categories.length) return null;
  const catName = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  const grid = {};
  let max = 0;
  for (const e of expenses) {
    const key = `${e.category_id}-${e.day}`;
    grid[key] = (grid[key] || 0) + e.amount;
    if (grid[key] > max) max = grid[key];
  }
  const days = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <div className="heat-scroll">
      <div
        className="heat"
        style={{ gridTemplateColumns: `130px repeat(31, 22px)` }}
      >
        <div />
        {days.map((d) => (
          <div className="heat-head" key={`h${d}`}>
            {d}
          </div>
        ))}
        {categories.map((c) => (
          <FragmentRow key={c.id} cat={c} grid={grid} max={max} days={days} />
        ))}
      </div>
      <div className="chart-legend">
        <span>
          <span className="dot" style={{ background: "#f1f5fd", border: "1px solid #dbe4ff" }} />
          Aucune dépense
        </span>
        <span>
          <span className="dot" style={{ background: "rgba(231,76,60,0.45)" }} />
          Faible
        </span>
        <span>
          <span className="dot" style={{ background: "#e74c3c" }} />
          Élevée
        </span>
      </div>
    </div>
  );
}

function FragmentRow({ cat, grid, max, days }) {
  return (
    <>
      <div className="heat-label" title={cat.name}>
        {cat.name}
      </div>
      {days.map((d) => {
        const v = grid[`${cat.id}-${d}`] || 0;
        const intensity = max > 0 ? v / max : 0;
        const style =
          v > 0
            ? { background: `rgba(231, 76, 60, ${0.12 + 0.85 * intensity})`, color: intensity > 0.5 ? "#fff" : "#14213d" }
            : undefined;
        return (
          <div
            className="heat-cell"
            key={d}
            style={style}
            title={v > 0 ? `${cat.name} • J${d} : ${fcfa(v)}` : `${cat.name} • J${d} : rien`}
          />
        );
      })}
    </>
  );
}

/* ───────── Barres verticales groupées (historique) ───────── */
export function VBarChart({ items }) {
  if (!items.length) return null;
  const max = Math.max(1, ...items.flatMap((g) => g.values.map((v) => Math.abs(v.value))));
  return (
    <div>
      <div className="vbars">
        {items.map((g, i) => (
          <div className="vbar-group" key={i}>
            <div className="vbar-cols">
              {g.values.map((v, j) => (
                <div
                  key={j}
                  className="vbar"
                  style={{
                    height: `${Math.max(2, (Math.abs(v.value) / max) * 180)}px`,
                    background: v.color,
                  }}
                  title={`${g.label} — ${v.name} : ${fcfa(v.value)}`}
                />
              ))}
            </div>
            <div className="vbar-label">{g.label}</div>
          </div>
        ))}
      </div>
      <div className="chart-legend">
        {items[0].values.map((v, j) => (
          <span key={j}>
            <span className="dot" style={{ background: v.color }} />
            {v.name}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ───────── Courbe (taux d'épargne) ───────── */
export function LineChart({ points }) {
  if (!points.length) return null;
  const W = 640;
  const H = 200;
  const padL = 42;
  const padR = 16;
  const padT = 14;
  const padB = 30;
  const values = points.map((p) => p.value);
  let min = Math.min(0, ...values);
  let max = Math.max(20, ...values);
  if (max - min < 10) max = min + 10;
  const x = (i) => padL + (points.length === 1 ? (W - padL - padR) / 2 : (i * (W - padL - padR)) / (points.length - 1));
  const y = (v) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB);
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"} ${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
  const ticks = [min, (min + max) / 2, max];

  return (
    <div className="linechart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Évolution du taux d'épargne">
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#e7edfb" strokeWidth="1" />
            <text x={padL - 6} y={y(t) + 3} textAnchor="end" fontSize="10" fill="#94a3b8">
              {Math.round(t)}%
            </text>
          </g>
        ))}
        <line x1={padL} x2={W - padR} y1={y(0)} y2={y(0)} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 3" />
        <path d={path} fill="none" stroke="#2a5298" strokeWidth="2.5" strokeLinejoin="round" />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(p.value)} r="4" fill="#fff" stroke="#2a5298" strokeWidth="2.5">
              <title>{`${p.label} : ${p.value.toFixed(1)} %`}</title>
            </circle>
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#64748b">
              {p.short}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
