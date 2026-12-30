"use client";

// @motion/ui-theme — the motion vocabulary for Motion UI sections & components.
// One file sets the feel of an entire site; components resolve tokens by name.

import { createGeneratorEasing, generateLinearEasing, spring } from "motion";
import { useReducedMotion } from "motion/react";
import {
  createContext,
  createElement,
  useContext,
  useMemo,
  type ReactNode,
} from "react";

/** A cubic-bezier control-point tuple. */
export type CubicBezier = readonly [number, number, number, number];

/**
 * A named transition carrying both channels of a state change:
 * - Physics half (`stiffness` + `damping`) drives spatial travel & layout morphs.
 * - `ease` + `duration` half drives companion opacity and colour fades.
 */
export interface TransitionToken {
  type: "spring";
  stiffness: number;
  damping: number;
  duration: number;
  ease: CubicBezier;
}

/** The five feel-vocabulary transitions every Motion UI component resolves by name. */
export interface TransitionTokens {
  /** Instant feedback: toggles, tabs, hovers. */
  snap: TransitionToken;
  /** Default: menus, cards, reveals. */
  ui: TransitionToken;
  /** Large surfaces: sections, sheets, curtains. */
  gentle: TransitionToken;
  /** Celebratory: confetti, badges, counters. */
  lively: TransitionToken;
  /** Continuous background motion: pulses, sweeps, blinks. */
  ambient: TransitionToken;
}

export type TransitionName = keyof TransitionTokens;

export interface UITransition extends TransitionToken {
  opacity: {
    type: "tween";
    duration: number;
    ease: "linear";
    inherit: true;
  };
}

export interface StaggerTokens {
  tight: number;
  base: number;
  relaxed: number;
}

export type StaggerName = keyof StaggerTokens;

export interface TravelTokens {
  hover: number;
  enter: number;
  section: number;
}

export type TravelName = keyof TravelTokens;

export interface InViewTokens {
  amount: number;
  once: boolean;
}

export type ReducedMotionStrategy = "calm" | "off";

export interface MotionUITheme {
  transitions: TransitionTokens;
  stagger: StaggerTokens;
  travel: TravelTokens;
  inView: InViewTokens;
  reducedMotion: ReducedMotionStrategy;
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends readonly unknown[]
    ? T[K]
    : T[K] extends object
      ? DeepPartial<T[K]>
      : T[K];
};

export type MotionUIThemeConfig = DeepPartial<MotionUITheme>;

function transition(
  duration: number,
  stiffness: number,
  damping: number,
  ease: CubicBezier
): TransitionToken {
  return { type: "spring", duration, stiffness, damping, ease };
}

const defaultOut: CubicBezier = [0.22, 1, 0.36, 1];
const defaultInOut: CubicBezier = [0.65, 0, 0.35, 1];

/** Bundled default theme, used when no provider is mounted. */
export const defaultTheme: MotionUITheme = {
  transitions: {
    snap: transition(0.15, 1218.4696791468346, 69.81317007977319, defaultOut),
    ui: transition(0.3, 304.61741978670864, 33.16125578789226, defaultOut),
    gentle: transition(0.5, 109.6622711232151, 19.896753472735355, defaultOut),
    lively: transition(0.21, 621.668203646344, 17.453292519943293, defaultOut),
    ambient: transition(
      0.8,
      42.8368246575059,
      13.089969389957473,
      defaultInOut
    ),
  },
  stagger: { tight: 0.04, base: 0.08, relaxed: 0.15 },
  travel: { hover: 4, enter: 24, section: 48 },
  inView: { amount: 0.4, once: true },
  reducedMotion: "calm",
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function deepMerge<T>(base: T, override: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(override)) return override as T;

  const result: Record<string, unknown> = { ...base };
  for (const key of Object.keys(override)) {
    const overrideValue = override[key];
    if (overrideValue === undefined) continue;
    result[key] = deepMerge(
      (base as Record<string, unknown>)[key],
      overrideValue
    );
  }
  return result as T;
}

export function defineTheme(config: MotionUIThemeConfig = {}): MotionUITheme {
  return structuredClone(deepMerge(defaultTheme, config));
}

export const easedTheme = defineTheme({
  transitions: {
    snap: transition(0.18, 846, 52, [0.16, 1, 0.3, 1]),
    ui: transition(0.42, 155, 24, [0.16, 1, 0.3, 1]),
    gentle: transition(0.7, 65, 15, [0.16, 1, 0.3, 1]),
    lively: transition(0.35, 250, 18, [0.2, 0.9, 0.2, 1.08]),
    ambient: transition(1.2, 19, 9, [0.65, 0, 0.35, 1]),
  },
  stagger: { tight: 0.06, base: 0.12, relaxed: 0.22 },
  travel: { hover: 6, enter: 32, section: 64 },
  inView: { amount: 0.3, once: true },
});

export const motionTheme = defaultTheme;

export const edition01Theme = defineTheme({
  transitions: {
    snap: transition(0.14, 1400, 80, [0.16, 1, 0.3, 1]),
    ui: transition(0.28, 390, 40, [0.16, 1, 0.3, 1]),
    gentle: transition(0.42, 150, 27, [0.16, 1, 0.3, 1]),
    lively: transition(0.22, 700, 33, [0.16, 1, 0.3, 1]),
    ambient: transition(0.7, 55, 16, [0.65, 0, 0.35, 1]),
  },
  stagger: { tight: 0.03, base: 0.06, relaxed: 0.11 },
  travel: { hover: 2, enter: 14, section: 28 },
  inView: { amount: 0.5, once: true },
});

export const MOTION_UI_THEME_NAMES = ["motion", "eased"] as const;

export type MotionUIThemeName = (typeof MOTION_UI_THEME_NAMES)[number];

export const motionUIThemes: Record<MotionUIThemeName, MotionUITheme> = {
  eased: easedTheme,
  motion: motionTheme,
};

export type MotionMode = "full" | ReducedMotionStrategy;

export interface ResolvedReducedMotion {
  strategy: MotionMode;
  animate: boolean;
  travel: boolean;
  opacityOnly: boolean;
}

export function resolveReducedMotion(
  theme: MotionUITheme,
  prefersReducedMotion: boolean
): ResolvedReducedMotion {
  if (!prefersReducedMotion) {
    return { strategy: "full", animate: true, travel: true, opacityOnly: false };
  }
  if (theme.reducedMotion === "off") {
    return {
      strategy: "off",
      animate: false,
      travel: false,
      opacityOnly: false,
    };
  }
  return { strategy: "calm", animate: true, travel: false, opacityOnly: true };
}

function num(value: number): string {
  return Number(value.toFixed(4)).toString();
}

function cubicBezier(points: CubicBezier): string {
  return `cubic-bezier(${points.map(num).join(", ")})`;
}

export function transitionToLinear(token: TransitionToken): {
  easing: string;
  duration: number;
} {
  const easing = createGeneratorEasing(
    { stiffness: token.stiffness, damping: token.damping },
    100,
    spring
  );
  return {
    easing: generateLinearEasing(easing.ease, easing.duration * 1000),
    duration: easing.duration,
  };
}

export function themeToCssVars(theme: MotionUITheme): Record<string, string> {
  const vars: Record<string, string> = {};

  const transitionNames = Object.keys(theme.transitions) as TransitionName[];
  for (const name of transitionNames) {
    const token = theme.transitions[name];
    vars[`--motion-ui-transition-${name}`] = cubicBezier(token.ease);
    vars[`--motion-ui-transition-${name}-duration`] = `${num(token.duration)}s`;
    const { easing, duration } = transitionToLinear(token);
    vars[`--motion-ui-transition-${name}-spring`] = easing;
    vars[`--motion-ui-transition-${name}-spring-duration`] =
      `${num(duration)}s`;
  }

  for (const [name, value] of Object.entries(theme.stagger)) {
    vars[`--motion-ui-stagger-${name}`] = `${num(value)}s`;
  }

  for (const [name, value] of Object.entries(theme.travel)) {
    vars[`--motion-ui-travel-${name}`] = `${num(value)}px`;
  }

  return vars;
}

export function cssVarsToStyleString(theme: MotionUITheme): string {
  const vars = themeToCssVars(theme);
  const body = Object.entries(vars)
    .map(([name, value]) => `  ${name}: ${value};`)
    .join("\n");
  return `:root {\n${body}\n}`;
}

const UIThemeContext = createContext<MotionUITheme | null>(null);

export interface MotionUIThemeProviderProps {
  theme?: MotionUITheme;
  children: ReactNode;
}

export function MotionUIThemeProvider({
  theme,
  children,
}: MotionUIThemeProviderProps) {
  const value = theme ?? defaultTheme;
  return createElement(UIThemeContext.Provider, { value }, children);
}

function useThemeContext(): MotionUITheme {
  return useContext(UIThemeContext) ?? defaultTheme;
}

export interface ResolvedMotionUITheme extends MotionUITheme {
  motionMode: MotionMode;
}

export function useMotionUITheme(): ResolvedMotionUITheme {
  const theme = useThemeContext();
  const prefersReducedMotion = !!useReducedMotion();
  const motionMode = resolveReducedMotion(theme, prefersReducedMotion).strategy;

  return useMemo(() => ({ ...theme, motionMode }), [theme, motionMode]);
}

export function useMotionUITransition(name: TransitionName): UITransition {
  const theme = useThemeContext();
  const token = theme.transitions[name];
  return useMemo(() => {
    const { duration, stiffness, damping, ease } = token;
    return {
      type: "spring",
      stiffness,
      damping,
      duration,
      ease,
      opacity: { type: "tween", duration, ease: "linear", inherit: true },
    };
  }, [token]);
}
