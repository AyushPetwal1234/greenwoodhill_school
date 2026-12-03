"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { CommandPalette, jump, type Cmd } from "@/components/student/Palette";
import { ALL_PRESENT_EVENT } from "./Register";
import { HW_TITLE_ID } from "./QuickHomework";

export type PaletteNav = { label: string; hint?: string; href: string; group?: string };

/** ⌘K / Ctrl+K for teachers: jump to a tile, mark everyone present, set homework, open any class page. */
export default function TeacherPalette({ tiles, nav }: { tiles: { id: string; label: string }[]; nav: PaletteNav[] }) {
  const router = useRouter();
  const cmds = useMemo<Cmd[]>(
    () => [
      ...tiles.map((t) => ({ id: `go-${t.id}`, group: "Go to", label: t.label, run: () => jump(t.id) })),
      ...(tiles.some((t) => t.id === "sx-register")
        ? [
            {
              id: "all-present",
              group: "Do",
              label: "Mark everyone in X-B present",
              run: () => {
                window.dispatchEvent(new Event(ALL_PRESENT_EVENT));
                jump("sx-register");
              },
            },
            {
              id: "set-hw",
              group: "Do",
              label: "Set homework",
              run: () => {
                jump("sx-homework");
                window.setTimeout(() => document.getElementById(HW_TITLE_ID)?.focus(), 450);
              },
            },
          ]
        : []),
      ...nav.map((n) => ({ id: `nav-${n.href}`, group: n.group ?? "Open", label: n.label, hint: n.hint, run: () => router.push(n.href) })),
    ],
    [tiles, nav, router],
  );
  return <CommandPalette cmds={cmds} placeholder="Search tiles, classes, gradebooks…" />;
}
