"use client";

import { useState, type ComponentType, type ReactNode } from "react";
import {
  ALargeSmall,
  Archive,
  ArrowRight,
  ArrowUp,
  BadgeCheck,
  Bell,
  Bold,
  Braces,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  FlaskConical,
  Hammer,
  Hourglass,
  Image as ImageIcon,
  Italic,
  Lightbulb,
  Link,
  List,
  ListChecks,
  ListOrdered,
  Maximize2,
  MessageCircle,
  MessageCirclePlus,
  Minus,
  Palette,
  Pencil,
  Plus,
  Reply,
  Rocket,
  Share,
  SmilePlus,
  Sparkles,
  Table,
  TextCursorInput,
  Trash2,
  Underline,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Disclosure } from "@/components/ui/disclosure";
import { IconTile } from "@/components/ui/icon-tile";
import { HaloText, HALO_PALETTES } from "@/components/ui/halo-text";
import { SearchField } from "@/components/ui/search-field";
import { FileCard } from "@/components/ui/file-card";
import { ListItem } from "@/components/ui/list-item";
import { ChatBubble } from "@/components/ui/chat-bubble";
import { MessageInput, type MessageInputImage, type MessageInputVoice } from "@/components/ui/message-input";
import { Emoji } from "@/components/ui/emoji";
import { ReactionPicker } from "@/components/ui/reaction-picker";
import { EmojiPicker } from "@/components/ui/emoji-picker";
import { VoicePlayer } from "@/components/ui/voice-player";
import { LinkPreview } from "@/components/ui/link-preview";
import { ShimmerText } from "@/components/ui/shimmer-text";
import { TypingIndicator } from "@/components/ui/typing-indicator";
import { NavItem } from "@/components/ui/nav-item";
import { MonthCalendar } from "@/components/ui/month-calendar";
import { Button, type ButtonStatus } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { RadioGroup } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { Tooltip } from "@/components/ui/tooltip";
import { Popover } from "@/components/ui/popover";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { demoVoice } from "@/lib/demo-voice";
import { usePreviewControl, usePreviewValues } from "@/components/preview/PreviewControls";
import { propChoices, propFallback, propValue, registryComponent } from "@/lib/components";
import { Avatar, AvatarGroup, type AvatarProps, type AvatarStatus } from "@/components/ui/avatar";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Toolbar, ToolbarButton, ToolbarInput, ToolbarSeparator } from "@/components/ui/toolbar";
import { ProviderButton } from "@/components/ui/provider-button";
import { ResendTimer } from "@/components/ui/resend-timer";
import { Caption, CaptionLink } from "@/components/ui/caption";
import { MailSent } from "@/components/ui/mail-sent";
import { EmptyMailbox } from "@/components/ui/empty-mailbox";
import { EmptyCalendar } from "@/components/ui/empty-calendar";
import { LittleWorld, type LittleWorldProps, type LittleWorldScene, type LittleWorldTheme } from "@/components/ui/little-world";
import { Packer } from "@/components/ui/packer";
import { Carrier } from "@/components/ui/carrier";
import { HeartLike, type HeartLikeVariant } from "@/components/ui/heart-like";
import { AnimatePresence, motion } from "motion/react";

function ButtonDemo() {
  const [status, setStatus] = useState<ButtonStatus>("idle");
  const [fail, setFail] = useState<ButtonStatus>("idle");

  const run = (set: (s: ButtonStatus) => void, end: ButtonStatus) => {
    set("loading");
    setTimeout(() => set(end), 1400);
    setTimeout(() => set("idle"), 2800);
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex items-center gap-3">
        <Button status={status} onClick={() => run(setStatus, "success")}>
          Publish site <ArrowRight />
        </Button>
        <Button variant="secondary" status={fail} onClick={() => run(setFail, "error")}>
          Retry payment
        </Button>
      </div>
      <div className="flex items-center gap-3">
        <Button size="sm" variant="ghost">
          Skip
        </Button>
        <Button size="sm" variant="secondary">
          Cancel
        </Button>
        <Button size="icon" variant="secondary" aria-label="Add">
          <Plus />
        </Button>
      </div>
    </div>
  );
}

function InputDemo() {
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  const invalid = tried && !/^\S+@\S+\.\S+$/.test(email);

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setTried(true);
      }}
      className="flex w-full max-w-sm flex-col gap-3"
    >
      <Input label="Full name" autoComplete="name" />
      <Input
        label="Email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={invalid ? "That email looks incomplete." : undefined}
      />
      <Button type="submit" className="self-end">
        Continue
      </Button>
    </form>
  );
}

function TextareaDemo() {
  return (
    <Textarea
      className="max-w-sm"
      maxLength={80}
      defaultValue="Ship the squircle cards on Friday, then"
      placeholder="What should we build next?"
      aria-label="Feedback"
    />
  );
}

function CheckboxDemo() {
  const [items, setItems] = useState([true, false, false]);
  const labels = ["Squircle corners", "Spring motion", "Dark mode"];
  const all = items.every(Boolean);
  const some = items.some(Boolean);

  return (
    <div className="flex flex-col gap-3 text-sm font-medium">
      <label className="flex cursor-pointer items-center gap-3">
        <Checkbox
          checked={all ? true : some ? "indeterminate" : false}
          onCheckedChange={(next) => setItems(items.map(() => next))}
        />
        Everything
      </label>
      {labels.map((label, index) => (
        <label key={label} className="ml-8 flex cursor-pointer items-center gap-3 text-foreground/70">
          <Checkbox
            checked={items[index]}
            onCheckedChange={(next) => setItems(items.map((value, i) => (i === index ? next : value)))}
          />
          {label}
        </label>
      ))}
    </div>
  );
}

function SwitchDemo() {
  const rows = [
    ["Notifications", true],
    ["Sync over cellular", false],
    ["Reduce transparency", false],
  ] as const;

  return (
    <div className="flex w-full max-w-xs flex-col gap-4 text-sm font-medium">
      {rows.map(([label, on]) => (
        <label key={label} className="flex cursor-pointer items-center justify-between gap-6">
          {label}
          <Switch defaultChecked={on} />
        </label>
      ))}
    </div>
  );
}

function RadioGroupDemo() {
  return (
    <RadioGroup
      aria-label="Delivery"
      defaultValue="standard"
      className="w-full max-w-xs"
      options={[
        { value: "standard", label: "Standard", description: "Four to six days, free" },
        { value: "express", label: "Express", description: "Next day, $12" },
        { value: "pickup", label: "Pick up", description: "Not offered in your area", disabled: true },
      ]}
    />
  );
}

function SliderDemo() {
  const [warmth, setWarmth] = useState(62);

  return (
    <div className="flex w-full max-w-sm flex-col gap-10 pt-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1 text-sm font-medium">
          <span>Warmth</span>
          <span className="font-mono text-xs text-foreground/50 tabular-nums">{warmth}%</span>
        </div>
        <Slider aria-label="Warmth" value={warmth} onValueChange={setWarmth} formatValue={(v) => `${v}%`} />
      </div>
      <Slider aria-label="Tempo" min={60} max={180} defaultValue={120} ticks={28} formatValue={(v) => `${v} bpm`} />
    </div>
  );
}

function SelectDemo() {
  return (
    <Select
      aria-label="Time zone"
      placeholder="Time zone"
      defaultValue="lisbon"
      options={[
        { value: "honolulu", label: "Honolulu" },
        { value: "denver", label: "Denver" },
        { value: "lisbon", label: "Lisbon" },
        { value: "nairobi", label: "Nairobi" },
        { value: "kathmandu", label: "Kathmandu" },
        { value: "auckland", label: "Auckland", disabled: true },
      ]}
    />
  );
}

function TabsDemo() {
  const panel = (title: string, body: string) => (
    <div className="flex flex-col gap-1 px-1">
      <p className="text-sm font-semibold">{title}</p>
      <p className="text-sm text-foreground/55">{body}</p>
    </div>
  );

  return (
    <Tabs
      aria-label="Project"
      className="max-w-sm"
      items={[
        { value: "overview", label: "Overview", content: panel("Overview", "Three deploys today, all green.") },
        { value: "activity", label: "Activity", content: panel("Activity", "Mira merged the onboarding branch.") },
        { value: "settings", label: "Settings", content: panel("Settings", "Preview links expire after a week.") },
      ]}
    />
  );
}

function TooltipDemo() {
  return (
    <div className="flex items-center gap-3">
      <Tooltip content="Bold">
        <Button size="icon" variant="secondary" aria-label="Bold">
          <span className="font-bold">B</span>
        </Button>
      </Tooltip>
      <Tooltip content="Italic" side="bottom">
        <Button size="icon" variant="secondary" aria-label="Italic">
          <span className="font-serif text-lg italic">i</span>
        </Button>
      </Tooltip>
      <Tooltip content="Publish to the web" side="right">
        <Button>Publish</Button>
      </Tooltip>
    </div>
  );
}

function PopoverDemo() {
  return (
    <Popover aria-label="Rename" trigger={<Button variant="secondary">Rename file</Button>}>
      <form onSubmit={(event) => event.preventDefault()} className="flex flex-col gap-3">
        <p className="font-semibold">Rename</p>
        <Input label="File name" defaultValue="moodboard-final-v2.fig" />
        <Button size="sm" type="submit" className="self-end">
          Save
        </Button>
      </form>
    </Popover>
  );
}

function DialogDemo() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title="Delete this project?"
      description="Its pages, deploys and preview links go with it. This cannot be undone."
      trigger={<Button variant="destructive">Delete project</Button>}
    >
      <div className="mt-2 flex justify-end gap-2">
        <Button variant="secondary" onClick={() => setOpen(false)}>
          Keep it
        </Button>
        <Button variant="destructive" onClick={() => setOpen(false)}>
          Delete
        </Button>
      </div>
    </Dialog>
  );
}

function DropdownMenuDemo() {
  return (
    <DropdownMenu
      trigger={
        <Button variant="secondary">
          Actions <ChevronDown />
        </Button>
      }
      items={[
        { label: "Duplicate", icon: <Copy />, shortcut: "⌘D" },
        { label: "Share", icon: <Share />, shortcut: "⌘S" },
        { label: "Archive", icon: <Archive />, disabled: true },
        "separator",
        { label: "Delete", icon: <Trash2 />, destructive: true },
      ]}
    />
  );
}

const DEPLOY = [
  { label: "Queued", icon: <Clock /> },
  { label: "Building", icon: <Hammer /> },
  { label: "Checks pending", icon: <Hourglass /> },
  { label: "Live", icon: <Rocket /> },
];

function BadgeDemo() {
  const [count, setCount] = useState(18);
  const [stage, setStage] = useState(0);
  const [tone] = usePreviewControl("tone", "neutral");
  const [variant] = usePreviewControl("variant", "soft");
  const [size] = usePreviewControl("size", "md");
  const [icon] = usePreviewControl("icon", "show");

  const look = {
    tone: tone as BadgeProps["tone"],
    variant: variant as BadgeProps["variant"],
    size: size as BadgeProps["size"],
  };
  const iconed = (node: ReactNode) => (icon === "show" ? node : undefined);

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Badge {...look} icon={iconed(DEPLOY[stage].icon)}>
          {DEPLOY[stage].label}
        </Badge>
        <Badge {...look} icon={iconed(<Bell />)}>
          {count}
        </Badge>
        <Badge {...look} icon={iconed(<Sparkles />)}>
          New
        </Badge>
        <Badge {...look} icon={iconed(<FlaskConical />)}>
          Beta
        </Badge>
        <Badge {...look} icon={iconed(<BadgeCheck />)}>
          Verified
        </Badge>
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" onClick={() => setStage((s) => (s + 1) % DEPLOY.length)}>
          Next stage
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setCount((c) => c + 7)}>
          New messages
        </Button>
      </div>
    </div>
  );
}

const PEOPLE = [
  { name: "Lena Fox", photo: "1494790108377-be9c29b29330" },
  { name: "Kai Moreno", photo: "1507003211169-0a1dd7228f2d" },
  { name: "Priya Shah", photo: "1438761681033-6461ffad8d80" },
  { name: "Sade Bello" },
  { name: "Mateo Ruiz", photo: "1500648767791-00dcc994a43e" },
  { name: "Zoe Park", photo: "1534528741775-53994a69daeb" },
  { name: "Ravi Nair", photo: "1506794778202-cad84cf45f1d" },
  { name: "Iris Novak", photo: "1544005313-94ddf0286df2" },
];
const AVATAR_PX = { sm: 32, md: 44, lg: 64, xl: 88 };

const portrait = (id: string, px: number) =>
  `https://images.unsplash.com/photo-${id}?w=${px}&h=${px}&fit=crop&crop=faces&auto=format&q=75`;

function AvatarDemo() {
  const [statuses, setStatuses] = useState<AvatarStatus[]>(["online", "away", "busy", "offline"]);
  const [shape] = usePreviewControl("shape", "squircle");
  const [size] = usePreviewControl("size", "lg");
  const [status] = usePreviewControl("status", "show");
  const [ring] = usePreviewControl("ring", "hide");
  const px = AVATAR_PX[size as keyof typeof AVATAR_PX] ?? 64;
  const look = { shape: shape as AvatarProps["shape"], size: size as AvatarProps["size"] };
  const photo = (id?: string) => id && { src: portrait(id, px), srcSet: `${portrait(id, px)} 1x, ${portrait(id, px * 2)} 2x` };

  return (
    <div className="flex flex-col items-center gap-8">
      <div className="flex flex-wrap items-end justify-center gap-x-12 gap-y-10">
        {PEOPLE.slice(0, 4).map((person, i) => (
          <Avatar
            key={person.name}
            name={person.name}
            {...photo(person.photo)}
            {...look}
            ring={ring === "show" && i === 0}
            status={status === "show" ? statuses[i] : undefined}
            onStatusChange={(next) => setStatuses((all) => all.map((value, at) => (at === i ? next : value)))}
          />
        ))}
      </div>
      <AvatarGroup max={4} {...look}>
        {PEOPLE.map((person) => (
          <Avatar key={person.name} name={person.name} {...photo(person.photo)} />
        ))}
      </AvatarGroup>
    </div>
  );
}

function CardDemo() {
  return (
    <Card spotlight className="w-full max-w-sm bg-background shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_32px_-12px_rgba(0,0,0,0.12)]">
      <div className="flex items-center justify-between">
        <CardTitle>Weekly digest</CardTitle>
        <Badge tone="brand">Beta</Badge>
      </div>
      <CardDescription>A short summary of what changed across your projects, every Monday morning.</CardDescription>
      <Button size="sm" variant="secondary" className="self-start">
        Turn on
      </Button>
    </Card>
  );
}

function SeparatorDemo() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-4 text-sm">
      <div className="flex flex-col gap-1">
        <p className="font-semibold">Pixel UI</p>
        <p className="text-foreground/55">Small parts, carefully made.</p>
      </div>
      <Separator label="or" />
      <div className="flex h-5 items-center gap-4 font-medium text-foreground/70">
        Docs
        <Separator orientation="vertical" />
        Primitives
        <Separator orientation="vertical" />
        Blog
      </div>
    </div>
  );
}

function ProviderButtonDemo() {
  return (
    <div className="grid w-full max-w-xs grid-cols-2 gap-2">
      <ProviderButton provider="google" />
      <ProviderButton provider="github" />
      <ProviderButton provider="gmail">Open Gmail</ProviderButton>
      <ProviderButton provider="outlook">Open Outlook</ProviderButton>
    </div>
  );
}

function ResendTimerDemo() {
  return (
    <div className="flex flex-col items-center gap-1">
      <p className="text-sm font-semibold">Check your inbox</p>
      <ResendTimer seconds={10} />
    </div>
  );
}

function CaptionDemo() {
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-4 text-center">
      <Caption>
        We sent a sign in link to <strong>maya@gmail.com</strong>
      </Caption>
      <Caption size="xs">
        By continuing, you agree to the <CaptionLink href="#">Terms</CaptionLink> and <CaptionLink href="#">Privacy Policy</CaptionLink>.
      </Caption>
    </div>
  );
}

function EmptyCalendarDemo() {
  const [checked, setChecked] = useState(0);

  return (
    <div className="flex flex-col items-center gap-5">
      <EmptyCalendar key={checked} className="size-24" />
      <Button size="sm" variant="secondary" onClick={() => setChecked((n) => n + 1)}>
        Check again
      </Button>
    </div>
  );
}

function EmptyMailboxDemo() {
  const [checked, setChecked] = useState(0);

  return (
    <div className="flex flex-col items-center gap-5">
      <EmptyMailbox key={checked} className="size-24" />
      <Button size="sm" variant="secondary" onClick={() => setChecked((n) => n + 1)}>
        Check again
      </Button>
    </div>
  );
}

function MailSentDemo() {
  const [sent, setSent] = useState(0);

  return (
    <div className="flex flex-col items-center gap-5">
      <MailSent key={sent} className="size-24" />
      <Button size="sm" variant="secondary" onClick={() => setSent((n) => n + 1)}>
        Send again
      </Button>
    </div>
  );
}

function ProgressDemo() {
  const [value, setValue] = useState(32);

  return (
    <div className="flex w-full max-w-xs flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex justify-between text-sm font-medium">
          <span>Uploading</span>
          <span className="font-mono text-xs text-foreground/50 tabular-nums">{value}%</span>
        </div>
        <Progress value={value} aria-label="Upload" />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Preparing</span>
        <Progress aria-label="Preparing" />
      </div>
      <Button size="sm" variant="secondary" className="self-start" onClick={() => setValue((v) => (v >= 100 ? 0 : Math.min(v + 23, 100)))}>
        Step
      </Button>
    </div>
  );
}

const FIND_TEXT =
  "A toolbar holds actions. This toolbar glides; that toolbar toggles. Every toolbar is one tab stop, each toolbar reads arrows, and a toolbar can stand upright. Toolbar.";

function FindBar() {
  const [query, setQuery] = useState("toolbar");
  const [index, setIndex] = useState(1);
  const [dir, setDir] = useState(1);
  const total = query.trim() ? FIND_TEXT.toLowerCase().split(query.trim().toLowerCase()).length - 1 : 0;
  const step = (by: number) => {
    if (!total) return;
    setDir(by);
    setIndex((i) => (i + by + total) % total);
  };

  return (
    <Toolbar aria-label="Find in page" className="min-w-0 flex-1 basis-72">
      <ToolbarInput
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIndex(0);
        }}
        onKeyDown={(event) => event.key === "Enter" && step(event.shiftKey ? -1 : 1)}
        aria-label="Find"
        placeholder="Find"
      />
      <span className="flex shrink-0 overflow-hidden px-1.5 text-[15px] text-foreground/45 tabular-nums" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.span
            key={total ? index : "none"}
            custom={dir}
            variants={{ from: (d: number) => ({ y: `${d * 100}%`, opacity: 0 }), to: { y: 0, opacity: 1 }, out: (d: number) => ({ y: `${d * -100}%`, opacity: 0 }) }}
            initial="from"
            animate="to"
            exit="out"
            transition={{ type: "spring", stiffness: 520, damping: 36 }}
          >
            {total ? index + 1 : 0}
          </motion.span>
        </AnimatePresence>
        /{total}
      </span>
      <ToolbarButton icon={<ChevronUp />} tooltip="Previous" disabled={!total} onClick={() => step(-1)} />
      <ToolbarButton icon={<ChevronDown />} tooltip="Next" disabled={!total} onClick={() => step(1)} />
      <ToolbarButton icon={<X />} tooltip="Clear" onClick={() => setQuery("")} />
    </Toolbar>
  );
}

function CommentBar() {
  const [text, setText] = useState("");

  return (
    <Toolbar aria-label="New comment" className="min-w-0 flex-1 basis-72">
      <MessageCirclePlus aria-hidden className="ml-2 text-foreground/75" />
      <ToolbarInput
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => event.key === "Enter" && setText("")}
        placeholder="Add a comment"
        aria-label="Comment"
      />
      <ToolbarButton
        icon={<ArrowUp />}
        aria-label="Send"
        disabled={!text.trim()}
        onClick={() => setText("")}
        className="rounded-full enabled:bg-brand enabled:text-brand-foreground"
      />
    </Toolbar>
  );
}

function ToolbarDemo() {
  const [marks, setMarks] = useState<Record<string, boolean>>({ bold: true });
  const toggle = (mark: string) => ({
    pressed: !!marks[mark],
    onPressedChange: (on: boolean) => setMarks((m) => ({ ...m, [mark]: on })),
  });

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <div className="flex flex-wrap items-start gap-3">
        <Toolbar aria-label="Insert">
          <ToolbarButton icon={<ImageIcon />} tooltip="Image" />
          <ToolbarButton icon={<Table />} tooltip="Table" />
          <ToolbarButton icon={<Plus />} tooltip="More" />
          <ToolbarSeparator />
          <ToolbarButton icon={<MessageCircle />}>Comment</ToolbarButton>
        </Toolbar>
        <Toolbar orientation="vertical" aria-label="Size">
          <ToolbarButton icon={<Plus />} tooltip="Larger" />
          <ToolbarSeparator />
          <ToolbarButton icon={<Minus />} tooltip="Smaller" />
        </Toolbar>
        <Toolbar orientation="vertical" aria-label="Zoom">
          <ToolbarButton icon={<ZoomIn />} tooltip="Zoom in" />
          <ToolbarSeparator />
          <ToolbarButton icon={<ZoomOut />} tooltip="Zoom out" />
          <ToolbarSeparator />
          <ToolbarButton icon={<Maximize2 />} tooltip="Fit" />
        </Toolbar>
      </div>
      <div className="flex flex-wrap gap-3">
        <CommentBar />
        <Toolbar aria-label="Annotate">
          <ToolbarButton icon={<Pencil />} tooltip="Draw" />
          <ToolbarSeparator />
          <ToolbarButton icon={<MessageCirclePlus />} tooltip="Comment" />
        </Toolbar>
      </div>
      <div className="flex flex-wrap gap-3">
        <FindBar />
        <Toolbar aria-label="Thread">
          <ToolbarButton>
            Reply <Reply />
          </ToolbarButton>
        </Toolbar>
      </div>
      <div className="flex flex-wrap gap-3">
        <Toolbar aria-label="Ask AI" collapse>
          <ToolbarButton icon={<TextCursorInput />}>Improve</ToolbarButton>
          <ToolbarButton icon={<Lightbulb />}>Explain</ToolbarButton>
        </Toolbar>
        <Toolbar aria-label="Selection" collapse>
          <ToolbarButton icon={<Pencil />}>Edit</ToolbarButton>
          <ToolbarSeparator />
          <ToolbarButton icon={<MessageCirclePlus />}>Comment</ToolbarButton>
        </Toolbar>
      </div>
      <Toolbar aria-label="Formatting" className="self-start">
        <ToolbarButton icon={<MessageCircle />} tooltip="Comment" className="max-sm:hidden" />
        <ToolbarButton icon={<SmilePlus />} tooltip="React" className="max-sm:hidden" />
        <ToolbarSeparator className="max-sm:hidden" />
        <DropdownMenu
          trigger={<ToolbarButton icon={<ALargeSmall />} caret aria-label="Text style" />}
          items={[{ label: "Text" }, { label: "Heading 1" }, { label: "Heading 2" }, { label: "Quote" }]}
        />
        <ToolbarSeparator />
        <ToolbarButton icon={<Bold />} tooltip="Bold" {...toggle("bold")} />
        <ToolbarButton icon={<Italic />} tooltip="Italic" {...toggle("italic")} />
        <ToolbarButton icon={<Underline />} tooltip="Underline" {...toggle("underline")} />
        <ToolbarButton icon={<Braces />} tooltip="Code" {...toggle("code")} />
        <span className="contents max-sm:hidden">
          <DropdownMenu
            trigger={<ToolbarButton icon={<Palette />} caret aria-label="Color" />}
            items={["Default", "Blue", "Green", "Red"].map((label) => ({ label }))}
          />
          <ToolbarSeparator />
          <DropdownMenu
            trigger={<ToolbarButton icon={<List />} caret aria-label="List" />}
            items={[
              { label: "Bulleted", icon: <List /> },
              { label: "Numbered", icon: <ListOrdered /> },
              { label: "Checklist", icon: <ListChecks /> },
            ]}
          />
        </span>
        <ToolbarSeparator />
        <ToolbarButton icon={<Link />} tooltip="Link" />
      </Toolbar>
    </div>
  );
}

function ToolbarCard() {
  return (
    <div className="flex flex-col items-center gap-3">
      <Toolbar aria-label="Insert">
        <ToolbarButton icon={<ImageIcon />} aria-label="Image" />
        <ToolbarButton icon={<Table />} aria-label="Table" />
        <ToolbarButton icon={<Plus />} aria-label="More" />
        <ToolbarSeparator />
        <ToolbarButton icon={<MessageCircle />}>Comment</ToolbarButton>
      </Toolbar>
      <Toolbar aria-label="Formatting">
        <ToolbarButton icon={<Bold />} aria-label="Bold" pressed />
        <ToolbarButton icon={<Italic />} aria-label="Italic" pressed={false} />
        <ToolbarButton icon={<Underline />} aria-label="Underline" pressed={false} />
        <ToolbarButton icon={<Braces />} aria-label="Code" pressed={false} />
        <ToolbarSeparator />
        <ToolbarButton icon={<Link />} aria-label="Link" />
      </Toolbar>
    </div>
  );
}

function SkeletonDemo() {
  const [loading, setLoading] = useState(true);

  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-6">
      <div className="flex w-full items-center gap-4" aria-busy={loading} aria-label="Profile">
        <Skeleton loading={loading} className="size-12 rounded-[38%]">
          <Avatar name="Mira Okafor" size="md" status="online" className="size-12" />
        </Skeleton>
        <div className="flex flex-1 flex-col gap-2.5">
          <Skeleton loading={loading} className="h-3.5 w-3/4">
            <p className="text-sm font-semibold">Mira Okafor</p>
          </Skeleton>
          <Skeleton loading={loading} className="h-3.5 w-1/2">
            <p className="text-xs text-foreground/50">Design engineer</p>
          </Skeleton>
        </div>
      </div>
      <Button size="sm" variant="secondary" onClick={() => setLoading((l) => !l)}>
        {loading ? "Load profile" : "Reset"}
      </Button>
    </div>
  );
}

function NavItemDemo() {
  return (
    <div className="flex w-56 flex-col gap-1">
      <NavItem icon={<Archive />} active>Inbox</NavItem>
      <NavItem icon={<ArrowUp />} trailing="12">Sent</NavItem>
      <NavItem icon={<Sparkles />} tone="brand" trailing="$12/month">Go Pro</NavItem>
    </div>
  );
}

function ListItemDemo() {
  const [open, setOpen] = useState(0);
  const mail = [
    { name: "Joseph Brown", subtitle: "Branding summary", preview: "Please take a look at this one.", meta: "2h", chips: ["Brief.pdf", "+2"] },
    { name: "Daisy Philips", subtitle: "Yoga workshop", preview: "Are you ready for today?", meta: "1h" },
  ];

  return (
    <div className="flex w-full max-w-sm flex-col">
      {mail.map((m, i) => (
        <ListItem key={m.name} {...m} selected={open === i} onClick={() => setOpen(i)} />
      ))}
    </div>
  );
}

function ChatBubbleDemo() {
  const [typing, setTyping] = useState(true);
  const [liked, setLiked] = useState(false);

  return (
    <div className="flex w-full max-w-xs flex-col gap-0.5">
      <ChatBubble from="them" group="first">Did you see the new deck?</ChatBubble>
      <ChatBubble from="them" group="last" time="9:41">The motion is unreal</ChatBubble>
      <ChatBubble from="me" time="9:42" status="read" reaction={liked ? "❤️" : undefined} onDoubleClick={() => setLiked((l) => !l)}>
        Shipping it tonight
      </ChatBubble>
      <ChatBubble from="them" typing={typing} time={typing ? undefined : "9:43"} onClick={() => setTyping((t) => !t)}>
        Can&apos;t wait 🎉
      </ChatBubble>
    </div>
  );
}

function EmojiPickerDemo() {
  const [picked, setPicked] = useState<string[]>([]);

  return (
    <div className="flex items-center gap-2 rounded-full bg-foreground/[0.05] py-1 pr-1 pl-4 text-sm">
      <span className="flex min-w-24 items-center gap-0.5 text-foreground/60">
        {picked.length ? picked.slice(-6).map((emoji, i) => <Emoji key={`${emoji}-${i}`} emoji={emoji} />) : "Pick a few"}
      </span>
      <EmojiPicker onSelect={(emoji) => setPicked((all) => [...all, emoji])} className="size-8" />
    </div>
  );
}

const NOTE_IN = demoVoice(14);
const NOTE_OUT = demoVoice(9, 2);

function VoicePlayerDemo() {
  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-[20px] rounded-bl-[6px] bg-foreground/[0.06] px-3 py-2 text-foreground [corner-shape:squircle]">
        <VoicePlayer {...NOTE_IN} unplayed />
      </div>
      <div className="self-end rounded-[20px] rounded-br-[6px] bg-brand px-3 py-2 text-brand-foreground [corner-shape:squircle]">
        <VoicePlayer {...NOTE_OUT} bars={28} className="w-48" />
      </div>
    </div>
  );
}

function LinkPreviewDemo() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-3">
      <LinkPreview
        url="https://www.nasa.gov/image-of-the-day/"
        title="Image of the Day"
        description="A new picture from the edge of the known universe, every single day."
        image="https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=640&q=80&auto=format"
      />
      <LinkPreview url="https://developer.mozilla.org/en-US/docs/Web/CSS/corner-shape" title="corner-shape" className="w-56" />
    </div>
  );
}

function ReactionPickerDemo() {
  const [picked, setPicked] = useState("❤️");

  return (
    <div className="flex items-center gap-2 rounded-full bg-foreground/[0.05] py-1 pr-1 pl-4 text-sm">
      <span className="text-foreground/60">Reacted with <Emoji emoji={picked} /></span>
      <ReactionPicker selected={picked} onSelect={setPicked} className="size-8" />
    </div>
  );
}

function MessageInputDemo() {
  const [sent, setSent] = useState<({ text: string; images: MessageInputImage[] } | MessageInputVoice)[]>([]);
  const [wave] = usePreviewControl("wave", "ribbon");

  return (
    <div className="flex w-full max-w-sm flex-col gap-0.5">
      {sent.slice(-3).map((item, i) => (
        <ChatBubble key={sent.length - 3 + i} from="me">
          {"blob" in item ? (
            <VoicePlayer src={item.src} duration={item.duration} waveform={item.waveform} className="w-48" />
          ) : (
            <>
              {item.images.length > 0 && (
                <span className="-mx-2.5 -mt-1 mb-1 flex gap-0.5 overflow-hidden rounded-[16px]">
                  {item.images.map((image) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={image.src} src={image.src} alt={image.file.name} className="h-24 min-w-0 flex-1 object-cover" />
                  ))}
                </span>
              )}
              {item.text}
            </>
          )}
        </ChatBubble>
      ))}
      <MessageInput className="mt-2" placeholder="Message Luna" attach wave={wave as "ribbon" | "glow"} onSend={(text, _, images) => setSent((all) => [...all, { text, images }])} onVoice={(note) => setSent((all) => [...all, note])} />
    </div>
  );
}

function FileCardDemo() {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      <FileCard name="Documents.pdf" size="2.8 MB" />
      <FileCard name="Reference.jpg" size="156 KB" />
    </div>
  );
}

function MonthCalendarDemo() {
  return <MonthCalendar year={2026} month={12} today={9} events={[{ day: 13, title: "Review" }, { day: 18, title: "Offsite" }]} className="max-w-md" />;
}

function SearchFieldDemo() {
  return <SearchField shortcut="⌘K" className="w-64" />;
}

function IconTileDemo() {
  return (
    <div className="flex gap-3">
      <IconTile label="Notifications" tone="violet" size="md"><Bell /></IconTile>
      <IconTile label="Share" tone="sky" size="md"><Share /></IconTile>
      <IconTile label="Ideas" tone="amber" size="md"><Lightbulb /></IconTile>
      <IconTile label="Add" size="md"><Plus /></IconTile>
    </div>
  );
}

function DisclosureDemo() {
  return (
    <div className="w-56">
      <Disclosure title="Folders">
        <p className="px-10 py-1 text-sm">Operations</p>
        <p className="px-10 py-1 text-sm">Design</p>
      </Disclosure>
    </div>
  );
}

function HaloTextDemo() {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      {(Object.keys(HALO_PALETTES) as (keyof typeof HALO_PALETTES)[]).map((palette) => (
        <HaloText key={palette} as="p" palette={palette} className="text-4xl font-semibold tracking-tight capitalize">
          {palette}
        </HaloText>
      ))}
    </div>
  );
}

function TypingIndicatorDemo() {
  return (
    <div className="flex flex-col items-center gap-6">
      <TypingIndicator className="text-3xl text-foreground/70" />
      <p className="text-sm text-foreground/50">
        Luna is typing <TypingIndicator />
      </p>
    </div>
  );
}

function ShimmerTextDemo() {
  const [color] = usePreviewControl("color", "currentColor");

  return (
    <div className="flex flex-col items-center gap-3 text-foreground">
      <ShimmerText color={color} className="text-2xl font-medium">Thinking…</ShimmerText>
      <ShimmerText color={color} className="text-sm">Searching the web</ShimmerText>
    </div>
  );
}

function HeartLikeDemo() {
  const [variant] = usePreviewControl("variant", "liquid");
  return <HeartLike key={variant} variant={variant as HeartLikeVariant} className="size-32" />;
}

function LittleWorldDemo({ scene }: { scene: LittleWorldScene }) {
  const [theme] = usePreviewControl("theme", "colour");
  const [title] = usePreviewControl("title", "");
  const [body] = usePreviewControl("body", "");
  const [button] = usePreviewControl("button", "");
  const [href] = usePreviewControl("href", "/");
  const [text] = usePreviewControl("text", "on");
  const [font] = usePreviewControl("font", "mono");
  const [labels] = usePreviewControl("labels", "on");
  const [drag] = usePreviewControl("drag", "on");
  const [speed] = usePreviewControl("speed", "1");
  const [turn] = usePreviewControl("turn", "0");
  const [tilt] = usePreviewControl("tilt", "0");
  const [zoom] = usePreviewControl("zoom", "1");
  return (
    <LittleWorld
      scene={scene}
      theme={theme as LittleWorldTheme}
      title={title || undefined}
      body={body || undefined}
      button={button || undefined}
      href={href}
      text={text === "on"}
      font={font as LittleWorldProps["font"]}
      labels={labels === "on"}
      drag={drag === "on"}
      speed={Number(speed)}
      turn={Number(turn)}
      tilt={Number(tilt)}
      zoom={Number(zoom)}
      className="max-w-3xl"
    />
  );
}

export const DEMOS: Record<string, ComponentType> = {
  button: ButtonDemo,
  input: InputDemo,
  "textarea": TextareaDemo,
  "checkbox": CheckboxDemo,
  "switch": SwitchDemo,
  "radio-group": RadioGroupDemo,
  "slider": SliderDemo,
  "select": SelectDemo,
  "tabs": TabsDemo,
  "tooltip": TooltipDemo,
  "popover": PopoverDemo,
  "dialog": DialogDemo,
  "dropdown-menu": DropdownMenuDemo,
  "badge": BadgeDemo,
  "avatar": AvatarDemo,
  "card": CardDemo,
  "separator": SeparatorDemo,
  "progress": ProgressDemo,
  "skeleton": SkeletonDemo,
  "toolbar": ToolbarDemo,
  "provider-button": ProviderButtonDemo,
  "heart-like": HeartLikeDemo,
  "resend-timer": ResendTimerDemo,
  "caption": CaptionDemo,
  "mail-sent": MailSentDemo,
  "empty-mailbox": EmptyMailboxDemo,
  "empty-calendar": EmptyCalendarDemo,
  "launch-site": () => <LittleWorldDemo scene="launch" />,
  "lighthouse": () => <LittleWorldDemo scene="lighthouse" />,
  "mountain-railway": () => <LittleWorldDemo scene="railway" />,
  "funfair": () => <LittleWorldDemo scene="funfair" />,
  "drawbridge": () => <LittleWorldDemo scene="drawbridge" />,
  packer: () => <Packer className="w-80" />,
  "disclosure": DisclosureDemo,
  "icon-tile": IconTileDemo,
  "halo-text": HaloTextDemo,
  "search-field": SearchFieldDemo,
  "file-card": FileCardDemo,
  "list-item": ListItemDemo,
  "chat-bubble": ChatBubbleDemo,
  "message-input": MessageInputDemo,
  "reaction-picker": ReactionPickerDemo,
  "emoji-picker": EmojiPickerDemo,
  "voice-player": VoicePlayerDemo,
  "link-preview": LinkPreviewDemo,
  "typing-indicator": TypingIndicatorDemo,
  "shimmer-text": ShimmerTextDemo,
  "nav-item": NavItemDemo,
  "month-calendar": MonthCalendarDemo,
};

// demos too large for a gallery card get a smaller stand-in there
const CARDS: Record<string, ComponentType> = {
  toolbar: ToolbarCard,
};

// demos that take their props straight from the sidebar, which builds its controls from the docs entry
const PROP_DEMOS: Record<string, ComponentType<Record<string, unknown>>> = {
  carrier: (p) => <Carrier {...p} className="w-[min(100%,56rem)]" />,
};

export const takesProps = (slug?: string) => !!slug && slug in PROP_DEMOS;

function PropDemo({ slug }: { slug: string }) {
  const read = usePreviewValues();
  const Demo = PROP_DEMOS[slug];
  const props: Record<string, unknown> = {};
  for (const p of registryComponent(slug)?.props ?? []) {
    const choices = propChoices(p);
    if (choices) props[p.name] = propValue(p, read(p.name) ?? propFallback(p, choices));
  }
  return <Demo {...props} />;
}

export default function PrimitiveDemo({ slug, card = false }: { slug: string; card?: boolean }) {
  if (slug in PROP_DEMOS) return <PropDemo slug={slug} />;
  const Demo = (card && CARDS[slug]) || DEMOS[slug];
  return Demo ? <Demo /> : null;
}
