"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
  type SpringOptions,
} from "framer-motion";
import {
  Children,
  cloneElement,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { cx } from "@/components/ui/ds";

/**
 * Vertical dock (adapted from the shared dock component): the item under the pointer grows
 * on a spring and its neighbours follow, with a label beside it. Styled with the project's tokens.
 */

const BASE = 40;
const GAP = 12;
const DEFAULT_MAGNIFICATION = 58;
const DEFAULT_DISTANCE = 110;

type DockCtx = {
  mouseY: MotionValue<number>;
  spring: SpringOptions;
  magnification: number;
  distance: number;
};
const DockContext = createContext<DockCtx | undefined>(undefined);

function useDock() {
  const c = useContext(DockContext);
  if (!c) throw new Error("DockItem must be used inside Dock");
  return c;
}

export function Dock({
  children,
  className,
  spring = { mass: 0.1, stiffness: 170, damping: 14 },
  magnification = DEFAULT_MAGNIFICATION,
  distance = DEFAULT_DISTANCE,
  label = "Main navigation",
}: {
  children: ReactNode;
  className?: string;
  spring?: SpringOptions;
  magnification?: number;
  distance?: number;
  label?: string;
}) {
  const mouseY = useMotionValue(Infinity);
  const count = Children.count(children);
  return (
    <motion.nav
      aria-label={label}
      // The nav keeps its resting height, so growing icons never push anything around it (the logo, the footer). The width is fixed too, so wider icons never re-centre the column.
      style={{
        width: BASE,
        height: count * BASE + (count - 1) * GAP,
        gap: GAP,
      }}
      className={cx("flex flex-col items-center", className)}
      onMouseMove={({ clientY }) => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
          return;
        mouseY.set(clientY);
      }}
      onMouseLeave={() => mouseY.set(Infinity)}
    >
      <DockContext.Provider value={{ mouseY, spring, magnification, distance }}>
        {children}
      </DockContext.Provider>
    </motion.nav>
  );
}

export function DockItem({
  children,
  label,
  active,
  onClick,
}: {
  children: ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const { distance, magnification, mouseY, spring } = useDock();
  const isHovered = useMotionValue(0);

  const offset = useTransform(mouseY, (v) => {
    const r = ref.current?.getBoundingClientRect();
    return r ? v - r.y - r.height / 2 : Infinity;
  });
  const target = useTransform(
    offset,
    [-distance, 0, distance],
    [BASE, magnification, BASE],
  );
  const size = useSpring(target, spring);

  return (
    <motion.button
      ref={ref}
      type="button"
      aria-label={label}
      aria-current={active || undefined}
      onClick={onClick}
      style={{ width: size, height: size }}
      onHoverStart={() => isHovered.set(1)}
      onHoverEnd={() => isHovered.set(0)}
      onFocus={() => isHovered.set(1)}
      onBlur={() => isHovered.set(0)}
      className={cx(
        "relative flex shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand",
        active
          ? "bg-btn text-btn-text"
          : "text-ink-2 transition-colors hover:bg-container",
      )}
    >
      {Children.map(children, (child) =>
        cloneElement(
          child as ReactElement<{
            size?: MotionValue<number>;
            isHovered?: MotionValue<number>;
          }>,
          { size, isHovered },
        ),
      )}
    </motion.button>
  );
}

export function DockLabel({
  children,
  isHovered,
}: {
  children: ReactNode;
  isHovered?: MotionValue<number>;
}) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!isHovered) return;
    return isHovered.on("change", (v) => setVisible(v === 1));
  }, [isHovered]);
  return (
    <AnimatePresence>
      {visible && (
        <motion.span
          role="tooltip"
          initial={{ opacity: 0, x: -4 }}
          animate={{ opacity: 1, x: 10 }}
          exit={{ opacity: 0, x: -4 }}
          transition={{ duration: 0.18 }}
          className="t-12r pointer-events-none absolute top-1/2 left-full z-10 ml-3 -translate-y-1/2 rounded-lg border border-line-2 bg-surface-variant px-2.5 py-1 whitespace-nowrap text-ink shadow-sm"
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/** The icon box is half the item, so it grows with it. Text inside scales with the same size. */
export function DockIcon({
  children,
  size,
}: {
  children: ReactNode;
  size?: MotionValue<number>;
}) {
  const fallback = useMotionValue(BASE);
  const s = size ?? fallback;
  const box = useTransform(s, (v) => v / 2);
  const font = useTransform(s, (v) => v * 0.325);
  return (
    <motion.span
      style={{ width: box, height: box, fontSize: font }}
      className="flex items-center justify-center"
    >
      {children}
    </motion.span>
  );
}
