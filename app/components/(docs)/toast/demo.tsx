"use client";

import { useEffect } from "react";
import { Toaster, toast, type ToasterProps, type ToastOptions } from "@/components/ui/toast";
import { usePropValues } from "@/components/preview/PreviewControls";

const BUTTON =
  "h-9 cursor-pointer rounded-full bg-[#F4F4F9] px-4 text-[13px] font-semibold text-black transition-[transform,background-color] hover:bg-[#EDEDF3] active:scale-95 motion-reduce:transition-none dark:bg-[#262626] dark:text-white dark:hover:bg-[#2C2C2C]";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function deploy(result: "success" | "error", o: ToastOptions) {
  const id = toast("Queued for deploy", {
    description: "Your build is waiting for a free runner.",
    duration: Infinity,
  });
  setTimeout(
    () =>
      toast.loading("Deploying to production...", {
        ...o,
        id,
        description:
          "Build 214 is uploading and\nwill go live in a moment.",
      }),
    600,
  );
  setTimeout(
    () =>
      result === "success"
        ? toast.success("Deployment live", {
            ...o,
            id,
            description: "Build 214 is now serving\nall of your traffic.",
          })
        : toast.error("Deployment failed", {
            ...o,
            id,
            description:
              "Build 214 could not start.\nCheck the logs and try again.",
          }),
    2800,
  );
}

const DEMOS = [
  { label: "Deploy", run: (o: ToastOptions) => deploy("success", o) },
  { label: "Deploy fails", run: (o: ToastOptions) => deploy("error", o) },
  {
    label: "Success",
    run: (o: ToastOptions) =>
      toast.success("Changes saved", {
        description: "Your profile is up to date.",
        ...o,
      }),
  },
  {
    label: "Error",
    run: (o: ToastOptions) =>
      toast.error("Upload failed", {
        description: "The file is over 10 MB.",
        ...o,
        action: {
          label: "Retry",
          onClick: () => toast.success("Uploaded"),
        },
      }),
  },
  {
    label: "Warning",
    run: (o: ToastOptions) =>
      toast.warning("Storage almost full", {
        description: "You have used 92% of your 5 GB.",
        ...o,
      }),
  },
  {
    label: "Info",
    run: (o: ToastOptions) =>
      toast.info("Update ready", {
        description: "Version 2.4 installs on restart.",
        ...o,
      }),
  },
  {
    label: "Promise",
    run: (o: ToastOptions) =>
      toast.promise(wait(2000), {
        loading: "Publishing your post",
        success: "Post published",
        error: "Couldn't publish",
      }, o),
  },
  {
    label: "Undo",
    run: (o: ToastOptions) =>
      toast("Message archived", {
        ...o,
        action: {
          label: "Undo",
          onClick: () => toast("Message restored"),
        },
      }),
  },
];

export default function ToastPage() {
  const { trigger, position, gap, ...options } = usePropValues();

  useEffect(() => {
    if (typeof trigger === "string") DEMOS.find((demo) => trigger.startsWith(`${demo.label}|`))?.run(options);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fires once per press, with the options of that moment
  }, [trigger]);

  return (
    <div className="relative flex h-full min-h-[460px] items-center justify-center px-6">
      <div className="flex max-w-sm flex-wrap justify-center gap-2">
        {DEMOS.map((demo) => (
          <button
            key={demo.label}
            type="button"
            onClick={() => demo.run(options)}
            className={BUTTON}
          >
            {demo.label}
          </button>
        ))}
      </div>
      <Toaster {...({ position, gap } as ToasterProps)} />
    </div>
  );
}
