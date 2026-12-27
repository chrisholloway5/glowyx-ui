import { PanZoom, PanZoomContent, PanZoomControls } from "glowyx-ui";

const rooms = [
  { name: "Reading room", size: "240 m²", x: 40, y: 40, width: 680, height: 380 },
  { name: "Children's books", size: "110 m²", x: 720, y: 40, width: 440, height: 250 },
  { name: "Lending desk", size: "50 m²", x: 720, y: 290, width: 440, height: 220 },
  { name: "Workshop", size: "90 m²", x: 40, y: 420, width: 400, height: 340 },
  { name: "Café", size: "65 m²", x: 440, y: 420, width: 280, height: 340 },
  { name: "Entrance", size: "40 m²", x: 720, y: 510, width: 260, height: 250 },
];

export default function PanZoomPlan() {
  return (
    <PanZoom label="Ground floor of the library" className="max-w-2xl">
      <PanZoomContent width={1200} height={800}>
        <svg
          viewBox="0 0 1200 800"
          role="img"
          aria-label="Six rooms, with the entrance at the front"
        >
          {rooms.map(({ name, size, x, y, width, height }) => (
            <g key={name} direction="ltr" className="fill-foreground text-[28px]">
              <rect {...{ x, y, width, height }} className="fill-card stroke-6 stroke-foreground" />
              <text x={x + 28} y={y + 54} className="font-medium">
                {name}
              </text>
              <text x={x + 28} y={y + 88} className="fill-muted-foreground text-[22px]">
                {size}
              </text>
            </g>
          ))}
          <path d="M790 760H910" className="stroke-10 stroke-card" />
          <path
            d="M790 760a120 120 0 0 1 120-120V760"
            className="fill-none stroke-3 stroke-input"
          />
        </svg>
      </PanZoomContent>
      <PanZoomControls />
    </PanZoom>
  );
}
