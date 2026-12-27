"use client";

import { AgentScreen, AgentScreenBar, AgentScreenLog, AgentScreenView } from "glowyx-ui";

/** Stands for the pictures you keep of a run. */
const shelf = (title: string, prices: string[], marked = -1) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" width="1280" height="800" font-family="system-ui,sans-serif"><path fill="#f6f4fa" d="M0 0h1280v800H0z"/><path fill="#3b2f5c" d="M0 0h1280v96H0z"/><text x="60" y="60" font-size="30" font-weight="600" fill="#fff">Lamp &amp; Shade</text><text x="60" y="176" font-size="36" font-weight="600" fill="#1f1a2c">${title}</text>${prices
      .map((price, i) => {
        const x = 60 + i * 396;
        const edge = i === marked ? "#3b2f5c" : "#ddd6ea";
        return `<rect x="${x}" y="220" width="368" height="480" rx="18" fill="#fff" stroke="${edge}" stroke-width="${i === marked ? 6 : 2}"/><path d="M${x + 124} 420l30-120h60l30 120z" fill="${["#e2a24a", "#7fa8a0", "#c9705a"][i]}"/><path d="M${x + 180} 420h8v130h-8zM${x + 140} 550h88v10h-88z" fill="#4a4358"/><text x="${x + 184}" y="650" font-size="28" font-weight="600" fill="#1f1a2c" text-anchor="middle">${price}</text>`;
      })
      .join("")}</svg>`,
  )}`;

const actions = [
  {
    id: "1",
    label: "Opened the shop",
    time: "2026-05-04T09:12:05Z",
    src: shelf("All lamps", ["€ 129", "€ 84", "€ 46"]),
  },
  { id: "2", label: "Read the delivery times", time: "2026-05-04T09:12:31Z" },
  {
    id: "3",
    label: "Sorted by price",
    time: "2026-05-04T09:12:48Z",
    src: shelf("Lowest price first", ["€ 46", "€ 84", "€ 129"]),
  },
  {
    id: "4",
    label: "Chose the lamp for € 84",
    time: "2026-05-04T09:13:10Z",
    src: shelf("Lowest price first", ["€ 46", "€ 84", "€ 129"], 1),
  },
  { id: "5", label: "Wrote down its name and price", time: "2026-05-04T09:13:22Z" },
];

export default function AgentScreenHistory() {
  return (
    <AgentScreen
      className="max-w-2xl"
      status="done"
      src={actions[3]?.src}
      alt="Three lamps, the one in the middle chosen"
      address="lamp-shade.example/desk-lamps"
      actions={actions}
      defaultValue="3"
      locale="en-GB"
      timeZone="Europe/Berlin"
    >
      <AgentScreenBar />
      <AgentScreenView />
      <AgentScreenLog defaultOpen />
    </AgentScreen>
  );
}
