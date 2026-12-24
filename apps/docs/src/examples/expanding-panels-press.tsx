"use client";

import { Button, ExpandingPanel, ExpandingPanelContent, ExpandingPanels, Image } from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours are files: src="/dunes.jpg". */
const draw = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900">${shapes}</svg>`,
  )}`;

const days = [
  {
    id: "dunes",
    title: "Friday",
    text: "Arrive by four and walk over the dunes before supper.",
    src: draw(
      '<path fill="#f7dfc4" d="M0 0h1200v900H0z"/><circle cx="820" cy="210" r="70" fill="#fff6dc"/><path fill="#e8b78e" d="M0 480c260-110 520-60 720 10s340 50 480-10v420H0z"/><path fill="#d08d5f" d="M0 660c320-130 560 20 820-20 180-30 290-80 380-70v330H0z"/><path fill="#a9683f" d="M0 800c300-60 700-90 1200 10v90H0z"/>',
    ),
  },
  {
    id: "coast",
    title: "Saturday",
    text: "By boat to the third cove, and back along the path.",
    src: draw(
      '<path fill="#f3c9a2" d="M0 0h1200v900H0z"/><circle cx="640" cy="330" r="80" fill="#fff1cf"/><path fill="#4f7396" d="M0 430h1200v470H0z"/><path fill="#7d9db8" d="M420 480h440v10H420zM500 530h280v10H500zM560 580h160v10H560z"/><path fill="#26364f" d="M0 620c160-120 300-130 420-40 90 70 130 180 150 320H0zM1200 540c-140 10-230 90-290 200-30 60-40 110-40 160h330z"/>',
    ),
  },
  {
    id: "lake",
    title: "Sunday",
    text: "A late breakfast, and a swim for those who dare.",
    src: draw(
      '<path fill="#bcd6ea" d="M0 0h1200v900H0z"/><path fill="#7c93b5" d="M0 460l240-270 190 200 210-280 260 320 120-120 180 150v90H0z"/><path fill="#fff" d="M640 110l-74 98 48 26 34-22 40 32 38-32z"/><path fill="#3c6a92" d="M0 500h1200v400H0z"/><path fill="#6c97bb" d="M180 600h380v10H180zM620 680h420v10H620zM320 770h260v10H320z"/><path fill="#7b352a" d="M560 560h190l-34 44H592z"/>',
    ),
  },
];

export default function ExpandingPanelsPress() {
  const [day, setDay] = useState("dunes");
  const next = days[(days.findIndex(({ id }) => id === day) + 1) % days.length];
  return (
    <div className="w-full space-y-3">
      <ExpandingPanels
        value={day}
        onValueChange={setDay}
        expandOn="press"
        narrow="scroll"
        label="The weekend"
        className="h-80"
      >
        {days.map(({ id, title, text, src }) => (
          <ExpandingPanel key={id} value={id} title={title} background={<Image src={src} alt="" />}>
            <ExpandingPanelContent>{text}</ExpandingPanelContent>
          </ExpandingPanel>
        ))}
      </ExpandingPanels>
      <Button variant="outline" size="sm" onClick={() => next && setDay(next.id)}>
        Next day
      </Button>
    </div>
  );
}
