import { PanZoom, PanZoomContent, PanZoomControls } from "glowyx-ui";
import { MapPinIcon } from "lucide-react";

const stops = [
  { name: "Harbour", left: "18%", top: "62%" },
  { name: "Market square", left: "47%", top: "48%" },
  { name: "Old mill", left: "79%", top: "34%" },
];

export default function PanZoomPins() {
  return (
    <PanZoom label="The walk through the old town" className="max-w-2xl">
      <PanZoomContent width={1000} height={600}>
        <svg viewBox="0 0 1000 600" role="img" aria-label="A path from the harbour to the mill">
          <path d="M0 0H1000V600H0z" className="fill-success/15" />
          <path d="M0 380C160 380 200 470 180 600H0z" className="fill-info/30" />
          <path
            d="M180 372C300 280 360 330 470 288S640 120 790 204"
            strokeDasharray="4 16"
            strokeLinecap="round"
            className="fill-none stroke-8 stroke-foreground/50"
          />
        </svg>
        {stops.map(({ name, left, top }) => (
          <span
            key={name}
            data-fixed-size=""
            style={{ left, top }}
            // Its point stays on the place, and not its middle.
            className="absolute flex origin-bottom -translate-x-1/2 -translate-y-full flex-col items-center gap-0.5"
          >
            <span className="whitespace-nowrap rounded-full bg-foreground px-2 py-0.5 font-medium text-background text-xs">
              {name}
            </span>
            <MapPinIcon
              aria-hidden="true"
              className="size-6 fill-primary text-primary-foreground"
            />
          </span>
        ))}
      </PanZoomContent>
      <PanZoomControls />
    </PanZoom>
  );
}
