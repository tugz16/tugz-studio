import type { SiteConfig } from "@/types";

export const services: SiteConfig["expertise"]["items"] = [
  { id: "build", step: "01 / BUILD", title: "GAME DEVELOPMENT", description: "Gameplay systems, mobile-first architecture, performance, and polished interactive mechanics.", icon: "gamepad" },
  { id: "design", step: "02 / DESIGN", title: "UI / UX DESIGN", description: "Intuitive menus, dynamic interfaces, interactive navigation, and optimized player experiences.", icon: "layout" },
  { id: "create", step: "03 / CREATE", title: "3D & MOTION", description: "Character concepts, immersive environments, cinematic intros, animation, and visual effects.", icon: "box" },
  { id: "launch", step: "04 / LAUNCH", title: "GAME PRODUCTION", description: "Prototype planning, playtesting, optimization, and release preparation for target platforms.", icon: "rocket" },
];

export const stages: SiteConfig["journey"]["items"] = [
  { id: "discover", title: "DISCOVER", description: "Define the game vision, target players, requirements, and business goals.", icon: "search" },
  { id: "prototype", title: "PROTOTYPE", description: "Design the user experience and make the core gameplay playable.", icon: "pen" },
  { id: "develop", title: "DEVELOP", description: "Build gameplay systems, create assets, refine functionality, and optimize performance.", icon: "code" },
  { id: "launch", title: "LAUNCH", description: "Prepare for platform release, quality assurance, and future improvements.", icon: "flag" },
];
