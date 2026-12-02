"use client";

import * as React from "react";
import { animate, motion, useSpring, useTransform } from "framer-motion";
import { cx } from "@/components/ui/ds";

/**
 * Animated stat card (from the shared card-10 component), restyled with the project's tokens.
 * The big number counts up on mount and whenever `value` changes.
 */
interface StatCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  value: number;
  /** Shown after the number. Defaults to "%". */
  unit?: string;
  change: number;
  changeDescription: string;
  icon: React.ReactNode;
}

const StatCard = React.forwardRef<HTMLDivElement, StatCardProps>(
  ({ title, value, unit = "%", change, changeDescription, icon, className, ...props }, ref) => {
    const isPositive = change >= 0;
    const motionValue = useSpring(0, { damping: 100, stiffness: 100 });
    const displayValue = useTransform(motionValue, (latest) => Math.round(latest).toLocaleString("en-IN"));

    React.useEffect(() => {
      const controls = animate(motionValue, value, { duration: 2, ease: "easeOut" });
      return controls.stop;
    }, [value, motionValue]);

    const ariaLabel = `${title}: ${value}${unit}. Change is ${change > 0 ? "+" : ""}${change}% from ${changeDescription}.`;

    return (
      <div
        ref={ref}
        className={cx("flex flex-col gap-2 rounded-3xl border border-line-2 bg-surface p-6 text-ink", className)}
        aria-label={ariaLabel}
        role="region"
        {...props}
      >
        <div className="flex items-baseline gap-1">
          <motion.h3 className="t-28b tabular-nums">{displayValue}</motion.h3>
          <span className="t-16s text-ink-3">{unit}</span>
        </div>
        <p className="t-14r text-ink-2">{title}</p>
        <div className="mt-4 flex items-center gap-2">
          <span className={cx("flex items-center justify-center rounded-full p-1.5", isPositive ? "bg-success-container text-success" : "bg-error-container text-error")}>
            {icon}
          </span>
          <p className="t-12r text-ink-2">
            <span className={cx("t-12s", isPositive ? "text-on-success" : "text-on-error")}>
              {isPositive ? "+" : ""}
              {change}%
            </span>{" "}
            from {changeDescription}
          </p>
        </div>
      </div>
    );
  },
);
StatCard.displayName = "StatCard";

export { StatCard };
