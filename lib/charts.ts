import type { ComponentItem, ComponentProp } from "@/lib/components";
import { SITE_REPO } from "@/lib/site";

const chart = (
  slug: string,
  item: Omit<ComponentItem, "href" | "registry" | "source" | "released">,
): ComponentItem => ({
  href: `/charts/${slug}`,
  registry: slug,
  source: `${SITE_REPO}/blob/main/components/ui/${slug}.tsx`,
  released: "2026-11-21",
  ...item,
});

const classNameProp: ComponentProp = {
  name: "className",
  type: "string",
  description: "Merged onto the root element.",
};

const labelProp: ComponentProp = {
  name: "label",
  type: "string",
  required: true,
  description: "Names the chart for screen readers and captions its data table.",
};

const formatProp: ComponentProp = {
  name: "format",
  type: "(value: number) => string",
  default: "compact",
  description: "Formats values wherever the chart shows them. Defaults to short numbers like 12.4K.",
};

const cartesianProps: ComponentProp[] = [
  {
    name: "data",
    type: "Record<string, string | number>[]",
    required: true,
    description: "One object per point along the x axis.",
  },
  {
    name: "index",
    type: "string",
    required: true,
    description: "The key in each object that labels the x axis.",
  },
  {
    name: "series",
    type: "{ key: string; label?: string; color?: string }[]",
    required: true,
    description: "The keys to plot. Colors follow the chart palette in order unless you set one.",
  },
  labelProp,
  {
    name: "height",
    type: "number",
    default: "240",
    range: [160, 400, 20],
    description: "Height in pixels. The width fills the parent.",
  },
  formatProp,
];

const cartesianInteraction = (marks: string) =>
  `Hover or tab into the chart to read ${marks} in a soft tooltip; the arrow keys step through them and Escape lets go. A hidden table carries every value for screen readers. Honors prefers-reduced-motion: the chart appears without drawing in.`;

export const charts: ComponentItem[] = [
  chart("line-chart", {
    name: "Line Chart",
    category: "trends",
    description: "A smooth line chart for one or more series over time.",
    interaction: `The lines draw themselves in from left to right. ${cartesianInteraction("each point")}`,
    props: [
      ...cartesianProps,
      {
        name: "curve",
        type: '"smooth" | "linear"',
        default: '"smooth"',
        options: ["smooth", "linear"],
        description: "Smooth bends through every point without overshooting it; linear joins them with straight lines.",
      },
      classNameProp,
    ],
    usage: `import { LineChart } from "@/components/ui/pixel/line-chart"

const data = [
  { month: "Jan", visits: 1200 },
  { month: "Feb", visits: 1900 },
  { month: "Mar", visits: 1600 },
]

export function Demo() {
  return (
    <LineChart
      label="Visits by month"
      data={data}
      index="month"
      series={[{ key: "visits", label: "Visits" }]}
    />
  )
}`,
  }),
  chart("area-chart", {
    name: "Area Chart",
    category: "trends",
    description: "A line chart with a soft fill that fades down to its baseline.",
    interaction: `The lines draw in and the fill rises softly beneath them. ${cartesianInteraction("each point")}`,
    props: [
      ...cartesianProps,
      {
        name: "curve",
        type: '"smooth" | "linear"',
        default: '"smooth"',
        options: ["smooth", "linear"],
        description: "Smooth bends through every point without overshooting it; linear joins them with straight lines.",
      },
      classNameProp,
    ],
    usage: `import { AreaChart } from "@/components/ui/pixel/area-chart"

const data = [
  { day: "Mon", revenue: 4200 },
  { day: "Tue", revenue: 5100 },
  { day: "Wed", revenue: 4800 },
]

export function Demo() {
  return (
    <AreaChart
      label="Revenue by day"
      data={data}
      index="day"
      series={[{ key: "revenue", label: "Revenue" }]}
      format={(n) => "$" + n.toLocaleString()}
    />
  )
}`,
  }),
  chart("bar-chart", {
    name: "Bar Chart",
    category: "comparison",
    description: "A bar chart with soft rounded ends, grouped when there are several series.",
    interaction: `The bars rise from the baseline one after another. ${cartesianInteraction("each group of bars")} The group you are reading stays bright while the rest fade back.`,
    props: [
      ...cartesianProps,
      {
        name: "radius",
        type: "number",
        default: "6",
        range: [0, 12, 1],
        description: "Corner radius at the value end of each bar. It shrinks to fit thin or short bars.",
      },
      classNameProp,
    ],
    usage: `import { BarChart } from "@/components/ui/pixel/bar-chart"

const data = [
  { quarter: "Q1", web: 320, mobile: 210 },
  { quarter: "Q2", web: 410, mobile: 290 },
  { quarter: "Q3", web: 380, mobile: 350 },
]

export function Demo() {
  return (
    <BarChart
      label="Signups by quarter"
      data={data}
      index="quarter"
      series={[
        { key: "web", label: "Web" },
        { key: "mobile", label: "Mobile" },
      ]}
    />
  )
}`,
  }),
  chart("stacked-bar-chart", {
    name: "Stacked Bar Chart",
    category: "comparison",
    description: "A bar chart that stacks each series into one column per label.",
    interaction: `Each column builds upward, one after another, with a thin gap between its parts. ${cartesianInteraction("each column and its total")}`,
    props: [
      ...cartesianProps.map((prop) =>
        prop.name === "series" ? { ...prop, description: `${prop.description} Negative values count as zero.` } : prop,
      ),
      {
        name: "radius",
        type: "number",
        default: "6",
        range: [0, 12, 1],
        description: "Corner radius at the top of each column. It shrinks to fit a short column.",
      },
      classNameProp,
    ],
    usage: `import { StackedBarChart } from "@/components/ui/pixel/stacked-bar-chart"

const data = [
  { month: "Jan", free: 120, pro: 40, team: 12 },
  { month: "Feb", free: 150, pro: 52, team: 18 },
  { month: "Mar", free: 170, pro: 61, team: 25 },
]

export function Demo() {
  return (
    <StackedBarChart
      label="Plans by month"
      data={data}
      index="month"
      series={[
        { key: "free", label: "Free" },
        { key: "pro", label: "Pro" },
        { key: "team", label: "Team" },
      ]}
    />
  )
}`,
  }),
  chart("sparkline", {
    name: "Sparkline",
    category: "trends",
    description: "A tiny line with no axes that shows a trend at a glance.",
    interaction:
      "The line draws in and a dot settles on the latest value. Hover or tab in to read any point; the arrow keys step through them. A hidden table carries every value for screen readers. Honors prefers-reduced-motion: the line appears at once.",
    props: [
      {
        name: "data",
        type: "number[]",
        required: true,
        description: "The values, oldest first.",
      },
      {
        name: "labels",
        type: "string[]",
        description: "A label for each value, shown in the tooltip. Without it the tooltip shows only the value.",
      },
      labelProp,
      {
        name: "color",
        type: "string",
        default: '"var(--brand)"',
        description: "Any CSS color for the line and its fill.",
      },
      {
        name: "height",
        type: "number",
        default: "48",
        range: [24, 96, 4],
        description: "Height in pixels. The width fills the parent.",
      },
      formatProp,
      classNameProp,
    ],
    usage: `import { Sparkline } from "@/components/ui/pixel/sparkline"

export function Demo() {
  return (
    <div className="w-40">
      <Sparkline label="Signups this week" data={[12, 18, 15, 22, 27, 24, 31]} />
    </div>
  )
}`,
  }),
  chart("donut-chart", {
    name: "Donut Chart",
    category: "composition",
    description: "A ring of soft rounded slices that shows how a total breaks down.",
    interaction:
      "The ring sweeps in clockwise as soft, round-ended slices. Hover a slice or its legend row, or tab in and use the arrow keys, and the slice thickens while the center shows its value and share. A hidden table carries every value for screen readers. Honors prefers-reduced-motion: the ring appears at once.",
    props: [
      {
        name: "data",
        type: "{ label: string; value: number; color?: string }[]",
        required: true,
        description: "One entry per slice. Colors follow the chart palette in order unless you set one.",
      },
      labelProp,
      formatProp,
      {
        name: "thickness",
        type: "number",
        default: "24",
        range: [8, 48, 2],
        description: "Width of the ring, on a 200 unit wide chart.",
      },
      {
        name: "totalLabel",
        type: "string",
        default: '"Total"',
        description: "The caption under the total in the center.",
      },
      classNameProp,
    ],
    usage: `import { DonutChart } from "@/components/ui/pixel/donut-chart"

const data = [
  { label: "Direct", value: 4200 },
  { label: "Search", value: 3100 },
  { label: "Social", value: 1800 },
]

export function Demo() {
  return <DonutChart label="Traffic by source" data={data} totalLabel="Visits" />
}`,
  }),
  chart("radial-progress", {
    name: "Radial Progress",
    category: "progress",
    description: "A ring that fills toward a goal, with the value in its center.",
    interaction:
      "The ring sweeps round to its value as the number counts up beside it. Screen readers hear it as a meter with its value. Honors prefers-reduced-motion: the ring and number appear at once.",
    props: [
      {
        name: "value",
        type: "number",
        required: true,
        description: "The current value. It is clamped between 0 and max.",
      },
      {
        name: "max",
        type: "number",
        default: "100",
        description: "The value that fills the ring.",
      },
      {
        name: "label",
        type: "string",
        required: true,
        description: "Names the meter for screen readers.",
      },
      {
        name: "caption",
        type: "string",
        description: "A short line under the value.",
      },
      {
        name: "format",
        type: "(value: number) => string",
        description: "Formats the center value. Without it the ring shows a percentage.",
      },
      {
        name: "color",
        type: "string",
        default: '"var(--brand)"',
        description: "Any CSS color for the filled part of the ring.",
      },
      {
        name: "thickness",
        type: "number",
        default: "10",
        range: [4, 24, 1],
        description: "Width of the ring, on a 100 unit wide meter.",
      },
      classNameProp,
    ],
    usage: `import { RadialProgress } from "@/components/ui/pixel/radial-progress"

export function Demo() {
  return <RadialProgress label="Storage used" value={72} caption="of 50 GB" />
}`,
  }),
  chart("scatter-chart", {
    name: "Scatter Chart",
    category: "comparison",
    description: "A dot plot that shows how two measures relate across many items.",
    interaction:
      "The dots pop in from left to right. Hover near a dot, or tab in and use the arrow keys, and it grows while a soft tooltip reads both of its values. A hidden table carries every point for screen readers. Honors prefers-reduced-motion: the dots appear at once.",
    props: [
      {
        name: "series",
        type: "{ label: string; color?: string; points: { x: number; y: number; label?: string }[] }[]",
        required: true,
        description: "Groups of points. Colors follow the chart palette in order unless you set one.",
      },
      labelProp,
      {
        name: "xLabel",
        type: "string",
        default: '"x"',
        description: "Names the horizontal measure under the axis and in the tooltip.",
      },
      {
        name: "yLabel",
        type: "string",
        default: '"y"',
        description: "Names the vertical measure in the tooltip.",
      },
      {
        name: "height",
        type: "number",
        default: "280",
        range: [160, 400, 20],
        description: "Height in pixels. The width fills the parent.",
      },
      formatProp,
      {
        name: "formatX",
        type: "(value: number) => string",
        default: "compact",
        description: "Formats horizontal values, like format does for vertical ones.",
      },
      classNameProp,
    ],
    usage: `import { ScatterChart } from "@/components/ui/pixel/scatter-chart"

const series = [
  {
    label: "Pages",
    points: [
      { x: 1.2, y: 64, label: "Home" },
      { x: 2.8, y: 41, label: "Pricing" },
      { x: 0.6, y: 82, label: "Docs" },
    ],
  },
]

export function Demo() {
  return <ScatterChart label="Load time against conversion" series={series} xLabel="Load (s)" yLabel="Conversion" />
}`,
  }),
  chart("heatmap", {
    name: "Heatmap",
    category: "comparison",
    description: "A grid of soft cells whose shade shows each value.",
    interaction:
      "The cells fade in from the top left corner. Hover a cell, or tab in and use the arrow keys to move across and down, and a soft tooltip reads its row, column and value. A hidden table carries every value for screen readers. Honors prefers-reduced-motion: the grid appears at once.",
    props: [
      {
        name: "data",
        type: "number[][]",
        required: true,
        description: "One array of values per row, in column order.",
      },
      {
        name: "rows",
        type: "string[]",
        required: true,
        description: "Labels down the left side.",
      },
      {
        name: "columns",
        type: "string[]",
        required: true,
        description: "Labels across the top. Some are skipped when the grid is too narrow to fit them all.",
      },
      labelProp,
      formatProp,
      {
        name: "color",
        type: "string",
        default: '"var(--brand)"',
        description: "Any CSS color. The lowest value shows a faint tint of it and the highest shows it in full.",
      },
      {
        name: "gap",
        type: "number",
        default: "3",
        range: [0, 8, 1],
        description: "Space between cells in pixels.",
      },
      classNameProp,
    ],
    usage: `import { Heatmap } from "@/components/ui/pixel/heatmap"

export function Demo() {
  return (
    <Heatmap
      label="Orders by day and shift"
      rows={["Mon", "Tue", "Wed"]}
      columns={["Morning", "Noon", "Evening"]}
      data={[
        [12, 30, 18],
        [9, 26, 22],
        [14, 34, 27],
      ]}
    />
  )
}`,
  }),
  chart("stat-tile", {
    name: "Stat Tile",
    category: "trends",
    description: "A soft card with one headline number, its change and a small trend line.",
    interaction:
      "The number counts up while the trend line draws in beside it. The change shows an arrow and a sign as well as a color, so it never relies on color alone. Screen readers hear the label, value and change as one sentence. Honors prefers-reduced-motion: everything appears at once.",
    props: [
      {
        name: "label",
        type: "string",
        required: true,
        description: "What the number measures.",
      },
      {
        name: "value",
        type: "number",
        required: true,
        description: "The headline number.",
      },
      {
        name: "change",
        type: "number",
        description: "The change in percent, like 12.4 or -3. Hidden when unset.",
      },
      {
        name: "caption",
        type: "string",
        description: "A short note after the change, like vs last month.",
      },
      {
        name: "trend",
        type: "number[]",
        description: "Recent values, oldest first, drawn as a small line beside the number.",
      },
      {
        name: "format",
        type: "(value: number) => string",
        default: "compact",
        description: "Formats the headline number. Defaults to short numbers like 12.4K.",
      },
      {
        name: "invert",
        type: "boolean",
        default: "false",
        description: "Treats a fall as good news, for measures like churn or load time.",
      },
      {
        name: "color",
        type: "string",
        default: '"var(--brand)"',
        description: "Any CSS color for the trend line.",
      },
      classNameProp,
    ],
    usage: `import { StatTile } from "@/components/ui/pixel/stat-tile"

export function Demo() {
  return (
    <StatTile
      label="Revenue"
      value={48210}
      change={12.4}
      caption="vs last month"
      trend={[31, 34, 33, 38, 41, 40, 46, 48]}
      format={(n) => "$" + Math.round(n).toLocaleString()}
    />
  )
}`,
  }),
  chart("pill-bar-chart", {
    name: "Pill Bar Chart",
    category: "comparison",
    description: "Rounded pill bars with one bar lit and the rest softly hatched.",
    interaction: `The pills rise one after another and the lit bar wears its value in a small tag. ${cartesianInteraction("each bar")} The bar you are reading lights up and the others fall back to hatching.`,
    props: [
      ...cartesianProps,
      {
        name: "highlight",
        type: "number",
        description: "Index of the bar to light when nothing is hovered. Defaults to the last one.",
      },
      classNameProp,
    ],
    usage: `import { PillBarChart } from "@/components/ui/pixel/pill-bar-chart"

const data = [
  { day: "Mon", hours: 5.2 },
  { day: "Tue", hours: 6.8 },
  { day: "Wed", hours: 4.9 },
]

export function Demo() {
  return (
    <PillBarChart
      label="Focus hours by day"
      data={data}
      index="day"
      series={[{ key: "hours", label: "Hours" }]}
      highlight={1}
    />
  )
}`,
  }),
  chart("horizontal-bar-chart", {
    name: "Horizontal Bar Chart",
    category: "comparison",
    description: "A ranked list of labelled bars that fill along soft rounded tracks.",
    interaction:
      "The bars fill from the left one after another. Hover a row and the others fade back. Every label and value is plain text, so screen readers read it as a list. Honors prefers-reduced-motion: the bars appear filled.",
    props: [
      {
        name: "data",
        type: "{ label: string; value: number; color?: string }[]",
        required: true,
        description: "One row per entry, drawn in the order given.",
      },
      labelProp,
      formatProp,
      {
        name: "max",
        type: "number",
        description: "The value that fills a track. Defaults to the largest value.",
      },
      {
        name: "color",
        type: "string",
        default: '"var(--brand)"',
        description: "Any CSS color for the bars. A row's own color wins.",
      },
      classNameProp,
    ],
    usage: `import { HorizontalBarChart } from "@/components/ui/pixel/horizontal-bar-chart"

const data = [
  { label: "United States", value: 4120 },
  { label: "Germany", value: 2380 },
  { label: "India", value: 1960 },
]

export function Demo() {
  return <HorizontalBarChart label="Visitors by country" data={data} />
}`,
  }),
  chart("lollipop-chart", {
    name: "Lollipop Chart",
    category: "comparison",
    description: "Thin stems topped with dots, a lighter take on the bar chart.",
    interaction: `Each dot rises on its stem from the baseline, one after another. ${cartesianInteraction("each stem")} The stem you are reading stays bright and its dot grows.`,
    props: [...cartesianProps, classNameProp],
    usage: `import { LollipopChart } from "@/components/ui/pixel/lollipop-chart"

const data = [
  { team: "Design", score: 82 },
  { team: "Support", score: 91 },
  { team: "Sales", score: 74 },
]

export function Demo() {
  return (
    <LollipopChart
      label="Satisfaction by team"
      data={data}
      index="team"
      series={[{ key: "score", label: "Score" }]}
    />
  )
}`,
  }),
  chart("dot-matrix-chart", {
    name: "Dot Matrix Chart",
    category: "comparison",
    description: "Columns of small dots that light up from the bottom, stacked by series.",
    interaction: `The dots light up from the bottom, column by column, like a pixel display. ${cartesianInteraction("each column and its total")}`,
    props: [
      ...cartesianProps,
      {
        name: "rows",
        type: "number",
        default: "12",
        range: [4, 20, 1],
        description: "Dots per column. Each dot stands for the same amount, so fewer rows means coarser steps.",
      },
      classNameProp,
    ],
    usage: `import { DotMatrixChart } from "@/components/ui/pixel/dot-matrix-chart"

const data = [
  { hour: "09", reads: 18, writes: 6 },
  { hour: "10", reads: 26, writes: 9 },
  { hour: "11", reads: 22, writes: 12 },
]

export function Demo() {
  return (
    <DotMatrixChart
      label="Requests by hour"
      data={data}
      index="hour"
      series={[
        { key: "reads", label: "Reads" },
        { key: "writes", label: "Writes" },
      ]}
    />
  )
}`,
  }),
  chart("comb-chart", {
    name: "Comb Chart",
    category: "trends",
    description: "A dense row of thin rounded teeth for long runs of values.",
    interaction: `The teeth rise from left to right, older ones fainter so the latest values stand out. ${cartesianInteraction("each tooth")} The tooth you are reading lights up while the rest dim.`,
    props: [
      ...cartesianProps.map((prop) =>
        prop.name === "series" ? { ...prop, description: "The key to plot. Only the first series is drawn." } : prop,
      ),
      classNameProp,
    ],
    usage: `import { CombChart } from "@/components/ui/pixel/comb-chart"

const data = Array.from({ length: 30 }, (_, i) => ({
  day: String(i + 1),
  commits: Math.round(4 + Math.random() * 10),
}))

export function Demo() {
  return (
    <CombChart
      label="Commits per day"
      data={data}
      index="day"
      series={[{ key: "commits", label: "Commits" }]}
    />
  )
}`,
  }),
  chart("gauge", {
    name: "Gauge",
    category: "progress",
    description: "A half dial of tick marks that light up to show a value within a range.",
    interaction:
      "The ticks light up one by one from the left as the number counts up beneath them. Screen readers hear it as a meter with its value. Honors prefers-reduced-motion: the dial and number appear at once.",
    props: [
      {
        name: "value",
        type: "number",
        required: true,
        description: "The current value. It is clamped between min and max.",
      },
      {
        name: "min",
        type: "number",
        default: "0",
        description: "The value at the left end of the dial.",
      },
      {
        name: "max",
        type: "number",
        default: "100",
        description: "The value at the right end of the dial.",
      },
      {
        name: "label",
        type: "string",
        required: true,
        description: "Names the meter for screen readers.",
      },
      {
        name: "caption",
        type: "string",
        description: "A short line under the value.",
      },
      formatProp,
      {
        name: "color",
        type: "string",
        default: '"var(--brand)"',
        description: "Any CSS color for the lit ticks.",
      },
      {
        name: "ticks",
        type: "number",
        default: "41",
        range: [11, 81, 10],
        description: "How many tick marks make up the dial.",
      },
      classNameProp,
    ],
    usage: `import { Gauge } from "@/components/ui/pixel/gauge"

export function Demo() {
  return <Gauge label="Server load" value={68} caption="CPU load" format={(n) => Math.round(n) + "%"} />
}`,
  }),
  chart("activity-rings", {
    name: "Activity Rings",
    category: "progress",
    description: "Nested rings that each close toward their own goal.",
    interaction:
      "The rings sweep round one after another, outermost first. Hover a ring's row and the other rings fade back. Each goal and value is plain text beside the rings, so screen readers read it as a list. Honors prefers-reduced-motion: the rings appear filled.",
    props: [
      {
        name: "data",
        type: "{ label: string; value: number; max?: number; color?: string }[]",
        required: true,
        description: "One ring per entry, outermost first. Max defaults to 100.",
      },
      labelProp,
      {
        name: "format",
        type: "(value: number) => string",
        default: "rounded",
        description: "Formats each value and goal in the list. Defaults to whole numbers.",
      },
      {
        name: "thickness",
        type: "number",
        default: "14",
        range: [6, 28, 2],
        description: "Width of each ring, on a 200 unit wide chart.",
      },
      classNameProp,
    ],
    usage: `import { ActivityRings } from "@/components/ui/pixel/activity-rings"

const data = [
  { label: "Move", value: 420, max: 600 },
  { label: "Exercise", value: 24, max: 30 },
  { label: "Stand", value: 9, max: 12 },
]

export function Demo() {
  return <ActivityRings label="Today's goals" data={data} />
}`,
  }),
  chart("segmented-bar", {
    name: "Segmented Bar",
    category: "composition",
    description: "One rounded bar split into parts, with each part's value and share below.",
    interaction:
      "The bar stretches out from the left with every part in place. Hover a part or its row and the others fade back. Each label, value and share is plain text, so screen readers read it as a list. Honors prefers-reduced-motion: the bar appears at full width.",
    props: [
      {
        name: "data",
        type: "{ label: string; value: number; color?: string }[]",
        required: true,
        description: "One part per entry, left to right. Colors follow the chart palette in order unless you set one.",
      },
      labelProp,
      formatProp,
      { name: "legend", type: "boolean", default: "true", description: "Lists each part's name, value and share under the bar." },
      classNameProp,
    ],
    usage: `import { SegmentedBar } from "@/components/ui/pixel/segmented-bar"

const data = [
  { label: "Photos", value: 48 },
  { label: "Apps", value: 31 },
  { label: "Music", value: 12 },
]

export function Demo() {
  return <SegmentedBar label="Storage by type" data={data} format={(n) => n + " GB"} />
}`,
  }),
  chart("waffle-chart", {
    name: "Waffle Chart",
    category: "composition",
    description: "A grid of soft squares where each square stands for an equal share.",
    interaction:
      "The squares fill in row by row. Hover a square or a row of the list and the other parts fade back. Each label, value and share is plain text beside the grid, so screen readers read it as a list. Honors prefers-reduced-motion: the grid appears filled.",
    props: [
      {
        name: "data",
        type: "{ label: string; value: number; color?: string }[]",
        required: true,
        description: "One part per entry, filled in order. Squares are rounded so the parts always fill the grid exactly.",
      },
      labelProp,
      {
        name: "total",
        type: "number",
        description: "The amount the whole grid stands for. Above the sum of the parts, the rest of the grid stays empty.",
      },
      {
        name: "columns",
        type: "number",
        default: "10",
        range: [5, 20, 1],
        description: "Squares per row.",
      },
      {
        name: "rows",
        type: "number",
        default: "10",
        range: [4, 20, 1],
        description: "Rows of squares.",
      },
      formatProp,
      classNameProp,
    ],
    usage: `import { WaffleChart } from "@/components/ui/pixel/waffle-chart"

const data = [
  { label: "Renewed", value: 62 },
  { label: "Upgraded", value: 14 },
]

export function Demo() {
  return <WaffleChart label="Subscriptions this year" data={data} total={100} />
}`,
  }),
  chart("radar-chart", {
    name: "Radar Chart",
    category: "comparison",
    description: "Soft filled shapes on a round web that compare several measures at once.",
    interaction:
      "The shapes grow out from the center. Hover an axis, or tab in and use the arrow keys, and the axis lights up while a card in the middle reads each series on it. A hidden table carries every value for screen readers. Honors prefers-reduced-motion: the shapes appear at full size.",
    props: [
      {
        name: "data",
        type: "Record<string, string | number>[]",
        required: true,
        description: "One object per axis, clockwise from the top.",
      },
      {
        name: "index",
        type: "string",
        required: true,
        description: "The key in each object that names the axis.",
      },
      {
        name: "series",
        type: "{ key: string; label?: string; color?: string }[]",
        required: true,
        description: "The keys to draw as shapes. Colors follow the chart palette in order unless you set one.",
      },
      labelProp,
      formatProp,
      {
        name: "curve",
        type: '"rounded" | "smooth"',
        default: '"rounded"',
        options: ["rounded", "smooth"],
        description: "Rounded keeps straight edges with soft corners; smooth draws one flowing curve through every value.",
      },
      {
        name: "grid",
        type: '"circle" | "polygon"',
        default: '"circle"',
        options: ["circle", "polygon"],
        description: "The shape of the rings behind the data.",
      },
      classNameProp,
    ],
    usage: `import { RadarChart } from "@/components/ui/pixel/radar-chart"

const data = [
  { skill: "Speed", pro: 82, free: 60 },
  { skill: "Storage", pro: 90, free: 40 },
  { skill: "Support", pro: 75, free: 35 },
  { skill: "Sharing", pro: 88, free: 70 },
  { skill: "Search", pro: 70, free: 55 },
]

export function Demo() {
  return (
    <RadarChart
      label="Plans compared"
      data={data}
      index="skill"
      series={[
        { key: "pro", label: "Pro" },
        { key: "free", label: "Free" },
      ]}
    />
  )
}`,
  }),
  chart("funnel-chart", {
    name: "Funnel Chart",
    category: "composition",
    description: "Centered rounded bars that narrow step by step, with the rate between each step.",
    interaction:
      "The bars widen out from the center. Between each pair of steps a small line shows how many carried on. Hover a step and the others fade back. Every label and value is plain text, so screen readers read it as an ordered list. Honors prefers-reduced-motion: the bars appear at full width.",
    props: [
      {
        name: "data",
        type: "{ label: string; value: number }[]",
        required: true,
        description: "The steps in order. Each bar is sized against the first step.",
      },
      labelProp,
      formatProp,
      {
        name: "color",
        type: "string",
        default: '"var(--brand)"',
        description: "Any CSS color. Later steps show it a little lighter.",
      },
      classNameProp,
    ],
    usage: `import { FunnelChart } from "@/components/ui/pixel/funnel-chart"

const data = [
  { label: "Visited", value: 12400 },
  { label: "Signed up", value: 3100 },
  { label: "Paid", value: 640 },
]

export function Demo() {
  return <FunnelChart label="Signup funnel" data={data} />
}`,
  }),
  chart("calendar-heatmap", {
    name: "Calendar Heatmap",
    category: "trends",
    description: "Days laid out in week columns, shaded by how much happened on each.",
    interaction:
      "The weeks fade in from left to right. Hover a day, or tab in and use the arrow keys to walk day by day, and a soft tooltip reads its date and value. A hidden table carries every day for screen readers. Honors prefers-reduced-motion: the calendar appears at once.",
    props: [
      {
        name: "data",
        type: "{ date: string; value: number }[]",
        required: true,
        description: "One entry per day, with an ISO date like 2026-03-04. Weeks start on Monday and missing days stay blank.",
      },
      labelProp,
      formatProp,
      {
        name: "color",
        type: "string",
        default: '"var(--brand)"',
        description: "Any CSS color. Days are shaded in five steps of it, from a faint tint to full.",
      },
      classNameProp,
    ],
    usage: `import { CalendarHeatmap } from "@/components/ui/pixel/calendar-heatmap"

const data = [
  { date: "2026-03-02", value: 4 },
  { date: "2026-03-03", value: 9 },
  { date: "2026-03-04", value: 0 },
]

export function Demo() {
  return <CalendarHeatmap label="Contributions" data={data} />
}`,
  }),
  chart("sankey-chart", {
    name: "Sankey Chart",
    category: "flow",
    description: "Soft ribbons that show how amounts flow from one stage to the next.",
    interaction:
      "The ribbons unfurl from left to right, each fading from its source's color to its target's. Hover a stage to light every ribbon through it, or hover a ribbon, or tab in and use the arrow keys, and a soft tooltip reads that flow. A hidden table carries every flow for screen readers. Honors prefers-reduced-motion: the ribbons appear at once.",
    props: [
      {
        name: "nodes",
        type: "{ id: string; label?: string; color?: string }[]",
        required: true,
        description: "The stages. Each one lands in the column of its longest path from a source, top to bottom in the order given.",
      },
      {
        name: "links",
        type: "{ source: string; target: string; value: number }[]",
        required: true,
        description: "The flows between stages, by id. Links to unknown ids, to themselves or with no value are skipped.",
      },
      labelProp,
      formatProp,
      {
        name: "height",
        type: "number",
        default: "320",
        range: [160, 400, 20],
        description: "Height in pixels. The width fills the parent, with room for labels on both sides.",
      },
      {
        name: "nodeWidth",
        type: "number",
        default: "10",
        range: [4, 24, 2],
        description: "Width of each stage's rounded bar in pixels.",
      },
      classNameProp,
    ],
    usage: `import { SankeyChart } from "@/components/ui/pixel/sankey-chart"

const nodes = [
  { id: "salary", label: "Salary" },
  { id: "freelance", label: "Freelance" },
  { id: "income", label: "Income" },
  { id: "rent", label: "Rent" },
  { id: "savings", label: "Savings" },
]

const links = [
  { source: "salary", target: "income", value: 4200 },
  { source: "freelance", target: "income", value: 1300 },
  { source: "income", target: "rent", value: 1900 },
  { source: "income", target: "savings", value: 3600 },
]

export function Demo() {
  return <SankeyChart label="Monthly budget" nodes={nodes} links={links} />
}`,
  }),
  chart("flow-hub", {
    name: "Flow Hub",
    category: "flow",
    description: "Ribbons that gather into a central total and fan back out to where it went.",
    interaction:
      "The ribbons reach in from both edges and meet behind a soft disc that counts up the total. Hover a ribbon, or tab in and use the arrow keys, and it stays bright while the disc shows its value and share. A hidden table carries every flow for screen readers. Honors prefers-reduced-motion: the ribbons and total appear at once.",
    props: [
      {
        name: "inputs",
        type: "{ label: string; value: number; color?: string }[]",
        required: true,
        description: "What flows in on the left. Their sum is the total in the center.",
      },
      {
        name: "outputs",
        type: "{ label: string; value: number; color?: string }[]",
        required: true,
        description: "Where it goes on the right. Colors carry on through the palette after the inputs.",
      },
      labelProp,
      {
        name: "totalLabel",
        type: "string",
        default: '"Total"',
        description: "The caption above the total in the center.",
      },
      formatProp,
      {
        name: "height",
        type: "number",
        default: "300",
        range: [160, 400, 20],
        description: "Height in pixels. The width fills the parent, with room for labels on both sides.",
      },
      classNameProp,
    ],
    usage: `import { FlowHub } from "@/components/ui/pixel/flow-hub"

export function Demo() {
  return (
    <FlowHub
      label="Sales by source and destination"
      totalLabel="Total sales"
      inputs={[
        { label: "Business", value: 22987 },
        { label: "Finance", value: 12657 },
      ]}
      outputs={[
        { label: "Investments", value: 26644 },
        { label: "Startups", value: 9000 },
      ]}
    />
  )
}`,
  }),
  chart("gantt-chart", {
    name: "Gantt Chart",
    category: "progress",
    description: "Rounded timeline bars that fill with each task's progress and tick when done.",
    interaction:
      "The bars stretch out along the timeline one after another. Each one fills from inside as far as its task has got; a finished task turns solid with a tick. Hover a bar, or tab in and use the arrow keys, and a soft tooltip reads its time and progress. A hidden table carries every task for screen readers. Honors prefers-reduced-motion: the bars appear at once.",
    props: [
      {
        name: "tasks",
        type: "{ label: string; start: number; end: number; progress?: number; color?: string }[]",
        required: true,
        description: "Bars on the timeline. Progress runs from 0 to 1. Tasks with the same label share a row and a color.",
      },
      labelProp,
      {
        name: "formatTime",
        type: "(value: number) => string",
        default: "compact",
        description: "Formats the times along the top and in the tooltip, such as hours into 2 PM.",
      },
      {
        name: "rowHeight",
        type: "number",
        default: "40",
        range: [24, 64, 4],
        description: "Height of each row in pixels.",
      },
      classNameProp,
    ],
    usage: `import { GanttChart } from "@/components/ui/pixel/gantt-chart"

const tasks = [
  { label: "Research", start: 8, end: 10.5, progress: 1 },
  { label: "Design", start: 9.5, end: 13, progress: 0.6 },
  { label: "Build", start: 12, end: 17, progress: 0.25 },
]

const hour = (h: number) => (h % 12 || 12) + (h < 12 ? " AM" : " PM")

export function Demo() {
  return <GanttChart label="Today's plan" tasks={tasks} formatTime={hour} />
}`,
  }),
  chart("rose-chart", {
    name: "Rose Chart",
    category: "composition",
    description: "Soft rounded petals around a center, each grown to the size of its value.",
    interaction:
      "The petals bloom outward one after another over faintly hatched outlines of their full size. Hover a petal or its row, or tab in and use the arrow keys, and the others fade back. A petal's area, not its length, matches its value. A hidden table carries every value for screen readers. Honors prefers-reduced-motion: the petals appear at once.",
    props: [
      {
        name: "data",
        type: "{ label: string; value: number; color?: string }[]",
        required: true,
        description: "One petal per entry, clockwise from the top. Colors follow the chart palette and repeat after five.",
      },
      labelProp,
      formatProp,
      classNameProp,
    ],
    usage: `import { RoseChart } from "@/components/ui/pixel/rose-chart"

const data = [
  { label: "Happy", value: 12 },
  { label: "Calm", value: 7 },
  { label: "Excited", value: 10 },
  { label: "Tired", value: 4 },
]

export function Demo() {
  return <RoseChart label="How the release felt" data={data} />
}`,
  }),
  chart("radial-bar-chart", {
    name: "Radial Bar Chart",
    category: "trends",
    description: "Rounded bars that radiate around a ring, made for cycles like hours or months.",
    interaction:
      "The bars grow outward one after another, clockwise from the top, over faint tracks; taller bars are brighter. Hover a bar, or tab in and use the arrow keys, and the center shows its label and value in place of the total. A hidden table carries every value for screen readers. Honors prefers-reduced-motion: the bars appear at once.",
    props: [
      {
        name: "data",
        type: "Record<string, string | number>[]",
        required: true,
        description: "One object per bar, clockwise from the top.",
      },
      {
        name: "index",
        type: "string",
        required: true,
        description: "The key in each object that names the bar.",
      },
      {
        name: "value",
        type: "string",
        required: true,
        description: "The key in each object that holds the bar's value.",
      },
      labelProp,
      formatProp,
      {
        name: "color",
        type: "string",
        default: '"var(--brand)"',
        description: "Any CSS color for the bars.",
      },
      {
        name: "totalLabel",
        type: "string",
        default: '"Total"',
        description: "The caption above the total in the center.",
      },
      classNameProp,
    ],
    usage: `import { RadialBarChart } from "@/components/ui/pixel/radial-bar-chart"

const data = Array.from({ length: 24 }, (_, hour) => ({
  hour: hour + ":00",
  orders: Math.round(20 + 15 * Math.sin((hour - 6) / 3.8)),
}))

export function Demo() {
  return <RadialBarChart label="Orders by hour" data={data} index="hour" value="orders" totalLabel="Orders" />
}`,
  }),
  chart("range-chart", {
    name: "Range Chart",
    category: "trends",
    description: "Floating capsules that span each period's low to its high.",
    interaction: `Each capsule opens out from its middle to its full span, one after another. ${cartesianInteraction("each low and high")}`,
    props: [
      {
        name: "data",
        type: "Record<string, string | number>[]",
        required: true,
        description: "One object per period along the x axis.",
      },
      {
        name: "index",
        type: "string",
        required: true,
        description: "The key in each object that labels the x axis.",
      },
      {
        name: "low",
        type: "string",
        required: true,
        description: "The key that holds the bottom of each span.",
      },
      {
        name: "high",
        type: "string",
        required: true,
        description: "The key that holds the top of each span.",
      },
      {
        name: "lowLabel",
        type: "string",
        default: '"Low"',
        description: "Names the bottom value in the tooltip.",
      },
      {
        name: "highLabel",
        type: "string",
        default: '"High"',
        description: "Names the top value in the tooltip.",
      },
      labelProp,
      {
        name: "height",
        type: "number",
        default: "240",
        range: [160, 400, 20],
        description: "Height in pixels. The width fills the parent.",
      },
      formatProp,
      {
        name: "color",
        type: "string",
        default: '"var(--brand)"',
        description: "Any CSS color for the capsules.",
      },
      classNameProp,
    ],
    usage: `import { RangeChart } from "@/components/ui/pixel/range-chart"

const data = [
  { day: "Mon", min: 120, max: 210 },
  { day: "Tue", min: 140, max: 260 },
  { day: "Wed", min: 90, max: 180 },
]

export function Demo() {
  return <RangeChart label="Daily active range" data={data} index="day" low="min" high="max" />
}`,
  }),
  chart("threshold-chart", {
    name: "Threshold Chart",
    category: "trends",
    description: "Bars with a draggable alert line that marks every period crossing it.",
    interaction: `Drag the dashed line up or down, or tab to it and use the arrow keys; it snaps to round steps. The part of each bar past the line turns red and the count above updates as you go. ${cartesianInteraction("each value")}`,
    props: [
      {
        name: "data",
        type: "Record<string, string | number>[]",
        required: true,
        description: "One object per period along the x axis.",
      },
      {
        name: "index",
        type: "string",
        required: true,
        description: "The key in each object that labels the x axis.",
      },
      {
        name: "value",
        type: "string",
        required: true,
        description: "The key that holds each bar's value.",
      },
      {
        name: "valueLabel",
        type: "string",
        description: "Names the value in the tooltip. Defaults to the key.",
      },
      {
        name: "threshold",
        type: "number",
        description: "The line's value, when you control it.",
      },
      {
        name: "defaultThreshold",
        type: "number",
        description: "Where the line starts when uncontrolled. Defaults to 70% of the highest bar.",
      },
      {
        name: "onThresholdChange",
        type: "(threshold: number) => void",
        description: "Called each time the line lands on a new step.",
      },
      {
        name: "direction",
        type: '"above" | "below"',
        default: '"above"',
        description: "Whether bars over the line or under it count.",
      },
      {
        name: "step",
        type: "number",
        description: "What the line snaps to. Defaults to about a fortieth of the scale, rounded.",
      },
      {
        name: "caption",
        type: "string",
        description: "The words after the count. Defaults to \"over the line\" or \"under the line\".",
      },
      labelProp,
      {
        name: "height",
        type: "number",
        default: "240",
        range: [160, 400, 20],
        description: "Height in pixels. The width fills the parent.",
      },
      formatProp,
      {
        name: "color",
        type: "string",
        default: '"var(--brand)"',
        description: "Any CSS color for the bars below the line.",
      },
      classNameProp,
    ],
    usage: `import { ThresholdChart } from "@/components/ui/pixel/threshold-chart"

const data = [
  { day: "Mon", p95: 180 },
  { day: "Tue", p95: 320 },
  { day: "Wed", p95: 210 },
]

export function Demo() {
  return <ThresholdChart label="p95 latency" data={data} index="day" value="p95" defaultThreshold={250} />
}`,
  }),
  chart("spending-ring", {
    name: "Spending Ring",
    category: "composition",
    description: "A ring of thick tiles showing where the money went, where each category opens into a ring of its own parts.",
    interaction:
      "Each category is a thick tile with its amount written on it. Hover a tile, or tab in and use the arrow keys, and it slides out while the others fade back; the center shows its amount and share. Click a category, or press Enter, and it blooms open into its parts until it fills the ring. Click All or press Escape to fold it home. The overspent end of a tile is hatched in red and the center says how far over it went. A hidden table carries every value for screen readers. Honors prefers-reduced-motion: categories open at once.",
    props: [
      {
        name: "data",
        type: "{ label: string; value: number; budget?: number; color?: string; children?: { label: string; value: number; budget?: number; color?: string }[] }[]",
        required: true,
        description: "One tile per category, clockwise from the top. A category with children opens into them; parts without a color take shades of their category.",
      },
      labelProp,
      formatProp,
      {
        name: "thickness",
        type: "number",
        default: "34",
        range: [12, 60, 2],
        description: "Width of the ring in chart units, out of a 200 unit square.",
      },
      {
        name: "totalLabel",
        type: "string",
        default: '"Spent"',
        description: "The caption above the total in the center.",
      },
      classNameProp,
    ],
    usage: `import { SpendingRing } from "@/components/ui/pixel/spending-ring"

const data = [
  {
    label: "Food",
    value: 640,
    budget: 600,
    children: [
      { label: "Groceries", value: 380 },
      { label: "Dining", value: 190 },
      { label: "Coffee", value: 70 },
    ],
  },
  { label: "Rent", value: 1400 },
  { label: "Transport", value: 220 },
]

const usd = (n: number) => "$" + n.toLocaleString("en-US")

export function Demo() {
  return <SpendingRing label="Spent in October" data={data} format={usd} />
}`,
  }),
  chart("lens-bars", {
    name: "Lens Bars",
    category: "trends",
    description: "A year of days as thin bars, with a lens that widens the ones under the pointer.",
    interaction:
      "The bars grow up from the baseline, left to right. Move across the chart and the days under the pointer spread apart to 16px wide while the rest squeeze aside and dim, so any single day is easy to land on; a soft tooltip reads its date and value. Tab in and use the arrow keys to walk day by day, Escape lets go. A hidden table carries every day for screen readers. Honors prefers-reduced-motion: the bars appear at once and the lens snaps instead of easing.",
    props: [
      {
        name: "data",
        type: "{ date: string; value: number }[]",
        required: true,
        description: "One entry per day in order, with an ISO date like 2026-03-04. The first of each month gets a label.",
      },
      labelProp,
      {
        name: "height",
        type: "number",
        default: "200",
        range: [160, 400, 20],
        description: "Height of the bars in pixels. The width fills the parent.",
      },
      formatProp,
      {
        name: "color",
        type: "string",
        default: '"var(--brand)"',
        description: "Any CSS color for the bars.",
      },
      classNameProp,
    ],
    usage: `import { LensBars } from "@/components/ui/pixel/lens-bars"

const data = Array.from({ length: 365 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 0, 1) + i * 86_400_000).toISOString().slice(0, 10),
  value: Math.round(80 + Math.sin(i / 20) * 30),
}))

export function Demo() {
  return <LensBars label="Signups" data={data} />
}`,
  }),
  chart("tick-tape", {
    name: "Tick Tape",
    category: "trends",
    description: "A live tape of events, one thin line each, as tall as its value.",
    interaction:
      "Each event rises in at the right edge and drifts left, bright when it lands and fading as it ages; errors are red and stay lit longer. Above the tape, events per second, p95 and the error share over the last 30 seconds update once a second, and a dashed line on the tape marks the p95. Point at the tape to hold it still and read the event under the pointer; let go and it catches up smoothly. The Live pill pauses and resumes it. Honors prefers-reduced-motion: the tape steps once a second instead of gliding.",
    props: [
      {
        name: "ref",
        type: "Ref<{ push: (event: TickTapeEvent | TickTapeEvent[]) => void; clear: () => void }>",
        description: "Push events from your own stream, one or many at a time. An event is { value, error?, label?, time? }; time defaults to now.",
      },
      labelProp,
      {
        name: "seconds",
        type: "number",
        default: "12",
        range: [4, 30, 1],
        description: "How many seconds of events the tape shows.",
      },
      {
        name: "height",
        type: "number",
        default: "140",
        range: [80, 240, 10],
        description: "Height of the tape in pixels. The width fills the parent.",
      },
      {
        name: "format",
        type: "(value: number) => string",
        default: "milliseconds",
        description: "Formats the p95 figure and the readout. Defaults to whole milliseconds like 240 ms.",
      },
      {
        name: "color",
        type: "string",
        default: '"var(--brand)"',
        description: "Any CSS color for events that are not errors.",
      },
      classNameProp,
    ],
    usage: `import { useEffect, useRef } from "react"
import { TickTape, type TickTapeHandle } from "@/components/ui/pixel/tick-tape"

export function Demo() {
  const tape = useRef<TickTapeHandle>(null)

  useEffect(() => {
    const timer = setInterval(() => {
      tape.current?.push({ value: 40 + Math.random() * 300, label: "GET /orders" })
    }, 150)
    return () => clearInterval(timer)
  }, [])

  return <TickTape ref={tape} label="Requests" />
}`,
  }),
  chart("capsule-stack-chart", {
    name: "Capsule Stack Chart",
    category: "comparison",
    description: "Soft capsules stacked in each column, with a hatched cap for what is left of the whole.",
    interaction: `Each column builds up from the bottom as separate rounded capsules in soft tints, one column after another, and a faint hatched cap fills the space left to the top. Hover a column, or tab in and use the arrow keys, and each capsule shows its value in a small dark pill. A hidden table carries every value for screen readers. Honors prefers-reduced-motion: the columns appear at once.`,
    props: [
      ...cartesianProps.map((prop) => (prop.name === "format" ? { ...prop, default: "percent", description: "Formats each value in its pill and the table. Defaults to whole percents." } : prop)),
      {
        name: "max",
        type: "number",
        default: "100",
        description: "The amount a full column stands for. The hatched cap fills the gap between a column's sum and this.",
      },
      classNameProp,
    ],
    usage: `import { CapsuleStackChart } from "@/components/ui/pixel/capsule-stack-chart"

const data = [
  { day: "27 Jun", focus: 32, meetings: 40 },
  { day: "28 Jun", focus: 25, meetings: 38 },
  { day: "29 Jun", focus: 34, meetings: 41 },
]

export function Demo() {
  return (
    <CapsuleStackChart
      label="Share of the workday"
      data={data}
      index="day"
      series={[
        { key: "focus", label: "Focus" },
        { key: "meetings", label: "Meetings", color: "var(--chart-4)" },
      ]}
    />
  )
}`,
  }),
];
