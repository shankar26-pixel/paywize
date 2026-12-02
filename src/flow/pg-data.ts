/* Demo data for the Payment Gateway pages. Deterministic, so the pages look the same on every load. */

export const inr = (n: number, decimals = 2) =>
  `₹${n.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;

function lcg(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
const pick = <T>(r: () => number, list: readonly T[]) =>
  list[Math.floor(r() * list.length)];

/** 29 Oct 2026 is "today". Returns dd/mm/yy for N days ago. */
function dayAgo(n: number) {
  const d = new Date(2026, 9, 29 - n);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getFullYear()).slice(2)}`;
}
const TIMES = [
  "12:41 AM",
  "03:05 AM",
  "08:22 AM",
  "10:47 AM",
  "01:15 PM",
  "02:58 PM",
  "04:36 PM",
  "06:09 PM",
  "09:30 PM",
];
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
const code = (r: () => number, n: number) =>
  Array.from({ length: n }, () => ALPHA[Math.floor(r() * ALPHA.length)]).join(
    "",
  );
const utr = (r: () => number) =>
  String(400000000000 + Math.floor(r() * 99999999999));

/* ───────── Transactions ───────── */

export type TxnStatus = "Success" | "Failed" | "Pending" | "Refunded";
export type Txn = {
  irn: string;
  date: string;
  time: string;
  method: string;
  utr: string;
  amount: number;
  status: TxnStatus;
};
export const METHODS = [
  "UPI Intent",
  "UPI QR",
  "UPI Collect",
  "Credit Card",
  "Debit Card",
  "Net Banking",
] as const;

function makeTxns(): Txn[] {
  const r = lcg(7);
  const amounts = [
    2590, 1499, 12450, 799, 5400, 3200, 899, 15000, 640, 2250, 7800, 1250,
  ];
  return Array.from({ length: 48 }, (_, i) => {
    const roll = r();
    const status: TxnStatus =
      roll < 0.68
        ? "Success"
        : roll < 0.8
          ? "Failed"
          : roll < 0.9
            ? "Pending"
            : "Refunded";
    const method = pick(r, METHODS);
    return {
      irn: code(r, 12),
      date: dayAgo(Math.floor(i / 6)),
      time: TIMES[(i * 5) % TIMES.length],
      method,
      utr: status === "Success" || status === "Refunded" ? utr(r) : "-",
      amount: pick(r, amounts),
      status,
    };
  });
}
export const TRANSACTIONS = makeTxns();

/* ───────── Settlements ───────── */

export type SettlementStatus = "Settled" | "Processing" | "On hold";
export type Settlement = {
  id: string;
  date: string;
  utr: string;
  payments: number;
  amount: number;
  bank: string;
  status: SettlementStatus;
};

function makeSettlements(): Settlement[] {
  const r = lcg(21);
  return Array.from({ length: 14 }, (_, i) => ({
    id: `STL-${30940 - i}`,
    date: dayAgo(i),
    utr: i === 0 ? "-" : utr(r),
    payments: 14000 + Math.floor(r() * 18000),
    amount: Math.round((600000 + r() * 400000) * 100) / 100,
    bank: "HDFC ••9489",
    status: (i === 0
      ? "Processing"
      : i === 6
        ? "On hold"
        : "Settled") as SettlementStatus,
  }));
}
export const SETTLEMENTS = makeSettlements();

/* ───────── Refunds ───────── */

export type RefundStatus = "Processed" | "Pending" | "Failed";
export type Refund = {
  id: string;
  date: string;
  irn: string;
  method: string;
  amount: number;
  reason: string;
  status: RefundStatus;
};
export const REFUND_REASONS = [
  "Customer request",
  "Duplicate payment",
  "Item not available",
  "Service cancelled",
  "Wrong amount charged",
] as const;

function makeRefunds(): Refund[] {
  const r = lcg(33);
  return Array.from({ length: 16 }, (_, i) => ({
    id: `RFD-${5120 - i}`,
    date: dayAgo(Math.floor(i / 2)),
    irn: code(r, 12),
    method: pick(r, METHODS),
    amount: pick(r, [499, 1250, 2590, 799, 3200, 1499, 640]),
    reason: pick(r, REFUND_REASONS),
    status: (i < 3
      ? "Pending"
      : i === 9
        ? "Failed"
        : "Processed") as RefundStatus,
  }));
}
export const REFUNDS = makeRefunds();

/* ───────── Disputes ───────── */

export type DisputeStatus = "Action required" | "In review" | "Resolved";
export type Dispute = {
  id: string;
  title: string;
  irn: string;
  amount: number;
  daysLeft: number;
  status: DisputeStatus;
  raised: string;
};
const DISPUTE_REASONS = [
  "Item not received",
  "Unauthorized transaction",
  "Duplicate charge",
  "Product not as described",
  "Subscription cancelled",
  "Amount mismatch",
] as const;

/** 12 need action, 3 are in review and 41 are resolved, matching the counts on the Payment Gateway page. */
function makeDisputes(): Dispute[] {
  const r = lcg(45);
  const out: Dispute[] = [];
  const add = (n: number, status: DisputeStatus) => {
    for (let i = 0; i < n; i++) {
      const idx = out.length;
      out.push({
        id: `DSP-${20481 - idx}`,
        title: pick(r, DISPUTE_REASONS),
        irn: code(r, 12),
        amount: pick(r, [3200, 12450, 48900, 1499, 7800, 2590, 18600]),
        daysLeft: status === "Action required" ? 1 + Math.floor(r() * 13) : 0,
        status,
        raised: dayAgo(
          status === "Resolved"
            ? 8 + Math.floor(r() * 40)
            : 1 + Math.floor(r() * 7),
        ),
      });
    }
  };
  add(12, "Action required");
  add(3, "In review");
  add(41, "Resolved");
  return out;
}
export const DISPUTES = makeDisputes();

/* ───────── CSV ───────── */

export function toCsv(rows: (string | number)[][]) {
  return rows
    .map((row) =>
      row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","),
    )
    .join("\n");
}
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
