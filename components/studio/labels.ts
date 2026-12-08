const TRIGGER_LABELS: Record<string, string> = { exit: "On fly-through", "after-delay": "After delay", tap: "On tap" };
export const triggerLabel = (trigger: string) => TRIGGER_LABELS[trigger] ?? `On ${trigger}`;

export const TRANSITION_LABELS: Record<string, string> = {
  instant: "Instant",
  dissolve: "Dissolve",
  "slide-left": "Slide in from right",
  "slide-right": "Slide in from left",
  "slide-up": "Slide in from below",
  "slide-down": "Slide in from above",
  "push-left": "Push left",
  "push-right": "Push right",
  "zoom-in": "Zoom in",
  "zoom-out": "Zoom out",
  "fly-through": "Fly through",
};

export const EASING_LABELS: Record<string, string> = { "ease-out": "Out", "ease-in-out": "In out", spring: "Spring", linear: "Linear" };
