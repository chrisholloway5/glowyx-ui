"use client";

import { BentoGrid, BentoTile, BentoTileText, ChoiceChip, ChoiceChips } from "glowyx-ui";
import { BedDoubleIcon, BikeIcon, CoffeeIcon, DogIcon, TrainFrontIcon } from "lucide-react";
import { useState } from "react";

const facts = [
  {
    id: "rooms",
    size: "lg",
    icon: <BedDoubleIcon />,
    title: "Six rooms",
    text: "All with a view.",
  },
  { id: "coffee", size: "wide", icon: <CoffeeIcon />, title: "Breakfast", text: "Until eleven." },
  { id: "bikes", size: "sm", icon: <BikeIcon />, title: "Bikes", text: "Four, and a pump." },
  { id: "dogs", size: "sm", icon: <DogIcon />, title: "Dogs", text: "Are welcome." },
  { id: "station", size: "wide", icon: <TrainFrontIcon />, title: "Station", text: "Ten minutes." },
] as const;

export default function BentoGridCloses() {
  const [shown, setShown] = useState<string[]>(facts.map(({ id }) => id));
  return (
    <div className="grid w-full gap-4">
      <ChoiceChips
        aria-label="What the page says"
        multiple
        value={shown}
        onValueChange={(ids) => setShown(ids)}
      >
        {facts.map(({ id, title }) => (
          <ChoiceChip key={id} value={id}>
            {title}
          </ChoiceChip>
        ))}
      </ChoiceChips>
      <BentoGrid rowHeight={36}>
        {facts
          .filter(({ id }) => shown.includes(id))
          .map(({ id, size, icon, title, text }) => (
            <BentoTile key={id} size={size}>
              <BentoTileText icon={icon} title={title} description={text} />
            </BentoTile>
          ))}
      </BentoGrid>
    </div>
  );
}
