"use client";

import {
  AgentScreen,
  type AgentScreenProps,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Message,
  MessageContent,
} from "glowyx-ui";

/** Stands for the latest picture from your service. */
const trains = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" width="1280" height="800" font-family="system-ui,sans-serif"><path fill="#eef2f0" d="M0 0h1280v800H0z"/><path fill="#a4392f" d="M0 0h1280v96H0z"/><text x="60" y="60" font-size="30" font-weight="600" fill="#fff">Coast Line</text><text x="60" y="176" font-size="36" font-weight="600" fill="#1c2220">Porto to Lisbon, Saturday</text>${[
    ["08:40", "11:52", "€ 27.90"],
    ["09:40", "12:49", "€ 31.50"],
    ["10:40", "13:55", "€ 24.70"],
  ]
    .map(
      ([from, to, price], i) =>
        `<rect x="60" y="${220 + i * 160}" width="1160" height="136" rx="16" fill="#fff"/><text x="100" y="${302 + i * 160}" font-size="34" font-weight="600" fill="#1c2220">${from}</text><path d="M230 ${290 + i * 160}h180" stroke="#9aa5a1" stroke-width="4"/><text x="440" y="${302 + i * 160}" font-size="34" font-weight="600" fill="#1c2220">${to}</text><text x="1180" y="${302 + i * 160}" font-size="34" fill="#1c2220" text-anchor="end">${price}</text>`,
    )
    .join("")}</svg>`,
)}`;

const run: AgentScreenProps = {
  src: trains,
  alt: "Three trains from Porto to Lisbon on Saturday, the cheapest at 10:40 for € 24.70",
  pointer: { x: 1090, y: 600 },
  address: "coast-line.example/search",
  // This service sends a picture only when something has changed, so an old one isn't stale.
  takenAt: null,
};

export default function AgentScreenInAChat() {
  return (
    <div className="w-full max-w-xl">
      <Message from="user">
        <MessageContent>Find me the cheapest train to Lisbon on Saturday morning.</MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>
          <p>I am comparing the trains now. You can watch if you like.</p>
          <Dialog>
            <DialogTrigger render={<AgentScreen variant="thumbnail" className="mt-3" {...run} />} />
            <DialogContent size="lg">
              <DialogTitle>Looking for trains</DialogTitle>
              <AgentScreen {...run} variant="plain" />
            </DialogContent>
          </Dialog>
        </MessageContent>
      </Message>
    </div>
  );
}
