import type { Game } from "@/types";

export const games: Game[] = [
  {
    id: "pinoy-street-legends",
    title: "PINOY STREET LEGENDS",
    category: "Racing / Mobile",
    platforms: ["Android", "iOS"],
    status: "CONCEPT",
    note: "",
    description:
      "Race through Philippine-inspired city streets, customize your ride and master every corner in a high-energy mobile racing concept.",
    features: [
      "Philippine-inspired racing locations",
      "Customizable sports cars",
      "Progressive racing challenges",
      "Vehicle upgrades",
      "Immersive racing environments",
    ],
    direction:
      "Cinematic urban streets, sports cars, Philippine city environments, dramatic lighting, motion blur, and realistic racing atmospheres.",
    image: "/games/street-start.webp",
    imageAlt: "Three sports cars lined up on a rain-soaked city street at night beneath an elevated train line",
    gallery: [
      { src: "/games/street-chase.webp", alt: "Yellow sports car racing along a palm-lined bay road at sunset" },
      { src: "/games/street-drift.webp", alt: "Yellow sports car drifting through smoke under a flyover" },
      { src: "/games/street-roam.webp", alt: "Sports car driving past jeepneys, a church and market stalls in daylight" },
    ],
  },
  {
    id: "realm-of-the-last-guardians",
    title: "REALM OF THE LAST GUARDIANS",
    category: "Action RPG / Adventure",
    platforms: ["Mobile"],
    status: "CONCEPT",
    note: "Proposed working title",
    description:
      "Discover legendary warriors, explore immersive fantasy worlds and unravel the secrets of a fallen kingdom.",
    features: [
      "Human warrior characters",
      "Story-driven chapters",
      "Character progression",
      "Immersive fantasy environments",
      "Adventure and combat systems",
    ],
    direction:
      "Cinematic fantasy landscapes, armored warriors, medieval environments, mountains, dramatic clouds, and atmospheric lighting.",
    image: "/games/realm-citadel.webp",
    imageAlt: "Ruined mountain citadel and stone aqueduct at dusk with warm firelight among the rocks",
    gallery: [
      { src: "/games/realm-warden.webp", alt: "Warrior in heavy plate armor holding a tall shield" },
      { src: "/games/realm-scout.webp", alt: "Scout in a leather cloak carrying a glowing lantern" },
      { src: "/games/realm-courier.webp", alt: "Warrior in violet cloth and light armor" },
    ],
  },
  {
    id: "verse-identification",
    title: "VERSE IDENTIFICATION",
    category: "Educational / Puzzle",
    platforms: ["Android"],
    status: "CONCEPT",
    note: "",
    description:
      "Read a passage, identify its verse and challenge your memory through a simple, focused learning game.",
    features: [
      "Fill-in-the-blank verse identification",
      "Verse reference practice",
      "Interactive learning",
      "Progress tracking",
    ],
    direction: "Elegant dark-red, silver-white, and charcoal educational game aesthetics.",
    image: "/games/verse-identification.webp",
    imageAlt: "Verse card with two blanks to fill in, floating above an open book in deep red light",
    gallery: [],
  },
];
