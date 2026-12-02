"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cx } from "@/components/ui/ds";
import { ChevronRight, MoreVertical, Search } from "@/components/ui/icons";

/**
 * Table from the design system (Figma "Table", node 2267:1044), in this app's text scale (design 12px is 14px here).
 * Card with a controls row, a 30px grey header with rounded ends, 44px rows with a hairline between them,
 * dot-and-text statuses, and round pagination at the bottom right.
 */

export type Col<T> = {
  head: string;
  cell: (row: T) => ReactNode;
  className?: string;
};

/** Cells used across tables. */
export const Dash = () => <span className="text-ink-2">–</span>;
export const Mono = ({ children }: { children: ReactNode }) => (
  <span className="font-bold text-brand">{children}</span>
);
export const DateTime = ({ date, time }: { date: string; time?: string }) => (
  <span className="flex items-center gap-1">
    {date}
    {time && (
      <span className="text-[12px] font-semibold text-ink-3">{time}</span>
    )}
  </span>
);

const DOT: Record<string, string> = {
  success: "bg-success",
  warning: "bg-warning",
  error: "bg-error",
  info: "bg-info",
  brand: "bg-brand",
  plain: "bg-ink-3",
};
export function StatusDot({
  tone,
  children,
}: {
  tone: keyof typeof DOT;
  children: ReactNode;
}) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cx("size-2 shrink-0 rounded-full", DOT[tone])} />
      {children}
    </span>
  );
}

export function RowMenu({
  label = "Row actions",
  onClick,
}: {
  label?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex h-[18px] items-center text-ink-2 hover:text-ink"
    >
      <MoreVertical size={16} />
    </button>
  );
}

/* ───────── Pagination ───────── */

const ctl =
  "flex h-[30px] items-center justify-center rounded-full border border-line-2 bg-container px-3.5 text-ink transition-colors hover:border-ink-3 disabled:pointer-events-none disabled:opacity-40";

function Pagination({
  page,
  pages,
  onPage,
}: {
  page: number;
  pages: number;
  onPage: (p: number) => void;
}) {
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const nums = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);
  return (
    <nav aria-label="Pagination" className="flex items-start gap-3">
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="First page"
          disabled={page === 1}
          onClick={() => onPage(1)}
          className={ctl}
        >
          <ChevronRight size={12} className="rotate-180" />
          <ChevronRight size={12} className="-ml-2.5 rotate-180" />
        </button>
        <button
          type="button"
          aria-label="Previous page"
          disabled={page === 1}
          onClick={() => onPage(page - 1)}
          className={ctl}
        >
          <ChevronRight size={16} className="rotate-180" />
        </button>
      </div>
      <div className="flex items-center gap-1">
        {nums.map((n) => (
          <button
            key={n}
            type="button"
            aria-current={n === page ? "page" : undefined}
            onClick={() => onPage(n)}
            className={cx(
              "flex h-[30px] w-[30px] items-center justify-center rounded-full text-[12px] font-semibold",
              n === page
                ? "bg-btn text-btn-text"
                : "border border-line-2 bg-surface text-ink hover:border-ink-3",
            )}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Next page"
          disabled={page === pages}
          onClick={() => onPage(page + 1)}
          className={ctl}
        >
          <ChevronRight size={16} />
        </button>
        <button
          type="button"
          aria-label="Last page"
          disabled={page === pages}
          onClick={() => onPage(pages)}
          className={ctl}
        >
          <ChevronRight size={12} />
          <ChevronRight size={12} className="-ml-2.5" />
        </button>
      </div>
    </nav>
  );
}

/* ───────── Controls ───────── */

export function TableSearch({
  value,
  onChange,
  placeholder = "Search",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="flex h-9 w-[213px] items-center gap-1.5 rounded-3xl border border-line bg-surface pr-3 pl-3 text-ink-3 focus-within:border-brand">
      <Search size={16} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="t-12r min-w-0 flex-1 bg-transparent font-medium text-ink outline-none placeholder:text-ink-3"
      />
    </label>
  );
}

/* ───────── Table ───────── */

export function DataTable<T>({
  title,
  controls,
  below,
  cols,
  rows,
  empty = "Nothing here yet",
  pageSize = 10,
  paginate = true,
}: {
  title: string;
  /** Right side of the controls row: usually TableSearch and a filter. */
  controls?: ReactNode;
  /** Optional strip under the controls, such as status tabs. */
  below?: ReactNode;
  cols: Col<T>[];
  rows: T[];
  empty?: string;
  pageSize?: number;
  paginate?: boolean;
}) {
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  useEffect(() => {
    // Filters shrink the list: keep the page in range.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage((p) => Math.min(p, pages));
  }, [pages]);
  const shown = paginate
    ? rows.slice((page - 1) * pageSize, page * pageSize)
    : rows;

  return (
    <div className="flex flex-col overflow-hidden rounded-3xl border border-line-2 bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        <p className="text-[18px] leading-[22px] font-bold text-ink">{title}</p>
        {controls && (
          <div className="flex flex-wrap items-center gap-1.5">{controls}</div>
        )}
      </div>
      {below && <div className="px-4 pb-2.5">{below}</div>}
      <div className="overflow-x-auto px-3">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="h-[30px] bg-container">
              {cols.map((c, i) => (
                <th
                  key={c.head}
                  className={cx(
                    "px-4 text-[12px] leading-[14px] font-semibold tracking-normal whitespace-nowrap text-ink uppercase",
                    i === 0 && "rounded-l-2xl",
                    i === cols.length - 1 && "rounded-r-2xl",
                    c.className,
                  )}
                >
                  {c.head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr
                key={i}
                className="h-11 border-b-[0.5px] border-line last:border-0"
              >
                {cols.map((c) => (
                  <td
                    key={c.head}
                    className={cx(
                      "px-4 py-1.5 text-[14px] leading-[18px] font-medium whitespace-nowrap text-ink",
                      c.className,
                    )}
                  >
                    {c.cell(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && (
        <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-container text-ink-3">
            <Search size={20} />
          </span>
          <p className="t-14s text-ink">{empty}</p>
          <p className="t-12r text-ink-2">Try a different search or filter.</p>
        </div>
      )}
      {paginate && pages > 1 ? (
        <div className="flex justify-end px-3 pt-3 pb-1.5">
          <Pagination page={page} pages={pages} onPage={setPage} />
        </div>
      ) : (
        <div className="h-2.5" />
      )}
    </div>
  );
}
