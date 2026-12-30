"use client";

import { animate, AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import {
  useMotionUITheme,
  useMotionUITransition,
} from "@/components/motion-ui/ui-theme";
import { cn } from "@/lib/utils";

const FOCUS_RING =
  "outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

const SHAKE_TRAVEL_FACTOR = 1.5;
const CROSSFADE_BLUR = 6;

/** Settle feedback when state changes. */
export type MultiStateFeedback = "none" | "shake" | "pop";

export interface MultiStateButtonProps {
  /** Current state key owned by the consumer. */
  state: string;
  /** Visible label for the current state. */
  children: ReactNode;
  /** Optional leading glyph for the current state. */
  icon?: ReactNode;
  /** Surface classes for the current state. */
  surfaceClassName?: string;
  /** Constant button/pill styling in every state. */
  pillClassName?: string;
  /** Feedback fired when `state` settles. */
  feedback?: MultiStateFeedback;
  /** Whether the button animates width via layout projection. */
  widthMorph?: boolean;
  /** Stretches button to full container width (disables width projection). */
  fullWidth?: boolean;
  /** Accessible status text via internal `aria-live`. */
  announce?: string;
  /** Accessible button name. */
  "aria-label"?: string;
  /** Button type. Default `"button"`. */
  type?: "button" | "submit";
  /** Disables the button. */
  disabled?: boolean;
  /** Click handler. */
  onClick?: () => void;
  /** Merged onto the button root. */
  className?: string;
}

/** Button with content crossfade, spring width morph, and optional settle feedback. */
export function MultiStateButton({
  state,
  children,
  icon,
  surfaceClassName = "bg-primary text-primary-foreground hover:bg-primary-hover",
  pillClassName = "h-10 rounded-md px-4 text-sm font-semibold",
  feedback = "none",
  widthMorph = true,
  fullWidth = false,
  announce,
  "aria-label": ariaLabel,
  type = "button",
  disabled,
  onClick,
  className,
}: MultiStateButtonProps) {
  const uiTheme = useMotionUITheme();
  const still = uiTheme.motionMode === "off";
  const motionAllowed = uiTheme.motionMode === "full";

  const snap = useMotionUITransition("snap");
  const ui = useMotionUITransition("ui");
  const lively = useMotionUITransition("lively");

  // Shake/pop on a wrapper, never the layout element.
  const feedbackRef = useRef<HTMLDivElement>(null);
  const shakeX = uiTheme.travel.hover * SHAKE_TRAVEL_FACTOR;

  useEffect(() => {
    const node = feedbackRef.current;
    if (!node || !motionAllowed || feedback === "none") return;
    if (feedback === "shake") {
      animate(
        node,
        { x: [0, -shakeX, shakeX, -shakeX, 0] },
        {
          duration: ui.duration,
          ease: "easeInOut",
          times: [0, 0.25, 0.5, 0.75, 1],
        }
      );
    } else if (feedback === "pop") {
      animate(
        node,
        { scale: [1, 1.04, 1] },
        { duration: lively.duration, ease: "easeInOut", times: [0, 0.5, 1] }
      );
    }
  }, [state, feedback, motionAllowed, shakeX, ui.duration, lively.duration]);

  const layoutOn = widthMorph && !fullWidth && !still;

  const contentInitial = still
    ? false
    : motionAllowed
      ? { opacity: 0, filter: `blur(${CROSSFADE_BLUR}px)` }
      : { opacity: 0 };
  const contentAnimate = motionAllowed
    ? { opacity: 1, filter: "blur(0px)" }
    : { opacity: 1 };
  const contentExit = motionAllowed
    ? { opacity: 0, filter: `blur(${CROSSFADE_BLUR}px)` }
    : { opacity: 0 };
  const contentTransition = still
    ? { duration: 0 }
    : motionAllowed
      ? { ...ui }
      : {
          type: "tween" as const,
          duration: ui.opacity.duration,
          ease: ui.opacity.ease,
        };

  return (
    <>
      <motion.button
        type={type}
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel}
        className={cn(
          "inline-flex cursor-pointer rounded-md select-none disabled:pointer-events-none disabled:opacity-50",
          fullWidth && "w-full",
          FOCUS_RING,
          className
        )}
        whileTap={motionAllowed && !disabled ? { scale: 0.98 } : undefined}
        transition={{ ...snap }}
      >
        <motion.div
          ref={feedbackRef}
          className={cn("inline-flex", fullWidth && "w-full")}
        >
          <motion.div
            layout={layoutOn}
            transition={{ ...snap }}
            className={cn(
              "relative flex items-center justify-center overflow-hidden transition-colors duration-[var(--motion-ui-transition-snap-duration)] ease-[var(--motion-ui-transition-snap)] [&_svg]:pointer-events-none [&_svg]:shrink-0",
              fullWidth && "w-full",
              pillClassName,
              surfaceClassName
            )}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={state}
                className="flex items-center justify-center gap-1.5 whitespace-nowrap"
                initial={contentInitial}
                animate={contentAnimate}
                exit={contentExit}
                transition={contentTransition}
              >
                {icon != null && (
                  <span
                    aria-hidden="true"
                    className="flex shrink-0 items-center justify-center"
                  >
                    {icon}
                  </span>
                )}
                <span className="block">{children}</span>
              </motion.span>
            </AnimatePresence>
          </motion.div>
        </motion.div>
      </motion.button>

      {announce !== undefined && (
        <span aria-live="polite" className="sr-only">
          {announce}
        </span>
      )}
    </>
  );
}
