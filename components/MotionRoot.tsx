"use client";
import { useRef } from "react";
import { useSiteMotion } from "@/hooks/useSiteMotion";
import { useSmoothScroll } from "@/hooks/useSmoothScroll";

export function MotionRoot({ children, layoutKey, intensity, smooth }: { children: React.ReactNode; layoutKey: string; intensity: number; smooth: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useSiteMotion(ref, layoutKey, intensity);
  useSmoothScroll(smooth && intensity > 0);
  return <div id="site" ref={ref}>{children}</div>;
}
