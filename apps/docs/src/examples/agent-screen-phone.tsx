"use client";

import { AgentScreen, AgentScreenBar, AgentScreenLog, AgentScreenView } from "glowyx-ui";

/** Stands for the latest picture of the phone. */
const weather = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 780" width="390" height="780" font-family="system-ui,sans-serif" fill="#fff"><path fill="#2c5f8a" d="M0 0h390v780H0z"/><circle cx="300" cy="130" r="52" fill="#ffd982"/><text x="32" y="110" font-size="22">Bergen</text><text x="28" y="190" font-size="76" font-weight="300">14°</text><text x="32" y="228" font-size="18">Sun until five, then rain</text>${["Friday", "Saturday", "Sunday", "Monday", "Tuesday"].map((day, i) => `<rect x="20" y="${280 + i * 84}" width="350" height="70" rx="16" opacity=".16"/><text x="40" y="${322 + i * 84}" font-size="19">${day}</text><text x="350" y="${322 + i * 84}" font-size="19" text-anchor="end">${[13, 11, 15, 16, 12][i]}°</text>`).join("")}</svg>`,
)}`;

export default function AgentScreenPhone() {
  return (
    <AgentScreen
      variant="plain"
      size="sm"
      className="max-w-72"
      label="The agent’s phone"
      status="running"
      takenAt={null}
      width={390}
      height={780}
      src={weather}
      alt="The weather in Bergen for the next five days, dry on Sunday and Monday"
      pointer={{ x: 200, y: 486, pressed: true }}
      actions={[
        { id: "1", label: "Opened the weather" },
        { id: "2", label: "Pressed Sunday" },
      ]}
    >
      <AgentScreenBar />
      <AgentScreenView />
      <AgentScreenLog />
    </AgentScreen>
  );
}
