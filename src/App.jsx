import { useState, useEffect, useMemo, useCallback, useRef } from "react";

/* ============================================================
   PLINK · Registro de ingresos y gastos
   React + Vite + Tailwind v4 · Mobile-first · PWA
   Animaciones con sello iOS · tab bar inferior · sin dependencias.
   ============================================================ */

/* ---------- Tokens de marca ---------- */
const C = {
  canvas: "#FFFDF1",
  ink: "#1A1A18",
  muted: "#70706B",
  income: "#59C749",
  expense: "#FD1843",
  hairline: "#ECE8D6",
  surface: "#FFFFFF",
  backdrop: "#F3F0E4",
  modalBg: "#0C0C0A",
};

const SPRING = "cubic-bezier(0.32, 0.72, 0, 1)";
const EASE = "cubic-bezier(0.4, 0, 0.2, 1)";
const CARD_SHADOW =
  "0 1px 2px rgba(26,26,24,0.04), 0 10px 30px -16px rgba(26,26,24,0.18)";

const STORAGE_KEY = "plink.transactions.v1";

const CATEGORIES = {
  income: ["Salario", "Freelance", "Inversión", "Reembolso", "Regalo", "Otro"],
  expense: ["Comida", "Transporte", "Hogar", "Ocio", "Salud", "Compras", "Otro"],
};

const SA = {
  top: "calc(2.25rem + env(safe-area-inset-top))",
  navBottom: "calc(1rem + env(safe-area-inset-bottom))",
  sheetBottom: "calc(2rem + env(safe-area-inset-bottom))",
};

const TAB_META = {
  home: { label: "Inicio", eyebrow: "Balance total" },
  calendar: { label: "Calendario", eyebrow: "Vista", title: "Calendario" },
  stats: { label: "Categorías", eyebrow: "Resumen", title: "Categorías" },
  profile: { label: "Perfil", eyebrow: "Cuenta", title: "Perfil" },
};

/* ---------- Utilidades ---------- */
const eur = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 2,
});
const eur0 = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

const dayFmt = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short" });
const monthFmt = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" });

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const relativeDay = (iso) => {
  const d = new Date(iso);
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  const same = (a, b) => a.toDateString() === b.toDateString();
  if (same(d, today)) return "Hoy";
  if (same(d, yest)) return "Ayer";
  return dayFmt.format(d);
};

const toDayKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const prefersReduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const haptic = (ms = 8) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* no soportado */
  }
};

const readStore = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};
const writeStore = (data) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* en memoria */
  }
};

/* ---------- Hooks de animación (RAF) ---------- */
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

function useAnimatedNumber(value, duration = 700) {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);
  useEffect(() => {
    const from = fromRef.current;
    const to = value;
    if (prefersReduced() || from === to) {
      setDisplay(to);
      fromRef.current = to;
      return;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setDisplay(from + (to - from) * easeOutCubic(t));
      if (t < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return display;
}

function useMountProgress(duration = 950) {
  const [p, setP] = useState(0);
  useEffect(() => {
    if (prefersReduced()) {
      setP(1);
      return;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setP(easeOutCubic(t));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [duration]);
  return p;
}

/* ---------- Iconos SVG nativos ---------- */
const Icon = ({ d, size = 20, sw = 2.1, ...p }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth={sw}
    strokeLinecap="round"
    strokeLinejoin="round"
    {...p}
  >
    {d}
  </svg>
);
const PlusIcon = (p) => <Icon d={<path d="M12 5v14M5 12h14" />} {...p} />;
const CloseIcon = (p) => <Icon d={<path d="M6 6l12 12M18 6L6 18" />} {...p} />;
const TrashIcon = (p) => (
  <Icon
    d={
      <>
        <path d="M4 7h16" />
        <path d="M10 11v6M14 11v6" />
        <path d="M6 7l1 13h10l1-13" />
        <path d="M9 7V4h6v3" />
      </>
    }
    {...p}
  />
);
const HomeIcon = (p) => (
  <Icon d={<><path d="M3 10.5 12 3l9 7.5" /><path d="M5.5 9.5V21h13V9.5" /></>} {...p} />
);
const CalIcon = (p) => (
  <Icon
    d={
      <>
        <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
        <path d="M3.5 9.5h17" />
        <path d="M8 3.5v3M16 3.5v3" />
      </>
    }
    {...p}
  />
);
const StatsIcon = (p) => (
  <Icon d={<><path d="M6 20v-5" /><path d="M12 20v-11" /><path d="M18 20v-8" /></>} sw={2.4} {...p} />
);
const UserIcon = (p) => (
  <Icon d={<><circle cx="12" cy="8" r="3.4" /><path d="M5.5 20a6.5 6.5 0 0 1 13 0" /></>} {...p} />
);
const ChevronL = (p) => <Icon d={<path d="M15 6l-6 6 6 6" />} {...p} />;
const ChevronR = (p) => <Icon d={<path d="M9 6l6 6-6 6" />} {...p} />;
const DownloadIcon = (p) => (
  <Icon d={<><path d="M12 4v11" /><path d="M7 11l5 5 5-5" /><path d="M5 20h14" /></>} {...p} />
);

/* ============================================================
   Segmented control (thumb deslizante, patrón iOS)
   ============================================================ */
function Segmented({ options, value, onChange }) {
  const idx = Math.max(0, options.findIndex((o) => o.key === value));
  const n = options.length;
  const active = options[idx];
  return (
    <div
      className="relative flex p-1 rounded-2xl"
      style={{ backgroundColor: C.surface, border: `1px solid ${C.hairline}` }}
    >
      <div
        aria-hidden
        className="absolute rounded-xl"
        style={{
          top: 4,
          bottom: 4,
          left: 4,
          width: `calc((100% - 8px) / ${n})`,
          backgroundColor: active.color,
          transform: `translateX(calc(${idx} * 100%))`,
          transition: `transform 0.42s ${SPRING}, background-color 0.3s ${EASE}`,
          boxShadow: "0 1px 4px rgba(26,26,24,0.16)",
        }}
      />
      {options.map((o) => (
        <button
          key={o.key}
          onClick={() => {
            haptic(6);
            onChange(o.key);
          }}
          className="relative z-10 flex-1 py-2 rounded-xl text-[13px] font-semibold transition-colors duration-300 active:scale-[0.97]"
          style={{ color: value === o.key ? C.canvas : C.muted }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ============================================================
   Anillo animado — se "dibuja" al cargar
   ============================================================ */
function Ring({ income, expense }) {
  const size = 138;
  const stroke = 15;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = income + expense;
  const incLen = total > 0 ? (income / total) * c : 0;
  const expLen = total > 0 ? (expense / total) * c : 0;
  const targetRate = income > 0 ? ((income - expense) / income) * 100 : 0;

  const prog = useMountProgress(950);
  const drawing = prog < 1;
  const rate = useAnimatedNumber(targetRate, 950);

  const expA = expLen * prog;
  const incA = incLen * prog;
  const arcTransition = drawing
    ? "none"
    : `stroke-dasharray 0.6s ${SPRING}, stroke-dashoffset 0.6s ${SPRING}`;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.hairline} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={C.expense}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${Math.max(0, expA - 0.5)} ${c}`}
          strokeDashoffset={0}
          style={{ transition: arcTransition }}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={C.income}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${Math.max(0, incA - 0.5)} ${c}`}
          strokeDashoffset={-expA}
          style={{ transition: arcTransition }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[22px] font-bold leading-none tracking-tight tabular-nums" style={{ color: C.ink }}>
          {total > 0 ? `${Math.round(rate)}%` : "—"}
        </span>
        <span className="mt-1 text-[10px] uppercase tracking-[0.14em]" style={{ color: C.muted }}>
          ahorro
        </span>
      </div>
    </div>
  );
}

/* fila de transacción compacta (solo lectura) */
function CompactRow({ t }) {
  const isInc = t.type === "income";
  const tint = isInc ? C.income : C.expense;
  return (
    <div
      className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl"
      style={{ backgroundColor: C.surface, border: `1px solid ${C.hairline}` }}
    >
      <span className="shrink-0 rounded-full" style={{ width: 9, height: 9, backgroundColor: tint }} />
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] font-medium truncate" style={{ color: C.ink }}>
          {t.description}
        </span>
        <span className="block text-[12px]" style={{ color: C.muted }}>
          {t.category}
        </span>
      </span>
      <span className="text-[15px] font-semibold tabular-nums" style={{ color: C.ink }}>
        <span style={{ color: tint }}>{isInc ? "+" : "−"}</span> {eur.format(t.amount)}
      </span>
    </div>
  );
}

const enterStyle = (delay) => ({ animationDelay: `${delay}ms` });

/* ============================================================
   VISTA · Inicio
   ============================================================ */
function HomeView({ income, expense, animIncome, animExpense, filter, setFilter, visible, expandedId, setExpandedId, removeTransaction, onAdd }) {
  return (
    <>
      <section className="px-6 pt-5 plink-enter" style={enterStyle(0)}>
        <div
          className="rounded-3xl p-5 flex items-center gap-5"
          style={{ backgroundColor: C.surface, border: `1px solid ${C.hairline}`, boxShadow: CARD_SHADOW }}
        >
          <Ring income={income} expense={expense} />
          <div className="flex-1 space-y-4">
            <LegendRow dot={C.income} label="Ingresos" value={eur.format(animIncome)} />
            <div style={{ height: 1, backgroundColor: C.hairline }} />
            <LegendRow dot={C.expense} label="Gastos" value={eur.format(animExpense)} />
          </div>
        </div>
      </section>

      <section className="px-6 pt-6 plink-enter" style={enterStyle(70)}>
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { key: "all", label: "Todos", color: C.ink },
            { key: "income", label: "Ingresos", color: C.income },
            { key: "expense", label: "Gastos", color: C.expense },
          ]}
        />
      </section>

      <section className="px-6 pt-6 pb-36 flex-1">
        <p className="text-[11px] uppercase tracking-[0.18em] mb-3 plink-enter" style={{ color: C.muted, ...enterStyle(130) }}>
          Movimientos
        </p>

        {visible.length === 0 ? (
          <EmptyState onAdd={onAdd} />
        ) : (
          <ul className="space-y-2">
            {visible.map((t, i) => {
              const isInc = t.type === "income";
              const tint = isInc ? C.income : C.expense;
              const open = expandedId === t.id;
              return (
                <li key={t.id} className="plink-enter" style={{ animationDelay: `${130 + Math.min(i, 8) * 45}ms` }}>
                  <button
                    onClick={() => setExpandedId(open ? null : t.id)}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-left transition-transform duration-200 active:scale-[0.985]"
                    style={{ backgroundColor: C.surface, border: `1px solid ${C.hairline}` }}
                  >
                    <span className="shrink-0 rounded-full" style={{ width: 9, height: 9, backgroundColor: tint }} />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[15px] font-medium truncate" style={{ color: C.ink }}>
                        {t.description}
                      </span>
                      <span className="block text-[12px]" style={{ color: C.muted }}>
                        {t.category} · {relativeDay(t.date)}
                      </span>
                    </span>
                    <span className="text-[15px] font-semibold tabular-nums" style={{ color: C.ink }}>
                      <span style={{ color: tint }}>{isInc ? "+" : "−"}</span> {eur.format(t.amount)}
                    </span>
                  </button>

                  <div
                    style={{
                      maxHeight: open ? 44 : 0,
                      opacity: open ? 1 : 0,
                      overflow: "hidden",
                      transition: `max-height 0.3s ${SPRING}, opacity 0.25s ${EASE}`,
                    }}
                  >
                    <div className="flex justify-end px-2 pt-1.5">
                      <button
                        onClick={() => removeTransaction(t.id)}
                        className="inline-flex items-center gap-1.5 text-[12px] font-medium px-3 py-1.5 rounded-lg active:scale-95 transition-transform"
                        style={{ color: C.expense }}
                      >
                        <TrashIcon size={14} sw={2} />
                        Eliminar
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

/* ============================================================
   VISTA · Calendario
   ============================================================ */
function CalendarView({ transactions }) {
  const [calMonth, setCalMonth] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), 1);
  });
  const [selected, setSelected] = useState(() => toDayKey(new Date()));

  const byDay = useMemo(() => {
    const m = {};
    for (const t of transactions) {
      const k = toDayKey(new Date(t.date));
      if (!m[k]) m[k] = { inc: 0, exp: 0, items: [] };
      if (t.type === "income") m[k].inc += t.amount;
      else m[k].exp += t.amount;
      m[k].items.push(t);
    }
    return m;
  }, [transactions]);

  const year = calMonth.getFullYear();
  const month = calMonth.getMonth();
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7; // lunes = 0
  const dim = new Date(year, month + 1, 0).getDate();
  const todayKey = toDayKey(new Date());

  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= dim; d++) cells.push(d);

  const dayKeyOf = (d) =>
    `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  const sel = byDay[selected];
  const selItems = sel ? [...sel.items].sort((a, b) => new Date(b.date) - new Date(a.date)) : [];
  const selNet = sel ? sel.inc - sel.exp : 0;

  const shift = (delta) => {
    haptic(6);
    setCalMonth(new Date(year, month + delta, 1));
  };

  return (
    <section className="px-6 pt-5 pb-36 flex-1">
      <div
        className="rounded-3xl p-4 plink-enter"
        style={{ backgroundColor: C.surface, border: `1px solid ${C.hairline}`, boxShadow: CARD_SHADOW, ...enterStyle(0) }}
      >
        {/* navegación de mes */}
        <div className="flex items-center justify-between px-1 mb-3">
          <button onClick={() => shift(-1)} aria-label="Mes anterior" className="p-1.5 rounded-full active:scale-90 transition-transform" style={{ color: C.ink }}>
            <ChevronL size={20} />
          </button>
          <span className="text-[15px] font-bold" style={{ color: C.ink }}>
            {cap(monthFmt.format(calMonth))}
          </span>
          <button onClick={() => shift(1)} aria-label="Mes siguiente" className="p-1.5 rounded-full active:scale-90 transition-transform" style={{ color: C.ink }}>
            <ChevronR size={20} />
          </button>
        </div>

        {/* cabecera de días */}
        <div className="grid grid-cols-7 mb-1">
          {["L", "M", "X", "J", "V", "S", "D"].map((d, i) => (
            <span key={i} className="text-center text-[11px] font-semibold uppercase" style={{ color: C.muted }}>
              {d}
            </span>
          ))}
        </div>

        {/* rejilla */}
        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((d, i) => {
            if (d === null) return <span key={`b${i}`} />;
            const k = dayKeyOf(d);
            const agg = byDay[k];
            const isSel = k === selected;
            const isToday = k === todayKey;
            return (
              <button
                key={k}
                onClick={() => {
                  haptic(5);
                  setSelected(k);
                }}
                className="relative mx-auto flex flex-col items-center justify-center rounded-full active:scale-90 transition-transform"
                style={{ width: 38, height: 38 }}
              >
                <span
                  className="flex items-center justify-center rounded-full text-[14px]"
                  style={{
                    width: 32,
                    height: 32,
                    fontWeight: isToday || isSel ? 700 : 500,
                    color: isSel ? C.canvas : C.ink,
                    backgroundColor: isSel ? C.ink : "transparent",
                    border: !isSel && isToday ? `1.5px solid ${C.ink}` : "1.5px solid transparent",
                    transition: `background-color 0.2s ${EASE}`,
                  }}
                >
                  {d}
                </span>
                {/* puntitos de actividad */}
                {agg && (
                  <span className="absolute flex gap-0.5" style={{ bottom: 1 }}>
                    {agg.inc > 0 && <span style={{ width: 4, height: 4, borderRadius: 9, backgroundColor: isSel ? C.canvas : C.income }} />}
                    {agg.exp > 0 && <span style={{ width: 4, height: 4, borderRadius: 9, backgroundColor: isSel ? C.canvas : C.expense }} />}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* movimientos del día seleccionado */}
      <div className="mt-5 plink-enter" style={enterStyle(80)}>
        <div className="flex items-baseline justify-between mb-3">
          <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: C.muted }}>
            {relativeDay(`${selected}T12:00:00`)}
          </p>
          {sel && (
            <span className="text-[13px] font-semibold tabular-nums" style={{ color: selNet < 0 ? C.expense : C.income }}>
              {selNet >= 0 ? "+" : "−"} {eur.format(Math.abs(selNet))}
            </span>
          )}
        </div>

        {selItems.length === 0 ? (
          <div className="rounded-2xl py-8 text-center" style={{ border: `1px dashed ${C.hairline}` }}>
            <p className="text-[13px]" style={{ color: C.muted }}>
              Sin movimientos este día.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {selItems.map((t) => (
              <CompactRow key={t.id} t={t} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================================================
   VISTA · Categorías
   ============================================================ */
function StatsView({ transactions }) {
  const [statsType, setStatsType] = useState("expense");

  const { arr, total } = useMemo(() => {
    const m = {};
    for (const t of transactions) {
      if (t.type !== statsType) continue;
      m[t.category] = (m[t.category] || 0) + t.amount;
    }
    const arr = Object.entries(m)
      .map(([cat, amt]) => ({ cat, amt }))
      .sort((a, b) => b.amt - a.amt);
    const total = arr.reduce((s, x) => s + x.amt, 0);
    return { arr, total };
  }, [transactions, statsType]);

  const tint = statsType === "income" ? C.income : C.expense;

  return (
    <section className="px-6 pt-5 pb-36 flex-1">
      <div className="plink-enter" style={enterStyle(0)}>
        <Segmented
          value={statsType}
          onChange={setStatsType}
          options={[
            { key: "expense", label: "Gastos", color: C.expense },
            { key: "income", label: "Ingresos", color: C.income },
          ]}
        />
      </div>

      <div
        className="mt-5 rounded-3xl p-5 plink-enter"
        style={{ backgroundColor: C.surface, border: `1px solid ${C.hairline}`, boxShadow: CARD_SHADOW, ...enterStyle(70) }}
      >
        <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: C.muted }}>
          Total {statsType === "income" ? "ingresos" : "gastos"}
        </p>
        <p className="mt-1 text-[30px] font-bold leading-none tracking-tight tabular-nums" style={{ color: tint }}>
          {eur.format(total)}
        </p>

        {arr.length === 0 ? (
          <p className="mt-6 text-[13px]" style={{ color: C.muted }}>
            Aún no hay datos de esta categoría.
          </p>
        ) : (
          <div className="mt-6 space-y-4">
            {arr.map(({ cat, amt }) => {
              const pct = total > 0 ? (amt / total) * 100 : 0;
              return (
                <div key={cat}>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <span className="text-[13px] font-medium" style={{ color: C.ink }}>
                      {cat}
                    </span>
                    <span className="text-[12px] tabular-nums" style={{ color: C.muted }}>
                      {eur.format(amt)} · {Math.round(pct)}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: C.hairline }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(4, pct)}%`,
                        backgroundColor: tint,
                        transition: `width 0.6s ${SPRING}`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================================================
   VISTA · Perfil
   ============================================================ */
function ProfileView({ transactions, balance, onExport, onClear }) {
  const [confirm, setConfirm] = useState(false);

  const topExpense = useMemo(() => {
    const m = {};
    for (const t of transactions) {
      if (t.type !== "expense") continue;
      m[t.category] = (m[t.category] || 0) + t.amount;
    }
    let best = null;
    for (const [cat, amt] of Object.entries(m)) {
      if (!best || amt > best.amt) best = { cat, amt };
    }
    return best;
  }, [transactions]);

  return (
    <section className="px-6 pt-5 pb-36 flex-1">
      {/* tarjeta de identidad */}
      <div
        className="rounded-3xl p-5 flex items-center gap-4 plink-enter"
        style={{ backgroundColor: C.surface, border: `1px solid ${C.hairline}`, boxShadow: CARD_SHADOW, ...enterStyle(0) }}
      >
        <div className="flex items-center justify-center rounded-full" style={{ width: 52, height: 52, backgroundColor: C.ink, color: C.canvas }}>
          <UserIcon size={26} />
        </div>
        <div>
          <p className="text-[17px] font-bold" style={{ color: C.ink }}>
            Tu cuenta
          </p>
          <p className="text-[13px]" style={{ color: C.muted }}>
            Tus finanzas, solo en este dispositivo
          </p>
        </div>
      </div>

      {/* resumen */}
      <div className="mt-4 grid grid-cols-3 gap-3 plink-enter" style={enterStyle(70)}>
        <StatCell label="Movimientos" value={String(transactions.length)} />
        <StatCell label="Balance" value={eur0.format(balance)} color={balance < 0 ? C.expense : C.income} />
        <StatCell label="Top gasto" value={topExpense ? topExpense.cat : "—"} small />
      </div>

      {/* datos */}
      <div className="mt-4 rounded-3xl overflow-hidden plink-enter" style={{ backgroundColor: C.surface, border: `1px solid ${C.hairline}`, ...enterStyle(140) }}>
        <button
          onClick={onExport}
          className="w-full flex items-center gap-3 px-5 py-4 text-left active:bg-black/[0.02]"
          style={{ color: C.ink }}
        >
          <DownloadIcon size={19} />
          <span className="flex-1 text-[15px] font-medium">Exportar mis datos (JSON)</span>
        </button>
        <div style={{ height: 1, backgroundColor: C.hairline }} />
        <button
          onClick={() => {
            if (confirm) {
              onClear();
              setConfirm(false);
            } else {
              setConfirm(true);
              haptic(15);
            }
          }}
          onBlur={() => setConfirm(false)}
          className="w-full flex items-center gap-3 px-5 py-4 text-left active:opacity-80"
          style={{ color: C.expense }}
        >
          <TrashIcon size={19} />
          <span className="flex-1 text-[15px] font-medium">
            {confirm ? "Toca de nuevo para confirmar" : "Borrar todos los datos"}
          </span>
        </button>
      </div>

      {/* acerca de */}
      <p className="mt-6 text-center text-[12px] leading-relaxed plink-enter" style={{ color: C.muted, ...enterStyle(200) }}>
        PLINK · v1.0<br />
        Hecho con Claude. Sin servidores: tus datos nunca salen del móvil.
      </p>
    </section>
  );
}

function StatCell({ label, value, color, small }) {
  return (
    <div className="rounded-2xl p-3 text-center" style={{ backgroundColor: C.surface, border: `1px solid ${C.hairline}` }}>
      <p className={`${small ? "text-[14px]" : "text-[18px]"} font-bold tabular-nums truncate`} style={{ color: color || C.ink }}>
        {value}
      </p>
      <p className="mt-1 text-[10px] uppercase tracking-[0.1em]" style={{ color: C.muted }}>
        {label}
      </p>
    </div>
  );
}

/* ============================================================
   Tab bar inferior flotante (frosted, patrón iOS)
   ============================================================ */
function TabBar({ tab, setTab, onAdd, hidden }) {
  const Item = ({ id, label, IconC }) => {
    const active = tab === id;
    return (
      <button
        onClick={() => {
          haptic(5);
          setTab(id);
        }}
        className="flex-1 flex flex-col items-center gap-1 py-1 active:scale-90 transition-transform"
        style={{ color: active ? C.ink : C.muted }}
      >
        <IconC size={23} sw={active ? 2.4 : 2} />
        <span className="text-[10px] font-medium" style={{ opacity: active ? 1 : 0.85 }}>
          {label}
        </span>
      </button>
    );
  };

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-30 flex justify-center px-4 pointer-events-none"
      style={{
        paddingBottom: SA.navBottom,
        opacity: hidden ? 0 : 1,
        transform: hidden ? "translateY(120%)" : "translateY(0)",
        transition: `transform 0.4s ${SPRING}, opacity 0.3s ${EASE}`,
      }}
    >
      <div
        className="pointer-events-auto w-full max-w-md flex items-center justify-around px-2 py-1.5 rounded-[26px]"
        style={{
          backgroundColor: "rgba(255,253,241,0.82)",
          backdropFilter: "blur(20px) saturate(1.5)",
          WebkitBackdropFilter: "blur(20px) saturate(1.5)",
          border: `1px solid ${C.hairline}`,
          boxShadow: "0 10px 34px -10px rgba(26,26,24,0.28)",
        }}
      >
        <Item id="home" label="Inicio" IconC={HomeIcon} />
        <Item id="calendar" label="Calendario" IconC={CalIcon} />

        {/* botón central + */}
        <div className="flex-1 flex justify-center">
          <button
            onClick={onAdd}
            aria-label="Añadir movimiento"
            className="flex items-center justify-center rounded-full active:scale-90 transition-transform"
            style={{
              width: 50,
              height: 50,
              backgroundColor: C.ink,
              color: C.canvas,
              boxShadow: "0 6px 18px -4px rgba(26,26,24,0.5)",
            }}
          >
            <PlusIcon size={24} sw={2.4} />
          </button>
        </div>

        <Item id="stats" label="Categorías" IconC={StatsIcon} />
        <Item id="profile" label="Perfil" IconC={UserIcon} />
      </div>
    </div>
  );
}

/* ============================================================
   App
   ============================================================ */
export default function App() {
  const [transactions, setTransactions] = useState(readStore);
  const [tab, setTab] = useState("home");
  const [filter, setFilter] = useState("all");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // formulario
  const [type, setType] = useState("expense");
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState(CATEGORIES.expense[0]);
  const [touched, setTouched] = useState(false);
  const [focusField, setFocusField] = useState(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => writeStore(transactions), [transactions]);
  useEffect(() => setCategory(CATEGORIES[type][0]), [type]);
  useEffect(() => {
    document.body.style.overflow = sheetOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sheetOpen]);

  // al cambiar de pestaña, vuelve arriba
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [tab]);

  const { income, expense, balance } = useMemo(() => {
    let inc = 0,
      exp = 0;
    for (const t of transactions) {
      if (t.type === "income") inc += t.amount;
      else exp += t.amount;
    }
    return { income: inc, expense: exp, balance: inc - exp };
  }, [transactions]);

  const visible = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .filter((t) => (filter === "all" ? true : t.type === filter)),
    [transactions, filter]
  );

  const animBalance = useAnimatedNumber(balance, 750);
  const animIncome = useAnimatedNumber(income, 750);
  const animExpense = useAnimatedNumber(expense, 750);

  const parsedAmount = parseFloat(String(amount).replace(",", "."));
  const amountValid = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const descValid = desc.trim().length > 0;
  const formValid = amountValid && descValid;
  const accent = type === "income" ? C.income : C.expense;

  const sanitizeAmount = (v) => {
    let s = v.replace(/[^\d.,]/g, "");
    const firstSep = s.search(/[.,]/);
    if (firstSep !== -1) {
      s = s.slice(0, firstSep + 1) + s.slice(firstSep + 1).replace(/[.,]/g, "");
    }
    return s;
  };

  const resetForm = () => {
    setAmount("");
    setDesc("");
    setType("expense");
    setCategory(CATEGORIES.expense[0]);
    setTouched(false);
    setFocusField(null);
  };

  const addTransaction = useCallback(() => {
    if (!formValid) {
      setTouched(true);
      haptic(20);
      return;
    }
    haptic(12);
    const tx = {
      id: uid(),
      type,
      amount: Math.round(parsedAmount * 100) / 100,
      description: desc.trim(),
      category,
      date: new Date().toISOString(),
    };
    setTransactions((prev) => [tx, ...prev]);
    resetForm();
    setSheetOpen(false);
  }, [formValid, type, parsedAmount, desc, category]);

  const removeTransaction = (id) => {
    haptic(10);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    setExpandedId(null);
  };

  const openSheet = () => {
    haptic(8);
    setSheetOpen(true);
  };

  const exportData = () => {
    try {
      const blob = new Blob([JSON.stringify(transactions, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `plink-datos-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      haptic(8);
    } catch {
      /* navegador sin soporte de descarga */
    }
  };

  const clearAll = () => {
    haptic(20);
    setTransactions([]);
    setExpandedId(null);
  };

  const fieldBorder = (name, invalid) => {
    if (invalid) return C.expense;
    if (focusField === name) return accent;
    return C.hairline;
  };

  const reveal = (delay) => ({
    opacity: mounted ? 1 : 0,
    transform: mounted ? "none" : "translateY(12px)",
    transition: `opacity 0.5s ${EASE} ${delay}ms, transform 0.5s ${SPRING} ${delay}ms`,
  });

  const meta = TAB_META[tab];

  return (
    <div
      className="min-h-screen w-full flex justify-center"
      style={{
        backgroundColor: sheetOpen ? C.modalBg : C.backdrop,
        transition: `background-color 0.45s ${EASE}`,
      }}
    >
      {/* ===== FRAME (se escala al presentar la hoja) ===== */}
      <div
        className="relative w-full max-w-md min-h-screen flex flex-col"
        style={{
          backgroundColor: C.canvas,
          color: C.ink,
          transformOrigin: "center top",
          transform: sheetOpen ? "scale(0.93) translateY(10px)" : "none",
          borderRadius: sheetOpen ? 26 : 0,
          overflow: sheetOpen ? "hidden" : "visible",
          transition: `transform 0.45s ${SPRING}, border-radius 0.45s ${EASE}`,
        }}
      >
        {/* ===================== HEADER (frosted, sticky) ===================== */}
        <header
          className="sticky top-0 z-20 px-6 pb-4"
          style={{
            paddingTop: SA.top,
            backgroundColor: scrolled ? "rgba(255,253,241,0.72)" : "rgba(255,253,241,0)",
            backdropFilter: scrolled ? "blur(18px) saturate(1.4)" : "none",
            WebkitBackdropFilter: scrolled ? "blur(18px) saturate(1.4)" : "none",
            borderBottom: `1px solid ${scrolled ? C.hairline : "transparent"}`,
            transition: `background-color 0.3s ${EASE}, border-color 0.3s ${EASE}`,
          }}
        >
          <div className="flex items-baseline justify-between" style={reveal(0)}>
            <h1 className="text-[26px] font-black tracking-tight" style={{ color: C.ink }}>
              PLINK<span style={{ color: accent }}>.</span>
            </h1>
            <span className="text-[11px] uppercase tracking-[0.16em]" style={{ color: C.muted }}>
              {transactions.length} mov.
            </span>
          </div>

          <div className="mt-6" style={reveal(60)}>
            <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: C.muted }}>
              {meta.eyebrow}
            </p>
            {tab === "home" ? (
              <p
                className="mt-1 text-[44px] font-bold leading-none tracking-tight tabular-nums"
                style={{ color: balance < 0 ? C.expense : C.income }}
              >
                {eur.format(animBalance)}
              </p>
            ) : (
              <p className="mt-1 text-[34px] font-black leading-none tracking-tight" style={{ color: C.ink }}>
                {meta.title}
              </p>
            )}
          </div>
        </header>

        {/* ===================== CONTENIDO (cambia por pestaña) ===================== */}
        <div key={tab} className="flex-1 flex flex-col">
          {tab === "home" && (
            <HomeView
              income={income}
              expense={expense}
              animIncome={animIncome}
              animExpense={animExpense}
              filter={filter}
              setFilter={setFilter}
              visible={visible}
              expandedId={expandedId}
              setExpandedId={setExpandedId}
              removeTransaction={removeTransaction}
              onAdd={openSheet}
            />
          )}
          {tab === "calendar" && <CalendarView transactions={transactions} />}
          {tab === "stats" && <StatsView transactions={transactions} />}
          {tab === "profile" && (
            <ProfileView transactions={transactions} balance={balance} onExport={exportData} onClear={clearAll} />
          )}
        </div>
      </div>

      {/* ===================== TAB BAR ===================== */}
      <TabBar tab={tab} setTab={setTab} onAdd={openSheet} hidden={sheetOpen} />

      {/* ===================== HOJA DE ALTA ===================== */}
      <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ pointerEvents: sheetOpen ? "auto" : "none" }}>
        <div className="absolute inset-0" onClick={() => setSheetOpen(false)} />

        <div
          className="relative w-full max-w-md rounded-t-[28px] px-6 pt-5"
          style={{
            backgroundColor: C.canvas,
            paddingBottom: SA.sheetBottom,
            boxShadow: "0 -12px 40px -12px rgba(0,0,0,0.35)",
            transform: sheetOpen ? "translateY(0)" : "translateY(110%)",
            transition: `transform 0.46s ${SPRING}`,
          }}
        >
          <div className="flex items-center justify-between mb-5">
            <span className="block rounded-full" style={{ width: 40, height: 4, backgroundColor: C.hairline }} />
            <button onClick={() => setSheetOpen(false)} aria-label="Cerrar" className="active:scale-90 transition-transform" style={{ color: C.muted }}>
              <CloseIcon size={22} />
            </button>
          </div>

          <div className="mb-5">
            <Segmented
              value={type}
              onChange={setType}
              options={[
                { key: "income", label: "Ingreso", color: C.income },
                { key: "expense", label: "Gasto", color: C.expense },
              ]}
            />
          </div>

          <Field label="Monto">
            <div
              className="flex items-center rounded-2xl px-4"
              style={{ backgroundColor: C.surface, border: `1.5px solid ${fieldBorder("amount", touched && !amountValid)}`, transition: `border-color 0.2s ${EASE}` }}
            >
              <input
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(sanitizeAmount(e.target.value))}
                onFocus={() => setFocusField("amount")}
                onBlur={() => setFocusField(null)}
                onKeyDown={(e) => e.key === "Enter" && addTransaction()}
                placeholder="0,00"
                className="flex-1 bg-transparent py-3.5 text-[17px] font-semibold tabular-nums outline-none"
                style={{ color: C.ink }}
              />
              <span className="text-[16px] font-semibold" style={{ color: C.muted }}>€</span>
            </div>
            {touched && !amountValid && <Hint>Introduce un monto mayor que cero.</Hint>}
          </Field>

          <Field label="Descripción">
            <input
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              onFocus={() => setFocusField("desc")}
              onBlur={() => setFocusField(null)}
              onKeyDown={(e) => e.key === "Enter" && addTransaction()}
              placeholder="Ej. Café con el equipo"
              maxLength={60}
              className="w-full rounded-2xl px-4 py-3.5 text-[16px] outline-none"
              style={{ backgroundColor: C.surface, color: C.ink, border: `1.5px solid ${fieldBorder("desc", touched && !descValid)}`, transition: `border-color 0.2s ${EASE}` }}
            />
            {touched && !descValid && <Hint>Añade una breve descripción.</Hint>}
          </Field>

          <Field label="Categoría">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES[type].map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className="px-3.5 py-2 rounded-full text-[13px] font-medium active:scale-95"
                    style={{
                      backgroundColor: active ? accent : C.surface,
                      color: active ? C.canvas : C.muted,
                      border: `1px solid ${active ? accent : C.hairline}`,
                      transition: `background-color 0.2s ${EASE}, transform 0.15s ${EASE}`,
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </Field>

          <button
            onClick={addTransaction}
            className="mt-6 w-full py-4 rounded-2xl text-[15px] font-semibold active:scale-[0.98]"
            style={{ backgroundColor: formValid ? C.ink : C.hairline, color: formValid ? C.canvas : C.muted, transition: `background-color 0.25s ${EASE}, transform 0.15s ${EASE}` }}
          >
            {type === "income" ? "Añadir ingreso" : "Añadir gasto"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   Subcomponentes compartidos
   ============================================================ */
function LegendRow({ dot, label, value }) {
  return (
    <div>
      <span className="flex items-center gap-2">
        <span className="rounded-full" style={{ width: 9, height: 9, backgroundColor: dot }} />
        <span className="text-[11px] uppercase tracking-[0.12em]" style={{ color: C.muted }}>{label}</span>
      </span>
      <p className="mt-1 text-[18px] font-bold tabular-nums" style={{ color: C.ink }}>{value}</p>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div className="mb-4">
      <p className="text-[11px] uppercase tracking-[0.16em] mb-2" style={{ color: C.muted }}>{label}</p>
      {children}
    </div>
  );
}

function Hint({ children }) {
  return <p className="mt-1.5 text-[12px]" style={{ color: C.expense }}>{children}</p>;
}

function EmptyState({ onAdd }) {
  return (
    <div className="rounded-3xl py-12 px-6 flex flex-col items-center text-center" style={{ border: `1px dashed ${C.hairline}` }}>
      <div className="flex items-center justify-center rounded-full mb-4" style={{ width: 48, height: 48, backgroundColor: C.surface, color: C.muted, border: `1px solid ${C.hairline}` }}>
        <PlusIcon size={22} />
      </div>
      <p className="text-[15px] font-medium" style={{ color: C.ink }}>Aún no hay movimientos</p>
      <p className="mt-1 text-[13px]" style={{ color: C.muted }}>Registra tu primer ingreso o gasto para empezar.</p>
      <button onClick={onAdd} className="mt-5 px-5 py-2.5 rounded-full text-[13px] font-semibold active:scale-95 transition-transform" style={{ backgroundColor: C.ink, color: C.canvas }}>
        Añadir movimiento
      </button>
    </div>
  );
}
