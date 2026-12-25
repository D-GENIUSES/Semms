import type { ReactNode } from "react";
import { ScreenBar } from "@/components/shell/screen-bar";
import { ShellFrame } from "@/components/shell/shell-frame";
import { Screen } from "@/components/ui/list";

export function CourseFrame({ title, back, children }: { title: string; back: string; children: ReactNode }) {
  return <ShellFrame guest pathname="/courses">
    <Screen narrow><ScreenBar title={title} back={back} />{children}</Screen>
  </ShellFrame>;
}
