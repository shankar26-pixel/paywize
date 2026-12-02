"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { applyTheme, readTheme } from "@/components/shell";
import { CountUp } from "@/components/ui/count-up";
import {
  DataTable,
  Dash,
  DateTime,
  Mono,
  RowMenu,
  StatusDot,
} from "@/components/ui/data-table";
import { Dock, DockIcon, DockItem, DockLabel } from "@/components/ui/dock";
import { cx } from "@/components/ui/ds";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  AtSign,
  Bell,
  Check,
  ChevronRight,
  CircleCheck,
  CirclePlus,
  Clock,
  Download,
  FileChart,
  FileText,
  HandCoins,
  Home,
  Info,
  LayoutTemplate,
  LinkIcon,
  Landmark,
  Moon,
  QrCode,
  Receipt,
  RefreshCw,
  ScanQr,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  TriangleAlert,
  Undo,
  UserCheck,
  Zap,
} from "@/components/ui/icons";
import type { Ctx } from "./common";
import {
  DISPUTES as DISPUTE_DATA,
  inr as money,
  type Dispute as PgDispute,
  type TxnStatus,
} from "./pg-data";
import {
  DisputesPage,
  ModuleFrame,
  RefundsPage,
  ReportsPage,
  TransactionsPage,
} from "./pg-pages";

/* Payment Gateway page (Figma "Dashboard v3 · Glass" frame). Demo data only. */

const card = "rounded-3xl border border-line-2 bg-surface";

function Tile({
  tone,
  size = 36,
  children,
}: {
  tone: string;
  size?: number;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        "flex shrink-0 items-center justify-center rounded-full",
        tone,
      )}
      style={{ width: size, height: size }}
    >
      {children}
    </span>
  );
}

function RoundBtn({
  outline,
  label,
  onClick,
}: {
  outline?: boolean;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cx(
        "flex size-9 shrink-0 items-center justify-center rounded-full",
        outline
          ? "border border-line bg-surface text-ink"
          : "bg-btn text-btn-text",
      )}
    >
      <ArrowRight size={16} />
    </button>
  );
}

type ChipTone = "success" | "warning" | "error" | "brand" | "plain";
const CHIP: Record<ChipTone, string> = {
  success: "border-on-success/60 bg-success-container text-on-success",
  warning: "border-on-warning/60 bg-warning-container text-on-warning",
  error: "border-on-error/60 bg-error-container text-on-error",
  brand: "border-brand-dark/60 bg-brand-container text-brand-dark",
  plain: "border-line text-ink-2",
};
function Chip({ tone, children }: { tone: ChipTone; children: ReactNode }) {
  return (
    <span
      className={cx(
        "t-12s inline-flex h-6 shrink-0 items-center rounded-full border-[0.5px] px-2.5 whitespace-nowrap",
        CHIP[tone],
      )}
    >
      {children}
    </span>
  );
}

/* ───────────── Sidebar ───────────── */

/** Every side-nav item opens a view. Payment Gateway is built; the rest show a "coming soon" page for now. */
const NAV = [
  {
    id: "dashboard",
    label: "Dashboard",
    Icon: Home,
    blurb:
      "Your business at a glance. Collections, settlements and disputes are in Payment Gateway now.",
  },
  { id: "pg", label: "Payment Gateway", Icon: HandCoins, blurb: "" },
  { id: "collections", label: "Collections", Icon: Download, blurb: "" },
  {
    id: "payouts",
    label: "Payouts",
    Icon: ArrowUpRight,
    blurb: "Send money to vendors and customers from one place.",
  },
  {
    id: "settlements",
    label: "Settlements",
    Icon: Landmark,
    blurb: "Follow every settlement to your bank account, with its UTR.",
  },
  {
    id: "refunds",
    label: "Refunds",
    Icon: Undo,
    blurb: "Issue refunds and see where each one stands.",
  },
  {
    id: "kyc",
    label: "KYC",
    Icon: UserCheck,
    blurb: "Your business verification and documents, in one place.",
  },
  {
    id: "compliance",
    label: "Compliance",
    Icon: ShieldCheck,
    blurb: "Compliance certificates and what is due next.",
  },
  {
    id: "reports",
    label: "Reports",
    Icon: FileChart,
    blurb: "Download collection and settlement reports.",
  },
  {
    id: "disputes",
    label: "Disputes",
    Icon: TriangleAlert,
    blurb: "Respond to chargebacks and disputes before the deadline.",
  },
] as const;
type View = (typeof NAV)[number]["id"] | "transactions";
type Preset = { q?: string; status?: TxnStatus | "All" };
type Nav = {
  go: (v: View, preset?: Preset) => void;
  toast: (title: string, text?: string) => void;
};
const NavContext = createContext<Nav>({ go: () => {}, toast: () => {} });
const useNav = () => useContext(NavContext);

/** Light and dark switch. With no saved choice it starts from the system setting. */
function ThemeSwitch() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved = readTheme();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDark(
      saved === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
        : saved === "dark",
    );
  }, []);
  return (
    <button
      type="button"
      onClick={() => {
        applyTheme(dark ? "light" : "dark");
        setDark(!dark);
      }}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Switch to light theme" : "Switch to dark theme"}
      className="flex size-10 items-center justify-center rounded-full text-ink-2 hover:bg-container"
    >
      {dark ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  );
}

function Sidebar({ view, onView }: { view: View; onView: (v: View) => void }) {
  return (
    <aside
      className={cx(
        card,
        "fixed top-3 left-3 z-30 hidden h-[calc(100vh-24px)] w-16 flex-col items-center justify-between p-3 md:flex",
      )}
      aria-label="Main navigation"
    >
      <div className="flex w-10 flex-col gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/figma/auth/mark.svg"
          alt="Paywize"
          draggable={false}
          className="pointer-events-none size-10 shrink-0 select-none"
        />
        <Dock>
          {NAV.map(({ id, label, Icon }) => (
            <DockItem
              key={id}
              label={label}
              active={view === id}
              onClick={() => onView(id)}
            >
              <DockLabel>{label}</DockLabel>
              <DockIcon>
                <Icon className="size-full" />
              </DockIcon>
            </DockItem>
          ))}
        </Dock>
      </div>
      <div className="flex flex-col gap-2">
        <ThemeSwitch />
        <button
          type="button"
          aria-label="Settings"
          className="flex size-10 items-center justify-center rounded-full text-ink-2 hover:bg-container"
        >
          <Settings size={20} />
        </button>
        <span className="t-14m flex size-10 items-center justify-center rounded-full border-[0.5px] border-on-warning bg-warning-container text-on-warning">
          RS
        </span>
      </div>
    </aside>
  );
}

function ComingSoon({
  item,
  onOpenPg,
}: {
  item: (typeof NAV)[number];
  onOpenPg: () => void;
}) {
  const { Icon, label, blurb } = item;
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 text-center">
      <span className="flex size-[72px] items-center justify-center rounded-full bg-brand-container text-brand">
        <Icon size={32} />
      </span>
      <div className="flex flex-col gap-2">
        <h1 className="t-28b text-ink">{label}</h1>
        <p className="t-18s text-brand">Coming soon</p>
        <p className="t-14r max-w-[380px] text-ink-2">{blurb}</p>
      </div>
      <button
        type="button"
        onClick={onOpenPg}
        className="t-14s h-10 rounded-full bg-btn px-6 text-btn-text"
      >
        Open Payment Gateway
      </button>
    </div>
  );
}

/* ───────────── Header and greeting ───────────── */

/** Search, notifications and Create Payment. Shown above every Payment Gateway page. */
function TopBar() {
  const { go, toast } = useNav();
  const [q, setQ] = useState("");
  return (
    <div className="flex items-center justify-between gap-3">
      <form
        className="flex h-10 w-full max-w-[454px] items-center gap-2 rounded-3xl border border-line bg-surface px-3 text-ink-3 focus-within:border-brand"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) go("transactions", { q: q.trim() });
        }}
        role="search"
      >
        <Search size={16} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search transactions"
          className="t-14r min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-3"
          placeholder="Search a transaction ID, UTR, customer…"
        />
      </form>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Notifications"
          onClick={() =>
            toast("You are all caught up", "No new notifications.")
          }
          className="relative flex size-10 items-center justify-center rounded-full border border-line-2 bg-surface text-ink"
        >
          <Bell size={18} />
          <span className="absolute top-[7px] right-[10px] size-2 rounded-full border border-surface bg-error" />
        </button>
        <button
          type="button"
          onClick={() =>
            toast(
              "Create Payment is coming soon",
              "Payment links and QR codes are on the way.",
            )
          }
          className="t-14s hidden h-10 items-center gap-2 rounded-full bg-brand px-6 text-on-brand sm:flex"
        >
          <CirclePlus size={20} /> Create Payment
        </button>
      </div>
    </div>
  );
}

function Header({
  period,
  setPeriod,
}: {
  period: number;
  setPeriod: (n: number) => void;
}) {
  return (
    <>
      <TopBar />
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 px-4">
        <div className="flex flex-col gap-2">
          <h1 className="t-28b text-ink">PG Collection</h1>
          <p className="t-14r flex items-center gap-2 text-ink-2">
            <span className="size-2 rounded-full bg-success" /> Live · Thursday,
            29 October 2026 · updated 3:32 PM
            <RefreshCw size={18} />
          </p>
        </div>
        <div
          className="flex gap-1 rounded-[20px] bg-container p-1"
          role="tablist"
          aria-label="Period"
        >
          {["Today", "7 days", "30 days"].map((t, i) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={i === period}
              onClick={() => setPeriod(i)}
              className={cx(
                "t-14s h-8 rounded-2xl px-4",
                i === period ? "bg-surface text-ink shadow-sm" : "text-ink-2",
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

/* ───────────── KPIs and quick links ───────────── */

function Delta({ children }: { children: ReactNode }) {
  return (
    <span className="t-12s inline-flex items-center gap-0.5 rounded-full bg-success-container py-1 pr-2.5 pl-2 text-on-success">
      <ArrowUpRight size={14} /> {children}
    </span>
  );
}
function Neutral({ children }: { children: ReactNode }) {
  return (
    <span className="t-12s rounded-full bg-container px-2.5 py-1 whitespace-nowrap text-ink-2">
      {children}
    </span>
  );
}
function Kpi({
  icon,
  tone,
  label,
  children,
  foot,
}: {
  icon: ReactNode;
  tone: string;
  label: string;
  children: ReactNode;
  foot: ReactNode;
}) {
  return (
    <div
      className={cx(card, "flex min-h-[175px] flex-col justify-between p-5")}
    >
      <div className="flex items-center gap-3">
        <Tile tone={tone}>{icon}</Tile>
        <p className="t-12s text-[11px]! tracking-[0.06em] whitespace-nowrap text-ink-2 uppercase">
          {label}
        </p>
      </div>
      <div className="flex flex-col gap-3.5">
        {children}
        <div className="flex items-center gap-2">{foot}</div>
      </div>
    </div>
  );
}
const Big = ({
  value,
  decimals,
  prefix,
  suffix,
  note,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  note?: string;
}) => (
  <p className="flex flex-wrap items-center gap-x-2">
    <span className="t-28b text-ink">
      <CountUp
        value={value}
        decimals={decimals}
        prefix={prefix}
        suffix={suffix}
      />
    </span>
    {note && <span className="t-12s text-ink-2">({note})</span>}
  </p>
);

const LINKS = [
  { icon: ScanQr, label: "Static QR" },
  { icon: QrCode, label: "Dynamic QR" },
  { icon: LinkIcon, label: "Payment Links" },
  { icon: LayoutTemplate, label: "Payment Pages", badge: "New" },
  { icon: FileText, label: "Reports" },
  { icon: AtSign, label: "VPA" },
  { icon: Landmark, label: "Settlement Account" },
];

function QuickLinks() {
  const { go, toast } = useNav();
  const open = (label: string) => {
    if (label === "Reports") go("reports");
    else if (label === "Settlement Account") go("settlements");
    else toast(`${label} is coming soon`, "We are still building this.");
  };
  return (
    <div className={cx(card, "flex flex-col gap-4 p-4")}>
      <p className="font-bold text-[14px] text-ink">Quick Links</p>
      <div className="grid grid-cols-3 gap-y-6">
        {LINKS.map(({ icon: Icon, label, badge }) => (
          <button
            key={label}
            type="button"
            onClick={() => open(label)}
            className="relative flex flex-col items-center gap-1.5"
          >
            <span className="flex size-11 items-center justify-center rounded-full bg-container text-brand">
              <Icon size={20} />
            </span>
            <span className="text-[12px] leading-4 font-semibold text-ink">
              {label}
            </span>
            {badge && (
              <span className="absolute top-0 right-3 rounded-2xl bg-success px-2 py-1 text-[10px] leading-[14px] font-semibold text-white">
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ───────────── Needs your attention ───────────── */

const ATTENTION = [
  {
    icon: ShieldAlert,
    tone: "bg-error-container text-error",
    title: "12 open disputes",
    sub: "₹41,200 at risk",
    to: "disputes",
  },
  {
    icon: Activity,
    tone: "bg-warning-container text-warning",
    title: "SBI net banking slow",
    sub: "Success 82% vs 94%",
    to: "bank",
  },
  {
    icon: FileText,
    tone: "bg-info-container text-info",
    title: "GST cert. expiring",
    sub: "Expires in 12 days",
    to: "compliance",
  },
  {
    icon: Clock,
    tone: "bg-warning-container text-warning",
    title: "Payment processing",
    sub: "Awaiting bank confirmation",
    to: "pending",
  },
];

function Attention() {
  const { go, toast } = useNav();
  const open = (to: string) => {
    if (to === "bank")
      toast("Bank health", "A detailed view of each bank is coming soon.");
    else if (to === "pending") go("transactions", { status: "Pending" });
    else go(to as View);
  };
  return (
    <div className="flex flex-col gap-4">
      <div
        className="flex items-center gap-3"
        role="separator"
        aria-label="Needs attention"
      >
        <span className="t-12s tracking-[0.06em] whitespace-nowrap text-ink-2 uppercase">
          Needs attention
        </span>
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ATTENTION.map(({ icon: Icon, tone, title, sub, to }) => (
          <div
            key={title}
            className={cx(card, "flex items-center gap-3.5 p-1.5")}
          >
            <span
              className={cx(
                "flex size-11 shrink-0 items-center justify-center rounded-full",
                tone,
              )}
            >
              <Icon size={20} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="t-14s truncate text-ink">{title}</span>
              <span className="t-12r truncate text-ink-2">{sub}</span>
            </span>
            <RoundBtn
              outline
              label={`Open ${title}`}
              onClick={() => open(to)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────────── Collection snapshot ───────────── */

type Bucket = { label: string; range?: string; t?: number; y?: number };
type Series = { total: number; against: string; data: Bucket[] };

const HATCH =
  "repeating-linear-gradient(135deg, #8b8ba3 0 1px, transparent 1px 5px)";
const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

const dayLabel = (d: Date) =>
  d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Demo data for each period: today by hour, the last 7 days, and the last 30 days in 3-day blocks. */
const SERIES: Series[] = [
  {
    total: 927700.48,
    against: "Yesterday (same hour)",
    data: [
      ["09:00", 31200, 41500],
      ["10:00", 61850, 79800],
      ["11:00", 112300, 120600],
      ["12:00", 141050, 131900],
      ["13:00", 101700, 90300],
      ["14:00", 150420, 131947],
      ["15:00", 82600, 110400],
    ]
      .map(([label, t, y]) => ({
        label: label as string,
        t: t as number,
        y: y as number,
      }))
      .concat(["16:00", "17:00", "18:00"].map((label) => ({ label }) as never)),
  },
  (() => {
    const t = [684300, 712850, 598400, 745100, 803900, 861250, 927700];
    const y = [650100, 690400, 612900, 702300, 778800, 820600, 825300];
    const start = new Date(2026, 9, 23);
    return {
      total: t.reduce((s, n) => s + n, 0),
      against: "Previous 7 days",
      data: t.map((v, i) => {
        const d = addDays(start, i);
        return {
          label: `${d.toLocaleDateString("en-IN", { weekday: "short" })} ${d.getDate()}`,
          range: dayLabel(d),
          t: v,
          y: y[i],
        };
      }),
    };
  })(),
  (() => {
    const t = [
      1820400, 1954100, 1768900, 2106500, 2243800, 2051300, 2318700, 2189400,
      2402900, 2567300,
    ];
    const y = [
      1710200, 1893600, 1802100, 1988400, 2105900, 2144800, 2201300, 2236700,
      2290100, 2288600,
    ];
    const start = new Date(2026, 8, 30);
    return {
      total: t.reduce((s, n) => s + n, 0),
      against: "Previous 30 days",
      data: t.map((v, i) => {
        const a = addDays(start, i * 3);
        return {
          label: dayLabel(a),
          range: `${dayLabel(a)} – ${dayLabel(addDays(a, 2))}`,
          t: v,
          y: y[i],
        };
      }),
    };
  })(),
];

/** A round axis maximum so four gridlines land on clean numbers. */
function axisFor(max: number) {
  const raw = max / 3.8;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  return { step, top: step * 4 };
}
function compact(v: number, rupee: boolean) {
  if (v === 0) return "0";
  const [n, u] =
    v >= 1e7 ? [v / 1e7, "Cr"] : v >= 1e5 ? [v / 1e5, "L"] : [v / 1e3, "K"];
  return `${rupee ? "₹" : ""}${Number.isInteger(n) ? n : n.toFixed(1)}${u}`;
}

function Snapshot({ period }: { period: number }) {
  const { go } = useNav();
  const { total, against, data } = SERIES[period];
  const live = data.filter((d) => d.t !== undefined);
  const peak = live.reduce(
    (best, d) => ((d.t ?? 0) > (best.t ?? 0) ? d : best),
    live[0],
  );
  const [picked, setPicked] = useState<string>(peak.label);
  const [hover, setHover] = useState<string | null>(null);
  const activeLabel = hover ?? picked;
  const max = Math.max(...live.map((d) => Math.max(d.t ?? 0, d.y ?? 0)));
  const { step, top } = axisFor(max);
  const px = (v: number) => Math.min((v / top) * 200, 196);
  const gridLabels = [4, 3, 2, 1, 0].map((n) => compact(step * n, n === 4));

  const tip = (d: Bucket, i: number) => {
    const change = d.y ? ((d.t ?? 0) - d.y) / d.y : null;
    const lift = Math.min(px(Math.max(d.t ?? 0, d.y ?? 0)) + 10, 196);
    const edge =
      i < 2
        ? "left-0"
        : i >= data.length - 2
          ? "right-0"
          : "left-1/2 -translate-x-1/2";
    return (
      <div
        className="pointer-events-none absolute inset-x-0 z-10"
        style={{ bottom: lift }}
      >
        <span
          className={cx(
            "t-12r absolute bottom-0 rounded-lg bg-btn px-3 py-2 whitespace-nowrap text-btn-text",
            edge,
          )}
        >
          {d.range ?? d.label} · {inr(d.t ?? 0)}
          {change !== null &&
            ` (${change >= 0 ? "+" : "−"}${Math.abs(Math.round(change * 100))}%)`}
        </span>
        <span className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 bg-btn" />
      </div>
    );
  };

  return (
    <div className={cx(card, "flex flex-col gap-4 p-5")}>
      <div className="flex items-start gap-4">
        <div className="flex flex-1 flex-col gap-1.5">
          <p className="t-14m text-ink-2">Collection snapshot</p>
          <p className="t-28b text-ink">
            <CountUp
              key={period}
              value={total}
              decimals={2}
              prefix="₹"
              dim="text-ink"
            />
          </p>
        </div>
        <RoundBtn label="Open collections" onClick={() => go("collections")} />
      </div>
      <div className="relative h-[262px] w-full overflow-x-auto">
        <div className="relative h-full min-w-[520px]">
          {gridLabels.map((l, i) => (
            <div key={i}>
              <span
                className="absolute left-0 text-[10px] leading-3 font-semibold text-ink-3"
                style={{ top: 16 + i * 50 }}
              >
                {l}
              </span>
              <div
                className="absolute right-0 left-12 h-px bg-line-2"
                style={{ top: 22 + i * 50 }}
              />
            </div>
          ))}
          <div className="absolute top-[26px] right-0 left-12 bottom-6 flex items-end justify-between px-1">
            {data.map((x, i) => {
              const on = x.label === activeLabel;
              return (
                <div
                  key={x.label}
                  className="relative flex w-[46px] flex-col items-center"
                >
                  {on && x.t !== undefined && tip(x, i)}
                  <div className="relative flex h-[196px] w-full items-end justify-center">
                    {x.t !== undefined ? (
                      <button
                        type="button"
                        aria-pressed={x.label === picked}
                        aria-label={`${x.range ?? x.label}: ${inr(x.t)}${x.y ? `, ${inr(x.y)} ${against.toLowerCase()}` : ""}`}
                        onClick={() => setPicked(x.label)}
                        onMouseEnter={() => setHover(x.label)}
                        onMouseLeave={() => setHover(null)}
                        onFocus={() => setHover(x.label)}
                        onBlur={() => setHover(null)}
                        className="absolute inset-0 flex cursor-pointer items-end justify-center rounded-t-xl outline-none focus-visible:ring-2 focus-visible:ring-brand"
                      >
                        {x.y !== undefined && (
                          <span
                            className="absolute bottom-0 w-[46px] rounded-t-xl bg-container"
                            style={{ height: px(x.y), backgroundImage: HATCH }}
                          />
                        )}
                        <span
                          className={cx(
                            "relative w-[33px] rounded-t-xl transition-[height,background-color] duration-500",
                            on ? "bg-brand" : "bg-brand-2",
                          )}
                          style={{ height: px(x.t) }}
                        />
                      </button>
                    ) : (
                      <span className="h-11 w-9 rounded-t-xl bg-container" />
                    )}
                  </div>
                  <span
                    className={cx(
                      "t-12m absolute -bottom-6 whitespace-nowrap",
                      on ? "text-ink" : "text-ink-3",
                    )}
                  >
                    {x.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
        <span className="t-12m flex items-center gap-1.5 text-ink-2">
          <span className="size-2 rounded-full bg-brand" />{" "}
          {["Today", "Last 7 days", "Last 30 days"][period]}
        </span>
        <span className="t-12m flex items-center gap-1.5 text-ink-2">
          <span
            className="h-2 w-3.5 rounded-[2px] border border-ink-3 bg-container"
            style={{ backgroundImage: HATCH }}
          />{" "}
          {against}
        </span>
      </div>
    </div>
  );
}

/* ───────────── Settlements ───────────── */

function Settlements() {
  const { go } = useNav();
  const cell = (
    icon: ReactNode,
    tone: string,
    label: string,
    amount: string,
    note: string,
    line1: string,
    line2: ReactNode,
  ) => (
    <div className="flex flex-1 flex-col gap-4 rounded-[20px] border border-line-2 bg-surface p-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <Tile tone={tone} size={32}>
            {icon}
          </Tile>
          <p className="t-14m text-ink-2">{label}</p>
        </div>
        <p className="flex flex-wrap items-center gap-3">
          <span className="t-22b text-ink">{amount}</span>
          <span className="t-12r text-ink-2">{note}</span>
        </p>
      </div>
      <hr className="border-line-2" />
      <div className="flex items-center justify-between gap-3">
        <span className="flex flex-col gap-1">
          <span className="t-14m text-ink">{line1}</span>
          <span className="t-12r text-ink-2">{line2}</span>
        </span>
        <RoundBtn
          outline
          label={`Open ${label}`}
          onClick={() => go("settlements")}
        />
      </div>
    </div>
  );
  return (
    <div className={cx(card, "flex flex-col gap-4 p-5")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <p className="t-16s text-ink">Settlements</p>
          <span className="t-12s flex items-center gap-1.5 rounded-full bg-container px-2.5 py-1 text-ink-2">
            <span className="size-3 rounded-[2px] bg-error" /> HDFC ••9489
          </span>
        </div>
        <p className="t-12m flex items-center gap-2 text-ink-3">
          <Info size={16} /> Not affected by date filters
        </p>
      </div>
      <div className="flex flex-col gap-3 md:flex-row">
        {cell(
          <CircleCheck size={16} className="text-success" />,
          "bg-success-container",
          "Settled",
          "₹8,30,450.75",
          "29,379 payments",
          "UTR 407813414008",
          "Yesterday • 12/06/2024 @ 12:30PM",
        )}
        {cell(
          <Clock size={16} className="text-warning" />,
          "bg-warning-container",
          "Unsettled",
          "₹6,56,546.66",
          "19,785 payments",
          "Next settlement",
          "Expected within 24 hours",
        )}
      </div>
    </div>
  );
}

/* ───────────── Payment mix ───────────── */

const MIX = [
  {
    name: "UPI",
    pct: 58,
    amt: "₹5,38,066",
    rate: "95.3%",
    tone: "success" as const,
    color: "var(--brand-primary)",
  },
  {
    name: "Cards",
    pct: 28,
    amt: "₹2,59,756",
    rate: "91.5%",
    tone: "success" as const,
    color: "var(--brand-secondary)",
  },
  {
    name: "Net banking",
    pct: 14,
    amt: "₹1,29,878",
    rate: "88.3%",
    tone: "warning" as const,
    color: "var(--info)",
  },
];

function PaymentMix() {
  const r = 82;
  const c = 2 * Math.PI * r;
  const starts = MIX.map((_, i) =>
    MIX.slice(0, i).reduce((n, m) => n + (m.pct / 100) * c, 0),
  );
  return (
    <div className={cx(card, "flex flex-col gap-4 p-6")}>
      <div className="flex flex-col gap-1">
        <p className="t-16s text-ink">Payment mix</p>
        <p className="t-12r text-ink-2">
          Today · select a method to see its transactions
        </p>
      </div>
      <div className="flex flex-col items-center gap-8 sm:flex-row sm:justify-between">
        <div className="relative size-[199px] shrink-0">
          <svg
            viewBox="0 0 200 200"
            className="-rotate-90"
            role="img"
            aria-label="Payment mix donut"
          >
            {MIX.map((m, i) => {
              const len = (m.pct / 100) * c;
              return (
                <circle
                  key={m.name}
                  cx="100"
                  cy="100"
                  r={r}
                  fill="none"
                  stroke={m.color}
                  strokeWidth="32"
                  strokeDasharray={`${len - 3} ${c - len + 3}`}
                  strokeDashoffset={-starts[i]}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[26px] leading-8 font-bold text-ink">
              ₹9.27L
            </span>
            <span className="text-[20px] leading-6 font-semibold text-ink-3">
              collected
            </span>
          </div>
        </div>
        <div className="flex w-full flex-col gap-5 sm:max-w-[474px]">
          {MIX.map((m) => (
            <div
              key={m.name}
              className="flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-4">
                <span
                  className="size-3 rounded-full"
                  style={{ background: m.color }}
                />
                <span className="flex flex-col gap-1">
                  <span className="t-14s text-ink">{m.name}</span>
                  <span className="t-14m text-ink-3">
                    {m.pct}% · {m.amt}
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Chip tone={m.tone}>{m.rate}</Chip>
                <ChevronRight size={14} className="text-ink-2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ───────────── Right column ───────────── */

function SmartRecovery() {
  const [agree, setAgree] = useState(false);
  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-brand p-6 text-on-brand">
      <div className="flex items-center gap-2.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/15">
          <Sparkles size={20} />
        </span>
        <p className="t-14s flex-1 text-brand-container">Smart Recovery</p>
        <button
          type="button"
          className="t-14s flex items-center gap-1 text-brand-container underline"
        >
          How it works <ChevronRight size={14} />
        </button>
      </div>
      <p className="t-18s">Win back ₹38,240 from failed payments today</p>
      <div className="flex flex-col gap-3 rounded-xl bg-[#4331aa] px-4 py-3">
        <div className="flex items-start justify-between">
          <div className="flex flex-col gap-1">
            <span className="t-16s">61 / 68</span>
            <span className="t-12r text-brand-container">
              retryable failures
            </span>
          </div>
          <div className="flex w-[130px] flex-col gap-1">
            <span className="t-16s">~61%</span>
            <span className="t-12r text-brand-container">
              expected win-back
            </span>
          </div>
        </div>
        <hr className="border-white/20" />
        <div className="flex flex-col gap-1">
          <span className="t-16s">1.5% + GST on recovered payments</span>
          <span className="t-12r text-brand-container">
            No setup fee · nothing to pay if a retry fails
          </span>
        </div>
      </div>
      <label className="flex cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
          className="peer sr-only"
        />
        <span className="flex size-4 shrink-0 items-center justify-center rounded-[4px] border-[1.5px] border-white/80 peer-checked:bg-white peer-checked:text-brand peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white">
          {agree && <Check size={12} strokeWidth={2.5} />}
        </span>
        <span className="t-12r">
          I agree to automatic retries. Customers are notified; turn off
          anytime.
        </span>
      </label>
      <button
        type="button"
        disabled={!agree}
        className="t-14s h-10 rounded-full bg-btn px-6 text-btn-text disabled:opacity-60"
      >
        Turn on Smart Recovery
      </button>
    </div>
  );
}

type Dispute = { id: string; title: string; amount: string; daysLeft: number };

/** The card shows the three most urgent open disputes; the counts above cover all of them. */
const SHOWN = 3;

/** Closest deadline first. Two days or less is red, a week or less amber, later is neutral. */
function dueTone(days: number): ChipTone {
  return days <= 2 ? "error" : days <= 7 ? "warning" : "plain";
}

function Disputes({
  items,
  actionRequired,
  inReview,
  resolved,
}: {
  items: Dispute[];
  actionRequired: number;
  inReview: number;
  resolved: number;
}) {
  const { go } = useNav();
  const sorted = [...items].sort((a, b) => a.daysLeft - b.daysLeft);
  const shown = sorted.slice(0, SHOWN);
  return (
    <div className={cx(card, "flex flex-col gap-3 p-5")}>
      <div className="t-16s flex items-center gap-2">
        <p className="flex-1 text-ink">Disputes</p>
        <button
          type="button"
          onClick={() => go("disputes")}
          className="t-12s inline-flex items-center gap-1 text-brand"
        >
          View all <ArrowUpRight size={16} />
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Chip tone={actionRequired ? "error" : "plain"}>
          {actionRequired} action required
        </Chip>
        <Chip tone={inReview ? "warning" : "plain"}>{inReview} in review</Chip>
        <Chip tone="success">{resolved} resolved</Chip>
      </div>
      {shown.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface-variant px-4 py-8 text-center">
          <Tile tone="bg-success-container" size={40}>
            <CircleCheck size={20} className="text-success" />
          </Tile>
          <p className="t-14s text-ink">No open disputes</p>
          <p className="t-12r text-ink-2">
            New disputes show up here with their response deadline.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((d) => (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => go("disputes")}
                className="flex w-full items-center gap-2.5 rounded-2xl bg-surface-variant py-3 pr-3 pl-3.5 text-left transition-colors hover:bg-container"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="t-14s truncate text-ink">{d.title}</span>
                  <span className="t-12r text-ink-2">
                    #{d.id} · {d.amount}
                  </span>
                </span>
                <Chip tone={dueTone(d.daysLeft)}>{d.daysLeft}d left</Chip>
                <ChevronRight size={14} className="shrink-0 text-ink-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type Ask = { icon: typeof Activity; text: string; reply: string };
const ASKS: Ask[] = [
  {
    icon: Activity,
    text: "Why is today’s settlement lower than yesterday’s?",
    reply:
      "Today’s settlement is lower mainly because fewer payments have cleared so far, and ₹6,56,546.66 is still unsettled. The next settlement is expected within 24 hours. (Sample answer.)",
  },
  {
    icon: Landmark,
    text: "Which bank is failing the most right now?",
    reply:
      "SBI net banking is the weakest right now, with a success rate of 82% against its usual 94%. HDFC and ICICI are normal. (Sample answer.)",
  },
  {
    icon: LinkIcon,
    text: "Create a ₹5,000 payment link for Rahul",
    reply:
      "Ready to create a ₹5,000 payment link for Rahul. I’ll ask for his mobile number or email before I send it. (Sample answer.)",
  },
];
const FALLBACK =
  "I’ve noted that. Answers to your own questions will appear here once Ask Paywize is connected. (Sample answer.)";

type Msg = { from: "you" | "ai"; text: string };

function AskPaywize() {
  const [q, setQ] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [msgs, busy]);

  const send = (text: string) => {
    const v = text.trim();
    if (!v || busy) return;
    setMsgs((m) => [...m, { from: "you", text: v }]);
    setQ("");
    setBusy(true);
    const reply = ASKS.find((a) => a.text === v)?.reply ?? FALLBACK;
    timer.current = setTimeout(() => {
      setMsgs((m) => [...m, { from: "ai", text: reply }]);
      setBusy(false);
    }, 900);
  };

  return (
    <div className={cx(card, "flex min-h-[300px] flex-1 flex-col gap-3 p-5")}>
      <div className="flex items-center gap-2">
        <Sparkles size={18} className="text-brand" />
        <p className="t-16s flex-1 text-ink">Ask Paywize</p>
        {msgs.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearTimeout(timer.current);
              setMsgs([]);
              setBusy(false);
            }}
            className="t-12s text-brand"
          >
            New chat
          </button>
        )}
        <Chip tone="brand">AI</Chip>
      </div>

      {msgs.length === 0 ? (
        <>
          <p className="t-12r text-ink-2">
            Ask in plain language, or let it act for you.
          </p>
          <div className="flex flex-wrap gap-2">
            {ASKS.map(({ icon: Icon, text }) => (
              <button
                key={text}
                type="button"
                onClick={() => send(text)}
                className="t-12s flex items-center gap-2 rounded-2xl border border-line py-2 pr-3 pl-2.5 text-left text-ink-2 transition-colors hover:border-brand hover:bg-brand-container hover:text-brand-dark"
              >
                <Icon size={16} className="shrink-0 text-brand" />
                {text}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div
          className="flex max-h-[240px] flex-col gap-2.5 overflow-y-auto pr-1"
          role="log"
          aria-live="polite"
        >
          {msgs.map((m, i) => (
            <p
              key={i}
              className={cx(
                "t-12r max-w-[88%] rounded-2xl px-3.5 py-2.5",
                m.from === "you"
                  ? "self-end bg-brand text-on-brand"
                  : "self-start bg-surface-variant text-ink",
              )}
            >
              {m.text}
            </p>
          ))}
          {busy && (
            <span
              className="flex gap-1 self-start rounded-2xl bg-surface-variant px-3.5 py-3"
              aria-label="Paywize is typing"
            >
              {[0, 1, 2].map((d) => (
                <span
                  key={d}
                  className="size-1.5 animate-pulse rounded-full bg-ink-3"
                  style={{ animationDelay: `${d * 150}ms` }}
                />
              ))}
            </span>
          )}
          <div ref={end} />
        </div>
      )}

      <div className="flex-1" />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(q);
        }}
        className="flex items-center rounded-3xl border border-transparent bg-surface-variant py-2.5 pr-2.5 pl-4 focus-within:border-brand"
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Ask Paywize"
          className="t-14r min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-3"
          placeholder="Ask anything about your payments…"
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={!q.trim() || busy}
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-btn text-btn-text transition-opacity disabled:opacity-40"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}

/* ───────────── Recent transactions ───────────── */

type Status = "Success" | "Failed" | "Pending" | "Refunded";
const TXN_TONE: Record<Status, "success" | "error" | "warning" | "brand"> = {
  Success: "success",
  Failed: "error",
  Pending: "warning",
  Refunded: "brand",
};
const TXNS: { irn: string; method: string; utr: string; status: Status }[] = [
  {
    irn: "YEURB4FS404G",
    method: "UPI Intent",
    utr: "407813414008",
    status: "Success",
  },
  { irn: "ZD8Y3K2F6T", method: "Credit Card", utr: "-", status: "Failed" },
  { irn: "LJ3M0K9W5X", method: "UPI QR", utr: "-", status: "Pending" },
  {
    irn: "QJ7P2T5D8H",
    method: "Net Banking",
    utr: "407813414008",
    status: "Success",
  },
  {
    irn: "QJ7P2T5D8H",
    method: "Debit Card",
    utr: "407813414008",
    status: "Refunded",
  },
];

function Transactions() {
  const { go } = useNav();
  return (
    <DataTable
      title="Recent transactions"
      paginate={false}
      controls={
        <button
          type="button"
          onClick={() => go("collections")}
          className="t-12s inline-flex items-center gap-1 text-brand"
        >
          View all <ArrowUpRight size={16} />
        </button>
      }
      rows={TXNS}
      cols={[
        {
          head: "Date",
          cell: () => <DateTime date="28/02/24" time="12:41 AM" />,
        },
        { head: "IRN", cell: (t) => <Mono>{t.irn}</Mono> },
        { head: "Method", cell: (t) => t.method },
        { head: "UTR", cell: (t) => (t.utr === "-" ? <Dash /> : t.utr) },
        { head: "Amount", cell: () => "₹2,590.00" },
        {
          head: "Status",
          cell: (t) => (
            <StatusDot tone={TXN_TONE[t.status]}>{t.status}</StatusDot>
          ),
        },
        { head: "Action", cell: () => <RowMenu /> },
      ]}
    />
  );
}

/* ───────────── Page ───────────── */

export function PaymentGateway(ctx: Ctx) {
  const { toast } = ctx;
  const [period, setPeriod] = useState(0);
  const [view, setView] = useState<View>("pg");
  const [preset, setPreset] = useState<Preset>({});
  const [disputes, setDisputes] = useState<PgDispute[]>(DISPUTE_DATA);

  const go = (v: View, p: Preset = {}) => {
    setPreset(p);
    setView(v);
    window.scrollTo({ top: 0 });
  };
  const respond = (id: string) => {
    setDisputes((d) =>
      d.map((x) =>
        x.id === id ? { ...x, status: "In review", daysLeft: 0 } : x,
      ),
    );
    toast("Response submitted", `${id} is now with the bank for review.`);
  };
  const open = disputes.filter((d) => d.status === "Action required");
  const card3 = open.map((d) => ({
    id: d.id,
    title: d.title,
    amount: money(d.amount, 0),
    daysLeft: d.daysLeft,
  }));
  const activeId = view === "transactions" ? "pg" : view;
  const item = NAV.find((n) => n.id === view);

  const page =
    view === "transactions" ? (
      <TransactionsPage
        key={`${preset.q}-${preset.status}`}
        q0={preset.q}
        status0={preset.status}
        toast={toast}
      />
    ) : view === "refunds" ? (
      <RefundsPage toast={toast} />
    ) : view === "disputes" ? (
      <DisputesPage disputes={disputes} onRespond={respond} />
    ) : view === "reports" ? (
      <ReportsPage toast={toast} />
    ) : null;

  return (
    <NavContext.Provider value={{ go, toast }}>
      <div className="relative isolate min-h-screen overflow-hidden bg-surface-bg">
        <div
          className="pointer-events-none absolute -top-56 -left-44 -z-10 size-[620px] rounded-full opacity-60 blur-3xl"
          style={{ background: "var(--brand-primary-container)" }}
        />
        <div
          className="pointer-events-none absolute right-[-120px] bottom-0 -z-10 size-[560px] rounded-full opacity-50 blur-3xl"
          style={{ background: "var(--brand-primary-container)" }}
        />
        <div className="flex gap-5 p-3 md:pl-[96px]">
          <Sidebar view={activeId as View} onView={(v) => go(v)} />
          {view === "settlements" || view === "collections" ? (
            <main className="mx-auto flex min-w-0 max-w-[1182px] flex-1 flex-col pt-1 pb-3">
              <ModuleFrame
                key={view}
                module={view}
                title={view === "settlements" ? "Settlements" : "Collections"}
              />
            </main>
          ) : page ? (
            <main className="mx-auto flex min-w-0 max-w-[1182px] flex-1 flex-col gap-6 pt-1 pb-24">
              <TopBar />
              {page}
            </main>
          ) : view !== "pg" ? (
            <main className="mx-auto flex min-w-0 max-w-[1182px] flex-1 flex-col pt-1 pb-24">
              <ComingSoon item={item ?? NAV[0]} onOpenPg={() => go("pg")} />
            </main>
          ) : (
            <main className="mx-auto flex min-w-0 max-w-[1182px] flex-1 flex-col gap-6 pt-1 pb-24">
              <Header period={period} setPeriod={setPeriod} />
              <section
                className="grid gap-4 lg:grid-cols-[1fr_436px]"
                aria-label="Today"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Kpi
                    icon={<Receipt size={18} className="text-brand" />}
                    tone="bg-brand-container"
                    label="Todays collection"
                    foot={
                      <>
                        <Delta>12.4%</Delta>
                        <span className="t-12r text-ink-2">vs yesterday</span>
                      </>
                    }
                  >
                    <Big
                      value={927700.48}
                      decimals={2}
                      prefix="₹"
                      note="19,785"
                    />
                  </Kpi>
                  <Kpi
                    icon={<Check size={18} className="text-success" />}
                    tone="bg-success-container"
                    label="Success rate"
                    foot={
                      <>
                        <Delta>1.8 pts</Delta>
                        <span className="t-12r text-ink-2">vs yesterday</span>
                      </>
                    }
                  >
                    <Big value={93.1} decimals={1} suffix="%" />
                  </Kpi>
                  <Kpi
                    icon={<Zap size={18} className="text-info" />}
                    tone="bg-info-container"
                    label="Disputes"
                    foot={
                      <>
                        <Neutral>8 disputes</Neutral>
                        <span className="t-12r text-ink-2">today</span>
                      </>
                    }
                  >
                    <p className="t-28b text-ink">
                      <CountUp value={12} />
                    </p>
                  </Kpi>
                  <Kpi
                    icon={<Undo size={18} className="text-warning" />}
                    tone="bg-warning-container"
                    label="Refunds"
                    foot={
                      <>
                        <Neutral>8 refunds</Neutral>
                        <span className="t-12r text-ink-2">today</span>
                      </>
                    }
                  >
                    <Big value={4968} decimals={2} prefix="₹" note="19,785" />
                  </Kpi>
                </div>
                <QuickLinks />
              </section>
              <Attention />
              <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
                <div className="flex min-w-0 flex-col gap-4">
                  <Snapshot key={period} period={period} />
                  <Settlements />
                  <PaymentMix />
                </div>
                <div className="flex flex-col gap-4">
                  <SmartRecovery />
                  <Disputes
                    items={card3}
                    actionRequired={open.length}
                    inReview={
                      disputes.filter((d) => d.status === "In review").length
                    }
                    resolved={
                      disputes.filter((d) => d.status === "Resolved").length
                    }
                  />
                  <AskPaywize />
                </div>
              </div>
              <Transactions />
            </main>
          )}
        </div>
        {view === "pg" && (
          <button
            type="button"
            className="t-14s fixed right-6 bottom-16 z-20 flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-on-brand shadow-lg"
          >
            <Sparkles size={20} /> Ask Paywize
          </button>
        )}
      </div>
    </NavContext.Provider>
  );
}
