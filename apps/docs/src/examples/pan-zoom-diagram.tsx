import { PanZoom, PanZoomContent, PanZoomControls } from "glowyx-ui";

const steps = [
  { id: "browser", name: "Browser", about: "Sends the order", x: 30, y: 200 },
  { id: "gateway", name: "Gateway", about: "Checks who asks", x: 310, y: 200 },
  { id: "orders", name: "Orders", about: "Writes it down", x: 590, y: 60 },
  { id: "stock", name: "Stock", about: "Puts it aside", x: 590, y: 340 },
  { id: "mail", name: "Mail", about: "Tells the customer", x: 870, y: 60 },
  { id: "warehouse", name: "Warehouse", about: "Packs and sends", x: 870, y: 340 },
];

export default function PanZoomDiagram() {
  return (
    <PanZoom label="The way of an order" className="h-80 max-w-2xl">
      <PanZoomContent width={1200} height={500}>
        <svg viewBox="0 0 1200 500">
          <title>Six services, from the browser to the warehouse</title>
          <path
            d="M250 250H310M530 250C560 250 560 110 590 110M530 250C560 250 560 390 590 390M810 110H870M810 390H870"
            className="fill-none stroke-3 stroke-input"
          />
          {steps.map(({ id, name, about, x, y }) => (
            <a
              key={id}
              href={`#${id}`}
              className="group/step outline-ring outline-offset-4 focus-visible:outline-3"
            >
              <rect
                {...{ x, y, width: 220, height: 100, rx: 16 }}
                className="fill-card stroke-2 stroke-border group-hover/step:stroke-primary"
              />
              <text
                x={x + 24}
                y={y + 44}
                direction="ltr"
                className="fill-foreground font-medium text-[22px] group-hover/step:underline"
              >
                {name}
              </text>
              <text
                x={x + 24}
                y={y + 74}
                direction="ltr"
                className="fill-muted-foreground text-[18px]"
              >
                {about}
              </text>
            </a>
          ))}
        </svg>
      </PanZoomContent>
      <PanZoomControls />
    </PanZoom>
  );
}
