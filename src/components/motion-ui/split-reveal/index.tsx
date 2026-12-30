"use client";

import { splitText } from "motion-plus";
import { animate, stagger } from "motion/react";
import {
  useLayoutEffect,
  useRef,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";
import {
  useMotionUITheme,
  useMotionUITransition,
} from "@/components/motion-ui/ui-theme";

const LINE_CLASS = "motion-ui-split-line";
const WORD_CLASS = "motion-ui-split-word";
const CHAR_CLASS = "motion-ui-split-char";

export type Granularity = "lines" | "words" | "chars";
export type SplitRevealTag =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "p"
  | "span"
  | "div";

export interface SplitRevealProps {
  children: ReactNode;
  granularity?: Granularity;
  as?: SplitRevealTag;
  delay?: number;
  start?: boolean;
  onRevealComplete?: VoidFunction;
  id?: string;
  className?: string;
  ariaLabel?: string;
  ariaHidden?: boolean;
}

export function SplitReveal({
  children,
  granularity = "words",
  as: Tag = "p",
  delay = 0,
  start = true,
  onRevealComplete,
  id,
  className,
  ariaLabel,
  ariaHidden,
}: SplitRevealProps): ReactElement {
  const ref = useRef<HTMLElement | null>(null);
  const theme = useMotionUITheme();
  const mode =
    theme.motionMode === "off"
      ? "off"
      : theme.motionMode === "calm"
        ? "calm"
        : "run";

  const gentle = useMotionUITransition("gentle");
  const gentleRef = useRef(gentle);
  const themeRef = useRef(theme);
  const onRevealCompleteRef = useRef(onRevealComplete);

  useLayoutEffect(() => {
    gentleRef.current = gentle;
    themeRef.current = theme;
    onRevealCompleteRef.current = onRevealComplete;
  });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (!start) {
      el.style.visibility = "hidden";
      return () => {
        el.style.visibility = "";
      };
    }

    let cancelled = false;
    let completed = false;
    const notifyComplete = () => {
      if (cancelled || completed) return;
      completed = true;
      onRevealCompleteRef.current?.();
    };

    if (mode === "off") {
      notifyComplete();
      return;
    }

    const gentleTransition = gentleRef.current;

    if (mode === "calm") {
      const fade = animate(
        el,
        { opacity: [0, 1] },
        {
          type: "tween",
          duration: gentleTransition.opacity.duration,
          ease: gentleTransition.ease,
          delay,
        }
      );
      void Promise.resolve(fade).then(notifyComplete, () => {});
      return () => {
        cancelled = true;
        fade.stop();
        el.style.opacity = "";
      };
    }

    el.style.visibility = "hidden";
    let splitResult: ReturnType<typeof splitText> | undefined;

    void Promise.resolve(document.fonts?.ready).then(() => {
      const node = ref.current;
      if (cancelled || !node) return;

      splitResult = splitText(
        node,
        ({ lines, words, chars }) => {
          for (let i = 0; i < lines.length; i++) {
            lines[i].style.clipPath = "inset(-0.14em -0.1em -0.18em)";
          }

          const units: HTMLElement[] = [];
          const unitLineIndex: number[] = [];
          const seen = new Set<HTMLElement>();

          if (granularity === "chars") {
            for (let i = 0; i < chars.length; i++) {
              const c = chars[i];
              c.style.willChange = completed ? "" : "transform, opacity";
              units.push(c);
            }
          } else {
            for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
              const line = lines[lineIdx];
              for (let wIdx = 0; wIdx < words.length; wIdx++) {
                const word = words[wIdx];
                if (!line.contains(word)) continue;
                const target =
                  word.parentElement && word.parentElement !== line
                    ? (word.parentElement as HTMLElement)
                    : word;
                target.style.display = "inline-block";
                if (!seen.has(target)) {
                  seen.add(target);
                  target.style.willChange = completed
                    ? ""
                    : "transform, opacity";
                  units.push(target);
                  unitLineIndex.push(lineIdx);
                }
              }
            }
          }

          node.style.visibility = "visible";

          if (completed || units.length === 0) return;

          const tokens = themeRef.current;
          const anim =
            granularity === "lines"
              ? animate(
                  units,
                  { y: ["125%", "0%"], opacity: [0, 1] },
                  {
                    ...gentleRef.current,
                    delay: (index: number) =>
                      delay +
                      (unitLineIndex[index] ?? 0) * tokens.stagger.base,
                  }
                )
              : animate(
                  units,
                  { y: ["125%", "0%"], opacity: [0, 1] },
                  {
                    ...gentleRef.current,
                    delay: stagger(
                      granularity === "chars"
                        ? tokens.stagger.tight * 0.6
                        : tokens.stagger.tight,
                      { startDelay: delay }
                    ),
                  }
                );

          void Promise.resolve(anim).then(
            () => {
              for (let i = 0; i < units.length; i++) {
                units[i].style.willChange = "";
              }
              notifyComplete();
            },
            () => {}
          );

          return anim;
        },
        {
          preserveHyphens: granularity !== "chars",
          lineClass: LINE_CLASS,
          wordClass: WORD_CLASS,
          charClass: CHAR_CLASS,
        }
      );
    });

    return () => {
      cancelled = true;
      splitResult?.revert();
      el.style.visibility = "";
    };
  }, [granularity, mode, delay, start]);

  return (
    <Tag
      ref={ref as RefObject<never>}
      id={id}
      className={className}
      aria-label={ariaLabel}
      aria-hidden={ariaHidden}
    >
      {children}
    </Tag>
  );
}
