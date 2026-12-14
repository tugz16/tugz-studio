import type { SiteConfig } from "@/types";
import { games } from "./games";
import { services, stages } from "./services";

/** Built-in content. Published edits from /admin replace it at runtime; "Reset defaults" returns to it. */
export const defaultSite: SiteConfig = {
  version: 1,
  brand: {
    name: "TUGZ Studio",
    tagline: "BUILD THE NEXT LEVEL.",
    secondaryTagline: "CREATIVITY. CODE. PLAY.",
    logo: "/branding/tugz-logo.webp",
    colors: {
      deep: "#05080D", background: "#080E18", surface: "#101A29", border: "#253243",
      accent: "#FF830E", text: "#F3F6FA", muted: "#A5B1C1",
    },
  },
  seo: {
    title: "TUGZ Studio | Game Development & Interactive Experiences",
    description:
      "TUGZ Studio creates immersive games, mobile applications, cinematic experiences, and interactive digital products. Build the next level with us.",
  },
  typography: { headlineFont: "inter", headlineScale: 1, bodyScale: 1 },
  motion: { intensity: 1, intro: true, smoothScroll: true },
  nav: {
    links: [
      { id: "games", label: "Games", target: "games" },
      { id: "expertise", label: "Expertise", target: "expertise" },
      { id: "studio", label: "Studio", target: "about" },
    ],
    ctaLabel: "Start a Project",
  },
  sections: [
    { id: "hero", visible: true, spacing: 1 },
    { id: "marquee", visible: true, spacing: 1 },
    { id: "games", visible: true, spacing: 1 },
    { id: "expertise", visible: true, spacing: 1 },
    { id: "about", visible: true, spacing: 1 },
    { id: "journey", visible: true, spacing: 1 },
    { id: "contact", visible: true, spacing: 1 },
  ],
  hero: {
    label: "INDEPENDENT GAME DEVELOPMENT STUDIO",
    headline: "BUILD THE\nNEXT LEVEL.",
    accent: "LEVEL.",
    description:
      "We turn bold ideas into immersive games, unforgettable worlds and interactive experiences built to play anywhere.",
    primaryLabel: "EXPLORE OUR GAMES",
    secondaryLabel: "BUILD WITH US",
    platforms: ["ANDROID", "iOS", "PC"],
    video: "/videos/tugz-logo-720.mp4",
    videoSmall: "/videos/tugz-logo-480.mp4",
    poster: "/videos/tugz-logo-poster.webp",
    panelLabel: "STUDIO IDENTITY / 001",
    backgroundVideo: "",
  },
  marquee: { items: ["GAME DEVELOPMENT", "MOBILE EXPERIENCES", "REAL-TIME 3D", "INTERACTIVE DESIGN"], seconds: 40 },
  games: {
    label: "01 / THE GAME LAB",
    headline: "WORLDS WORTH PLAYING.",
    accent: "PLAYING.",
    description:
      "Explore our game concepts, from adrenaline-fueled street racing to immersive adventures and meaningful learning.",
    featuredId: "pinoy-street-legends",
    exploreLabel: "EXPLORE CONCEPT",
    items: games,
  },
  expertise: { label: "02 / WHAT WE DO", headline: "FROM IDEA TO PLAY.", accent: "PLAY.", items: services },
  about: {
    label: "03 / INSIDE THE STUDIO",
    headline: "CREATIVITY.\nCODE.\nPLAY.",
    accent: "PLAY.",
    description:
      "TUGZ Studio is a game development brand built around imagination, thoughtful design and the drive to create experiences players remember.",
    ctaLabel: "LET'S CREATE SOMETHING.",
    image: "/branding/tugz-logo-scene.webp",
    imageAlt: "TUGZ Studio logo: a metallic controller emblem above the TUGZ wordmark with orange accents",
    caption: "INDEPENDENT BY DESIGN",
  },
  journey: { label: "04 / THE DEVELOPMENT JOURNEY", headline: "LEVEL UP TOGETHER.", accent: "TOGETHER.", items: stages },
  contact: {
    label: "05 / YOUR NEXT ADVENTURE",
    headline: "LET'S BUILD\nSOMETHING\nEPIC.",
    accent: "EPIC.",
    description: "Have an idea for a game or interactive experience? Tell us what you want to create.",
    projectTypes: ["Mobile game", "PC game", "UI / UX design", "3D & motion", "Other collaboration"],
    submitLabel: "PREPARE PROJECT INQUIRY",
    email: "",
    phone: "",
  },
  footer: { copyright: "© 2026 TUGZ Studio. All rights reserved.", privacyUrl: "", social: [] },
};
