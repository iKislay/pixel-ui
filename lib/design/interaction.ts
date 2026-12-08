export const TRANSITIONS = [
  "instant",
  "dissolve",
  "slide-left",
  "slide-right",
  "slide-up",
  "slide-down",
  "push-left",
  "push-right",
  "zoom-in",
  "zoom-out",
  "fly-through",
] as const;
export type Transition = (typeof TRANSITIONS)[number];

export const EASINGS = ["ease-out", "ease-in-out", "spring", "linear"] as const;
export type Easing = (typeof EASINGS)[number];

export const BACK = "back";

// what an interaction does; going to a page is the default and is never stored
export const ACTIONS = ["navigate", "overlay", "close", "scroll", "show", "hide", "toggle", "shake"] as const;
export type Action = (typeof ACTIONS)[number];
// these point at an element on the same page instead of a page
export const ON_ELEMENT: readonly Action[] = ["scroll", "show", "hide", "toggle", "shake"];
export const actionOf = (l: Interaction): Action => l.action ?? "navigate";

export type Interaction = {
  id: string;
  // one of the source's events, "tap" on a primitive, or "after-delay" on a page
  trigger: string;
  // a page id, or BACK for the page that led here; an element id for element actions; empty for close
  to: string;
  action?: Exclude<Action, "navigate">;
  transition: Transition;
  duration: number;
  easing: Easing;
  delay: number;
  // a page link also leads back by default, so only the exception is stored
  oneWay?: true;
};

export const twoWay = (l: Interaction) => actionOf(l) === "navigate" && l.to !== BACK && !l.oneWay;

const OPPOSITE: Partial<Record<Transition, Transition>> = {
  "slide-left": "slide-right",
  "slide-right": "slide-left",
  "slide-up": "slide-down",
  "slide-down": "slide-up",
  "push-left": "push-right",
  "push-right": "push-left",
  "zoom-in": "zoom-out",
  "zoom-out": "zoom-in",
  "fly-through": "dissolve",
};

export const reverse = (t: Transition) => OPPOSITE[t] ?? t;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const within = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

const oneOf = <T extends string>(list: readonly T[], v: unknown, fallback: T) =>
  list.includes(v as T) ? (v as T) : fallback;

// saved interactions come from storage, so each field is checked and clamped
export const parseInteractions = (v: unknown): Interaction[] =>
  (Array.isArray(v) ? v : []).flatMap((l) =>
    isRecord(l) && typeof l.id === "string" && typeof l.trigger === "string" && typeof l.to === "string"
      ? [
          {
            id: l.id,
            trigger: l.trigger,
            to: l.to,
            transition: oneOf(TRANSITIONS, l.transition, "dissolve"),
            duration: within(l.duration, 0, 3000, 400),
            easing: oneOf(EASINGS, l.easing, "ease-out"),
            delay: within(l.delay, 0, 10000, 0),
            ...(l.oneWay === true ? { oneWay: true as const } : {}),
            ...(ACTIONS.includes(l.action as Action) && l.action !== "navigate" ? { action: l.action as Exclude<Action, "navigate"> } : {}),
          },
        ]
      : [],
  );
