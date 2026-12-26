"use client";

import { AgentScreen, Button, useInterval } from "glowyx-ui";
import { useState } from "react";

/** Stands for the pictures your service sends. This one draws the form with what is in it so far. */
const form = (...values: string[]) => {
  const fields = ["Name", "Guests", "Day and time"].map((label, i) => {
    const y = 270 + i * 120;
    return `<text x="360" y="${y}" font-size="20" fill="#5b6172">${label}</text><rect x="360" y="${y + 16}" width="560" height="60" rx="10" fill="#fff" stroke="#c9cedb" stroke-width="2"/><text x="380" y="${y + 54}" font-size="24" fill="#1d2130">${values[i] ?? ""}</text>`;
  });
  const isBooked = values.length > 3;
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" width="1280" height="800" font-family="system-ui,sans-serif"><path fill="#f3f1ec" d="M0 0h1280v800H0z"/><path fill="#23423a" d="M0 0h1280v96H0z"/><text x="60" y="60" font-size="30" font-weight="600" fill="#fff">Quince &amp; Thyme</text><rect x="320" y="140" width="640" height="600" rx="18" fill="#fbfaf8"/>${
      isBooked
        ? '<circle cx="640" cy="380" r="54" fill="#2f7d5f"/><path d="M614 382l18 18 36-38" fill="none" stroke="#fff" stroke-width="9"/><text x="640" y="500" font-size="36" font-weight="600" fill="#1d2130" text-anchor="middle">Your table is booked</text>'
        : `<text x="360" y="208" font-size="36" font-weight="600" fill="#1d2130">Book a table</text>${fields.join("")}<rect x="360" y="650" width="560" height="64" rx="32" fill="#23423a"/><text x="640" y="690" font-size="24" fill="#fff" text-anchor="middle">Book</text>`
    }</svg>`,
  )}`;
};

const steps = [
  { label: "Opened the booking page", src: form(), pointer: { x: 900, y: 150 } },
  {
    label: "Typed the name",
    src: form("Mira Okafor"),
    pointer: { x: 520, y: 316, pressed: true },
  },
  {
    label: "Chose four guests",
    src: form("Mira Okafor", "4"),
    pointer: { x: 470, y: 436, pressed: true },
  },
  {
    label: "Chose Friday at 19:30",
    src: form("Mira Okafor", "4", "Friday, 19:30"),
    pointer: { x: 610, y: 556, pressed: true },
  },
  {
    label: "Pressed Book",
    src: form("Mira Okafor", "4", "Friday, 19:30", "booked"),
    pointer: { x: 640, y: 682, pressed: true },
  },
];

export default function AgentScreenBasic() {
  const [done, setDone] = useState(2);
  const [isStopped, setStopped] = useState(false);
  const isRunning = done < steps.length && !isStopped;
  const now = steps[done - 1];

  // Your service tells what the agent does. Here a clock does.
  useInterval(() => setDone(done + 1), isRunning ? 2200 : null);

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-4">
      <AgentScreen
        status={isStopped ? "stopped" : isRunning ? "running" : "done"}
        src={now?.src}
        alt={`A form to book a table. The last thing done: ${now?.label}`}
        width={1280}
        height={800}
        pointer={now?.pointer}
        address="quince-thyme.example/book"
        actions={steps.slice(0, done).map(({ label, src }) => ({ id: label, label, src }))}
        onStop={() => setStopped(true)}
      />
      <Button
        variant="ghost"
        size="sm"
        disabled={isRunning}
        focusableWhenDisabled
        onClick={() => {
          setDone(1);
          setStopped(false);
        }}
      >
        Watch it again
      </Button>
    </div>
  );
}
