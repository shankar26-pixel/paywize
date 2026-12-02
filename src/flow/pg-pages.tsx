"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { cx } from "@/components/ui/ds";
import {
  DataTable,
  DateTime,
  Dash,
  Mono,
  StatusDot,
  TableSearch,
} from "@/components/ui/data-table";
import {
  CircleCheck,
  CirclePlus,
  Download,
  FileChart,
  Landmark,
  Search,
  Undo,
  TriangleAlert,
} from "@/components/ui/icons";
import {
  DISPUTES,
  METHODS,
  REFUNDS,
  REFUND_REASONS,
  SETTLEMENTS,
  TRANSACTIONS,
  downloadCsv,
  inr,
  type Dispute,
  type DisputeStatus,
  type Refund,
  type RefundStatus,
  type TxnStatus,
} from "./pg-data";

/* The inner pages of Payment Gateway: Transactions, Settlements, Refunds, Disputes and Reports. Demo data. */

type Toast = (title: string, text?: string) => void;

const card = "rounded-3xl border border-line-2 bg-surface";

/* ───────────── Shared pieces ───────────── */

type Tone = "success" | "warning" | "error" | "brand" | "plain";

function PageHead({
  title,
  sub,
  action,
}: {
  title: string;
  sub: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 px-4 pt-4">
      <div className="flex flex-col gap-2">
        <h1 className="t-28b text-ink">{title}</h1>
        <p className="t-14r text-ink-2">{sub}</p>
      </div>
      {action}
    </div>
  );
}

function PrimaryBtn({
  onClick,
  children,
  icon,
}: {
  onClick: () => void;
  children: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="t-14s flex h-10 items-center gap-2 rounded-full bg-brand px-5 text-on-brand"
    >
      {icon}
      {children}
    </button>
  );
}
function GhostBtn({
  onClick,
  children,
  icon,
}: {
  onClick: () => void;
  children: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="t-12s flex h-10 items-center gap-2 rounded-full border border-line px-4 text-ink hover:border-ink-3"
    >
      {icon}
      {children}
    </button>
  );
}

function Stat({
  icon,
  tone,
  label,
  value,
  note,
}: {
  icon: ReactNode;
  tone: string;
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div className={cx(card, "flex flex-1 flex-col gap-3 p-5")}>
      <div className="flex items-center gap-3">
        <span
          className={cx(
            "flex size-9 shrink-0 items-center justify-center rounded-full",
            tone,
          )}
        >
          {icon}
        </span>
        <p className="t-12s tracking-[0.06em] text-ink-2 uppercase">{label}</p>
      </div>
      <p className="t-22b text-ink">{value}</p>
      {note && <p className="t-12r text-ink-2">{note}</p>}
    </div>
  );
}

function Tabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string; count?: number }[];
}) {
  return (
    <div
      className="flex flex-wrap gap-1 rounded-[20px] bg-container p-1"
      role="tablist"
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={o.id === value}
          onClick={() => onChange(o.id)}
          className={cx(
            "t-12s flex h-8 items-center gap-1.5 rounded-2xl px-3.5",
            o.id === value ? "bg-surface text-ink shadow-sm" : "text-ink-2",
          )}
        >
          {o.label}
          {o.count !== undefined && (
            <span
              className={cx(
                "text-[12px]",
                o.id === value ? "text-brand" : "text-ink-3",
              )}
            >
              {o.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ───────────── Transactions ───────────── */

const TXN_TONE: Record<TxnStatus, Tone> = {
  Success: "success",
  Failed: "error",
  Pending: "warning",
  Refunded: "brand",
};

export function TransactionsPage({
  q0 = "",
  status0 = "All",
  toast,
}: {
  q0?: string;
  status0?: TxnStatus | "All";
  toast: Toast;
}) {
  const [q, setQ] = useState(q0);
  const [status, setStatus] = useState<TxnStatus | "All">(status0);
  const [method, setMethod] = useState<string>("All");
  const counts = useMemo(() => {
    const c: Record<string, number> = { All: TRANSACTIONS.length };
    TRANSACTIONS.forEach((t) => (c[t.status] = (c[t.status] ?? 0) + 1));
    return c;
  }, []);
  const rows = TRANSACTIONS.filter(
    (t) =>
      (status === "All" || t.status === status) &&
      (method === "All" || t.method === method) &&
      (!q.trim() ||
        t.irn.toLowerCase().includes(q.trim().toLowerCase()) ||
        t.utr.includes(q.trim())),
  );
  return (
    <>
      <PageHead
        title="Transactions"
        sub="Every payment you have received, with its status and UTR."
        action={
          <GhostBtn
            icon={<Download size={16} />}
            onClick={() => {
              downloadCsv("transactions.csv", [
                ["IRN", "Date", "Time", "Method", "UTR", "Amount", "Status"],
                ...rows.map((t) => [
                  t.irn,
                  t.date,
                  t.time,
                  t.method,
                  t.utr,
                  t.amount,
                  t.status,
                ]),
              ]);
              toast(
                "Transactions exported",
                `${rows.length} rows saved as CSV.`,
              );
            }}
          >
            Export CSV
          </GhostBtn>
        }
      />
      <DataTable
        title="All transactions"
        empty="No transactions found"
        controls={
          <>
            <TableSearch
              value={q}
              onChange={setQ}
              placeholder="Search IRN or UTR"
            />
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              aria-label="Payment method"
              className="t-12s h-9 rounded-[20px] border border-line bg-surface px-3 text-ink outline-none focus:border-brand"
            >
              <option value="All">All methods</option>
              {METHODS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </>
        }
        below={
          <Tabs
            value={status}
            onChange={setStatus}
            options={(
              ["All", "Success", "Pending", "Failed", "Refunded"] as const
            ).map((s) => ({ id: s, label: s, count: counts[s] ?? 0 }))}
          />
        }
        rows={rows}
        cols={[
          {
            head: "Date",
            cell: (t) => <DateTime date={t.date} time={t.time} />,
          },
          { head: "IRN", cell: (t) => <Mono>{t.irn}</Mono> },
          { head: "Method", cell: (t) => t.method },
          { head: "UTR", cell: (t) => (t.utr === "-" ? <Dash /> : t.utr) },
          { head: "Amount", cell: (t) => inr(t.amount) },
          {
            head: "Status",
            cell: (t) => (
              <StatusDot tone={TXN_TONE[t.status]}>{t.status}</StatusDot>
            ),
          },
        ]}
      />
    </>
  );
}

/* ───────────── Refunds ───────────── */

const RFD_TONE: Record<RefundStatus, Tone> = {
  Processed: "success",
  Pending: "warning",
  Failed: "error",
};

export function RefundsPage({ toast }: { toast: Toast }) {
  const [list, setList] = useState<Refund[]>(REFUNDS);
  const [status, setStatus] = useState<RefundStatus | "All">("All");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [irn, setIrn] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState<string>(REFUND_REASONS[0]);
  const [error, setError] = useState("");

  const rows = list.filter(
    (r) =>
      (status === "All" || r.status === status) &&
      (!q.trim() ||
        r.irn.toLowerCase().includes(q.trim().toLowerCase()) ||
        r.id.toLowerCase().includes(q.trim().toLowerCase())),
  );
  const sum = (s: RefundStatus) =>
    list.filter((r) => r.status === s).reduce((n, r) => n + r.amount, 0);
  const count = (s: RefundStatus) => list.filter((r) => r.status === s).length;

  const submit = () => {
    const txn = TRANSACTIONS.find(
      (t) => t.irn === irn.trim().toUpperCase() && t.status === "Success",
    );
    const value = Number(amount);
    if (!txn)
      return setError(
        "Enter the IRN of a successful payment. You can copy it from Transactions.",
      );
    if (!(value > 0)) return setError("Enter an amount greater than zero.");
    if (value > txn.amount)
      return setError(
        `The refund cannot be more than the payment of ${inr(txn.amount)}.`,
      );
    const r: Refund = {
      id: `RFD-${5121 + list.length - REFUNDS.length}`,
      date: "29/10/26",
      irn: txn.irn,
      method: txn.method,
      amount: value,
      reason,
      status: "Pending",
    };
    setList((l) => [r, ...l]);
    setOpen(false);
    setIrn("");
    setAmount("");
    setError("");
    toast(
      "Refund requested",
      `${inr(value)} will go back to the customer once it is processed.`,
    );
  };

  const field =
    "t-14r h-11 w-full rounded-2xl border border-line bg-surface px-3.5 text-ink outline-none placeholder:text-ink-3 focus:border-brand";
  return (
    <>
      <PageHead
        title="Refunds"
        sub="Send money back to customers and follow each refund."
        action={
          <PrimaryBtn
            icon={<CirclePlus size={18} />}
            onClick={() => setOpen((o) => !o)}
          >
            Issue refund
          </PrimaryBtn>
        }
      />
      {open && (
        <div className={cx(card, "flex flex-col gap-4 p-5")}>
          <p className="t-16s text-ink">Issue a refund</p>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="flex flex-col gap-1.5">
              <span className="t-12s text-ink-2">Payment IRN</span>
              <input
                value={irn}
                onChange={(e) => setIrn(e.target.value)}
                placeholder="Paste the IRN"
                className={field}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="t-12s text-ink-2">Amount (₹)</span>
              <input
                value={amount}
                onChange={(e) =>
                  setAmount(e.target.value.replace(/[^\d.]/g, ""))
                }
                inputMode="decimal"
                placeholder="0.00"
                className={field}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="t-12s text-ink-2">Reason</span>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className={field}
              >
                {REFUND_REASONS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
          </div>
          {error && (
            <p role="alert" className="t-12r text-on-error">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <PrimaryBtn onClick={submit}>Request refund</PrimaryBtn>
            <GhostBtn
              onClick={() => {
                setOpen(false);
                setError("");
              }}
            >
              Cancel
            </GhostBtn>
          </div>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          icon={<Undo size={18} className="text-brand" />}
          tone="bg-brand-container"
          label="Refunded"
          value={inr(sum("Processed"))}
          note={`${count("Processed")} refunds processed`}
        />
        <Stat
          icon={<Undo size={18} className="text-warning" />}
          tone="bg-warning-container"
          label="Pending"
          value={inr(sum("Pending"))}
          note={`${count("Pending")} waiting for the bank`}
        />
        <Stat
          icon={<TriangleAlert size={18} className="text-error" />}
          tone="bg-error-container"
          label="Failed"
          value={inr(sum("Failed"))}
          note={`${count("Failed")} to retry`}
        />
      </div>
      <DataTable
        title="Refund history"
        empty="No refunds found"
        controls={
          <TableSearch
            value={q}
            onChange={setQ}
            placeholder="Search IRN or refund ID"
          />
        }
        below={
          <Tabs
            value={status}
            onChange={setStatus}
            options={(["All", "Processed", "Pending", "Failed"] as const).map(
              (s) => ({
                id: s,
                label: s,
                count: s === "All" ? list.length : count(s),
              }),
            )}
          />
        }
        rows={rows}
        cols={[
          { head: "Refund ID", cell: (r) => <Mono>{r.id}</Mono> },
          { head: "Date", cell: (r) => r.date },
          { head: "IRN", cell: (r) => r.irn },
          { head: "Method", cell: (r) => r.method },
          { head: "Reason", cell: (r) => r.reason },
          { head: "Amount", cell: (r) => inr(r.amount) },
          {
            head: "Status",
            cell: (r) => (
              <StatusDot tone={RFD_TONE[r.status]}>{r.status}</StatusDot>
            ),
          },
        ]}
      />
    </>
  );
}

/* ───────────── Disputes ───────────── */

export function dueTone(days: number): Tone {
  return days <= 2 ? "error" : days <= 7 ? "warning" : "plain";
}
const DSP_TONE: Record<DisputeStatus, Tone> = {
  "Action required": "error",
  "In review": "warning",
  Resolved: "success",
};

export function DisputesPage({
  disputes,
  onRespond,
}: {
  disputes: Dispute[];
  onRespond: (id: string) => void;
}) {
  const [status, setStatus] = useState<DisputeStatus>("Action required");
  const [q, setQ] = useState("");
  const count = (s: DisputeStatus) =>
    disputes.filter((d) => d.status === s).length;
  const rows = disputes
    .filter(
      (d) =>
        d.status === status &&
        (!q.trim() ||
          d.id.toLowerCase().includes(q.trim().toLowerCase()) ||
          d.irn.toLowerCase().includes(q.trim().toLowerCase()) ||
          d.title.toLowerCase().includes(q.trim().toLowerCase())),
    )
    .sort((a, b) => a.daysLeft - b.daysLeft);
  const atRisk = disputes
    .filter((d) => d.status === "Action required")
    .reduce((n, d) => n + d.amount, 0);
  return (
    <>
      <PageHead
        title="Disputes"
        sub="Respond before the deadline to keep the money in your account."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat
          icon={<TriangleAlert size={18} className="text-error" />}
          tone="bg-error-container"
          label="Need action"
          value={String(count("Action required"))}
          note={`${inr(atRisk, 0)} at risk`}
        />
        <Stat
          icon={<Search size={18} className="text-warning" />}
          tone="bg-warning-container"
          label="In review"
          value={String(count("In review"))}
          note="With the bank or card network"
        />
        <Stat
          icon={<CircleCheck size={18} className="text-success" />}
          tone="bg-success-container"
          label="Resolved"
          value={String(count("Resolved"))}
          note="Closed in the last 60 days"
        />
      </div>
      <DataTable
        key={status}
        title="All disputes"
        empty="No disputes here"
        controls={
          <TableSearch
            value={q}
            onChange={setQ}
            placeholder="Search ID, IRN or reason"
          />
        }
        below={
          <Tabs
            value={status}
            onChange={setStatus}
            options={(
              ["Action required", "In review", "Resolved"] as const
            ).map((s) => ({ id: s, label: s, count: count(s) }))}
          />
        }
        rows={rows}
        cols={[
          { head: "Dispute", cell: (d) => <Mono>{d.id}</Mono> },
          { head: "Reason", cell: (d) => d.title },
          { head: "IRN", cell: (d) => d.irn },
          { head: "Raised", cell: (d) => d.raised },
          { head: "Amount", cell: (d) => inr(d.amount) },
          {
            head: status === "Action required" ? "Respond within" : "Status",
            cell: (d) =>
              d.status === "Action required" ? (
                <StatusDot tone={dueTone(d.daysLeft)}>
                  {d.daysLeft} {d.daysLeft === 1 ? "day" : "days"} left
                </StatusDot>
              ) : (
                <StatusDot tone={DSP_TONE[d.status]}>{d.status}</StatusDot>
              ),
          },
          {
            head: "Action",
            cell: (d) =>
              d.status === "Action required" ? (
                <button
                  type="button"
                  onClick={() => onRespond(d.id)}
                  className="t-12s h-8 rounded-full bg-btn px-4 text-btn-text"
                >
                  Respond
                </button>
              ) : (
                <Dash />
              ),
          },
        ]}
      />
    </>
  );
}

/* ───────────── Reports ───────────── */

const PERIODS = [
  { id: "today", label: "Today", days: 1 },
  { id: "7", label: "Last 7 days", days: 7 },
  { id: "30", label: "Last 30 days", days: 30 },
] as const;

/** dd/mm/yy to days before 29 Oct 2026. */
function ago(date: string) {
  const [d, m, y] = date.split("/").map(Number);
  return Math.round(
    (new Date(2026, 9, 29).getTime() - new Date(2000 + y, m - 1, d).getTime()) /
      86400000,
  );
}

export function ReportsPage({ toast }: { toast: Toast }) {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]["id"]>("7");
  const days = PERIODS.find((p) => p.id === period)!.days;
  const inRange = (date: string) => ago(date) < days;

  const reports = [
    {
      id: "collections",
      title: "Collections",
      text: "Every payment received, with method, UTR and status.",
      icon: <FileChart size={20} className="text-brand" />,
      tone: "bg-brand-container",
      build: () => {
        const rows = TRANSACTIONS.filter((t) => inRange(t.date));
        return {
          rows: [
            ["IRN", "Date", "Method", "UTR", "Amount", "Status"],
            ...rows.map((t) => [
              t.irn,
              t.date,
              t.method,
              t.utr,
              t.amount,
              t.status,
            ]),
          ],
          n: rows.length,
        };
      },
    },
    {
      id: "settlements",
      title: "Settlements",
      text: "What reached your bank and when.",
      icon: <Landmark size={20} className="text-success" />,
      tone: "bg-success-container",
      build: () => {
        const rows = SETTLEMENTS.filter((s) => inRange(s.date));
        return {
          rows: [
            ["ID", "Date", "UTR", "Payments", "Amount", "Status"],
            ...rows.map((s) => [
              s.id,
              s.date,
              s.utr,
              s.payments,
              s.amount,
              s.status,
            ]),
          ],
          n: rows.length,
        };
      },
    },
    {
      id: "refunds",
      title: "Refunds",
      text: "Refunds issued and their status.",
      icon: <Undo size={20} className="text-warning" />,
      tone: "bg-warning-container",
      build: () => {
        const rows = REFUNDS.filter((r) => inRange(r.date));
        return {
          rows: [
            ["ID", "Date", "IRN", "Reason", "Amount", "Status"],
            ...rows.map((r) => [
              r.id,
              r.date,
              r.irn,
              r.reason,
              r.amount,
              r.status,
            ]),
          ],
          n: rows.length,
        };
      },
    },
    {
      id: "disputes",
      title: "Disputes",
      text: "Disputes raised, with their deadlines.",
      icon: <TriangleAlert size={20} className="text-error" />,
      tone: "bg-error-container",
      build: () => {
        const rows = DISPUTES.filter((d) => inRange(d.raised));
        return {
          rows: [
            ["ID", "Raised", "Reason", "IRN", "Amount", "Status"],
            ...rows.map((d) => [
              d.id,
              d.raised,
              d.title,
              d.irn,
              d.amount,
              d.status,
            ]),
          ],
          n: rows.length,
        };
      },
    },
  ];

  return (
    <>
      <PageHead
        title="Reports"
        sub="Download your data as a CSV file for your accountant or your books."
        action={
          <Tabs
            value={period}
            onChange={setPeriod}
            options={PERIODS.map((p) => ({ id: p.id, label: p.label }))}
          />
        }
      />
      <div className="grid gap-4 md:grid-cols-2">
        {reports.map((r) => {
          const { n } = r.build();
          return (
            <div key={r.id} className={cx(card, "flex items-center gap-4 p-5")}>
              <span
                className={cx(
                  "flex size-12 shrink-0 items-center justify-center rounded-full",
                  r.tone,
                )}
              >
                {r.icon}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="t-14s text-ink">{r.title}</span>
                <span className="t-12r text-ink-2">{r.text}</span>
                <span className="t-12m text-ink-3">
                  {n} rows in this period
                </span>
              </span>
              <GhostBtn
                icon={<Download size={16} />}
                onClick={() => {
                  const { rows, n: total } = r.build();
                  if (total === 0)
                    return toast(
                      "Nothing to export",
                      "There is no data for this period.",
                    );
                  downloadCsv(`${r.id}-${period}.csv`, rows);
                  toast(
                    `${r.title} report downloaded`,
                    `${total} rows saved as CSV.`,
                  );
                }}
              >
                Download
              </GhostBtn>
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ───────────── Embedded modules (Collections, Settlements) ───────────── */

const TEXT12 = '[class*="text-[length:12px]"]';
const TEXT10 = '[class*="text-[length:10px]"]';
/** Tables follow the design-system Table (Figma 2267:1044) in the app's text scale: 12px headers, 14px cells, 12px times. */
const EMBED_CSS: Record<"settlements" | "collections", string> = {
  settlements: `[data-name="Sidebar"]{display:none!important}[data-name="Main"]{margin:0!important}#app{min-width:0!important}
[data-name="Table"] p${TEXT12}{font-size:14px!important;line-height:18px!important}
[data-name="Table"] p${TEXT10}{font-size:12px!important;line-height:14px!important}
[data-name="Table"] [data-name="Header cell"] p{font-size:12px!important;line-height:14px!important;font-weight:600!important;color:#25253c!important}
[data-name="Table"] [data-name="Header cell"]{background:#eee!important}
[data-name="Table"] a${TEXT12}{font-size:14px!important;font-weight:700!important;line-height:18px!important}
[data-name="Table area"]{overflow-x:auto!important}
[data-name="Table"]{overflow:visible!important;flex:1 0 auto!important}
[data-name="Table"]>div{width:auto!important;min-width:max-content!important;flex:1 0 auto!important;overflow:visible!important}
[data-name="Table"] p,[data-name="Table"] a{white-space:nowrap!important}`,
  collections: `*{font-family:'Figtree',system-ui,sans-serif!important}.side{display:none!important}.shell{padding:0!important}
thead th{background:#eee!important;font-size:12px!important;font-weight:600!important;letter-spacing:0!important;color:#25253c!important;height:30px!important;padding:0 16px!important}
thead th:first-child{border-radius:16px 0 0 16px!important}thead th:last-child{border-radius:0 16px 16px 0!important}
tbody td{font-size:14px!important;font-weight:500!important;color:#25253c!important;height:44px!important;padding:0 16px!important;border-bottom:.5px solid #d9d9e8!important}
tbody tr:last-child td{border-bottom:0!important}
td .t{font-size:12px!important;font-weight:600!important;color:#8b8ba3!important}
td a{font-weight:700!important}.rtable thead th{font-size:12px!important}.rtable td{font-size:14px!important;height:44px!important}`,
};

/**
 * Shows a standalone module (its own pages and scripts) inside the Payment Gateway shell.
 * The module's own sidebar and page background are hidden so it sits under the app's navigation.
 */
export function ModuleFrame({
  module,
  title,
}: {
  module: "settlements" | "collections";
  title: string;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const inject = () => {
    const doc = ref.current?.contentDocument;
    if (!doc?.head) return;
    const style = doc.createElement("style");
    style.textContent = `${EMBED_CSS[module]}html,body,#app,#app>div,#root,.shell{background:transparent!important}`;
    doc.head.appendChild(style);
    if (module === "collections") {
      const font = doc.createElement("link");
      font.rel = "stylesheet";
      font.href =
        "https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&display=swap";
      doc.head.appendChild(font);
    }
    setReady(true);
  };
  return (
    <div className="relative min-h-[calc(100vh-48px)]">
      {!ready && (
        <div
          className="absolute inset-0 flex items-center justify-center"
          role="status"
        >
          <span className="t-14r text-ink-2">Loading {title}…</span>
        </div>
      )}
      <iframe
        ref={ref}
        title={title}
        src={`/modules/${module}/${module === "settlements" ? "index.html" : "index.html"}`}
        onLoad={inject}
        className={cx(
          "block h-[calc(100vh-48px)] w-full rounded-3xl border-0 transition-opacity duration-200",
          ready ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );
}
