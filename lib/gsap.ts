"use client";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);
// Mobile browsers resize the viewport as their toolbars hide; recalculating then would make the page jump.
ScrollTrigger.config({ ignoreMobileResize: true });

export { gsap, ScrollTrigger, useGSAP };
export const INTRO_DONE = "tugz:intro-done";
export const introPlaying = () => document.documentElement.dataset.intro === "play";
export const prefersReduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
