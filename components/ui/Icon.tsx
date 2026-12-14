import { Box, Code2, Flag, Gamepad2, LayoutDashboard, PenTool, Rocket, Search, Smartphone, Sparkles } from "lucide-react";
import type { IconName } from "@/types";

const map = { gamepad: Gamepad2, layout: LayoutDashboard, box: Box, rocket: Rocket, search: Search, pen: PenTool, code: Code2, flag: Flag, sparkles: Sparkles, smartphone: Smartphone };

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  const C = map[name];
  return <C size={size} strokeWidth={1.5} aria-hidden="true" />;
}
