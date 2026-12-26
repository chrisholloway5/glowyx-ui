import {
  BatteryLevelIcon,
  Item,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemMeta,
  ItemTitle,
  SignalLevelIcon,
} from "glowyx-ui";

const devices = [
  { name: "Front door", place: "Hall", battery: 0.86, signal: 0.9 },
  { name: "Window", place: "Bedroom", battery: 0.12, signal: 0.4 },
  { name: "Thermostat", place: "Living room", battery: 0.55, signal: 0.7, charging: true },
  { name: "Smoke alarm", place: "Kitchen", battery: null, signal: 0.1 },
];

const percent = new Intl.NumberFormat("en", { style: "percent" });

export default function LevelIconsDeviceList() {
  return (
    <ItemList variant="card" size="lg" aria-label="Sensors" className="max-w-md">
      {devices.map(({ name, place, battery, signal, charging }) => (
        <Item key={name}>
          <ItemContent>
            <ItemTitle>{name}</ItemTitle>
            <ItemDescription>{place}</ItemDescription>
          </ItemContent>
          <ItemMeta className="flex items-center gap-3 text-foreground">
            {/* No figure stands beside the signal, so the icon says it. */}
            <SignalLevelIcon level={signal} label={`Signal ${percent.format(signal)}`} />
            <span className="flex w-20 items-center gap-2 tabular-nums" suppressHydrationWarning>
              <BatteryLevelIcon level={battery} charging={charging} />
              {battery === null ? "Unknown" : percent.format(battery)}
              {charging && <span className="sr-only">, charging</span>}
            </span>
          </ItemMeta>
        </Item>
      ))}
    </ItemList>
  );
}
