/**
 * The scene in the README's picture, in the real components: `npm run media` takes it.
 *
 * A shared pottery studio's page for one of its three kilns, at four in the afternoon, eight hours
 * into a firing. "Adjust" is open in front. The numbers agree, so change them together: the plan
 * peaks at 1,222°C at 19:00, which is what the slider says, and at 16:00 the kiln is at 1,062°C,
 * 48 under the plan's 1,110. Kiln 2 has to cool first, so its next firing is on Friday.
 */
import {
  Aurora,
  Avatar,
  AvatarFallback,
  Badge,
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsPage,
  BreadcrumbsSeparator,
  Button,
  Card,
  Field,
  FieldLabel,
  Label,
  LineChart,
  NumberField,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  Progress,
  Slider,
  SliderLabel,
  SliderValue,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import { Flame, SlidersHorizontal } from "lucide-react";
import { createRoot } from "react-dom/client";

// Slow through the first two hours, while the clay dries, then two ramps up to the peak.
const plan = [
  20, 90, 130, 330, 550, 760, 930, 1040, 1110, 1160, 1196, 1222, 1100, 960, 840, 740, 650, 570, 500,
  440, 390, 350,
];
const measured = [20, 84, 122, 258, 452, 664, 846, 972, 1062];
const firing = plan.map((value, i) => ({
  time: `${String((8 + i) % 24).padStart(2, "0")}:00`,
  measured: measured[i] ?? null,
  plan: value,
}));

const queue = [
  {
    name: "Bisque, bowls",
    kiln: "Kiln 1",
    starts: "Thu 09:00",
    person: "Ines Roth",
    load: 100,
    status: "Ready",
    variant: "success",
  },
  {
    name: "Raku, small pieces",
    kiln: "Kiln 3",
    starts: "Thu 13:30",
    person: "Tomas Lind",
    load: 65,
    status: "Space left",
    variant: "info",
  },
  {
    name: "Glaze, mugs",
    kiln: "Kiln 2",
    starts: "Fri 08:00",
    person: "Nadia Bose",
    load: 20,
    status: "To confirm",
    variant: "warning",
  },
] as const;

const initials = (name: string) => name.replace(/[^A-Z]/g, "");

const celsius = { style: "unit", unit: "celsius", maximumFractionDigits: 0 } as const;

function Adjust() {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" size="sm" />}>
        <SlidersHorizontal aria-hidden="true" /> Adjust
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={10} className="adjust">
        <PopoverTitle>Adjust firing</PopoverTitle>
        <div className="between">
          <span id="speed" className="speed">
            Speed
          </span>
          <ToggleGroup
            aria-labelledby="speed"
            variant="outline"
            size="sm"
            defaultValue={["steady"]}
          >
            <Toggle value="slow">Slow</Toggle>
            <Toggle value="steady">Steady</Toggle>
            <Toggle value="fast">Fast</Toggle>
          </ToggleGroup>
        </div>
        <Slider defaultValue={1222} min={1150} max={1260} format={celsius} locale="en-US">
          <SliderLabel>Peak</SliderLabel>
          <SliderValue />
        </Slider>
        <Field>
          <FieldLabel>Hold at peak</FieldLabel>
          <NumberField
            defaultValue={15}
            min={0}
            max={60}
            format={{ style: "unit", unit: "minute", unitDisplay: "short" }}
            locale="en-US"
          />
        </Field>
        <Label className="between">
          Message me at the peak <Switch defaultChecked />
        </Label>
        <div className="actions">
          <PopoverClose render={<Button variant="ghost" />}>Cancel</PopoverClose>
          <PopoverClose render={<Button />}>Save changes</PopoverClose>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function App() {
  return (
    <Tabs defaultValue="now" className="window">
      <header className="top">
        <Breadcrumbs>
          <BreadcrumbsList>
            <BreadcrumbsItem>
              <BreadcrumbsLink href="#">Kilns</BreadcrumbsLink>
            </BreadcrumbsItem>
            <BreadcrumbsSeparator />
            <BreadcrumbsItem>
              <BreadcrumbsPage>Kiln 2</BreadcrumbsPage>
            </BreadcrumbsItem>
          </BreadcrumbsList>
        </Breadcrumbs>
        <Badge variant="success">
          <Flame aria-hidden="true" /> Firing
        </Badge>
        <span className="push" />
        <TabsList aria-label="Kiln 2">
          <TabsTrigger value="now">Today</TabsTrigger>
          <TabsTrigger value="shelves">Shelves</TabsTrigger>
          <TabsTrigger value="log">Log</TabsTrigger>
        </TabsList>
        <Adjust />
      </header>

      <TabsContent value="now" className="now">
        <Card className="firing">
          <div className="glow">
            <Aurora blur={40} colors={["var(--ember)", "var(--glow-3)", "var(--glow-2)"]} />
          </div>
          <div className="reading">
            <strong>1,062°C</strong>
            <span>
              Glaze firing, 8 hours in
              <br />
              48°C behind the plan
            </span>
          </div>
          <LineChart
            data={firing}
            index="time"
            series={[
              { key: "measured", label: "Measured", color: "var(--chart-2)", area: true },
              { key: "plan", label: "Plan", color: "var(--muted-foreground)" },
            ]}
            label="Temperature of kiln 2 since 08:00"
            format={celsius}
            axisFormat={{ notation: "standard" }}
            locale="en-US"
            className="curve"
          />
        </Card>

        <Table className="queue">
          <TableHeader>
            <TableRow>
              <TableHead>Next firings</TableHead>
              <TableHead>Kiln</TableHead>
              <TableHead>Starts</TableHead>
              <TableHead>Booked by</TableHead>
              <TableHead>Load</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {queue.map((row) => (
              <TableRow key={row.name}>
                <TableCell className="name">{row.name}</TableCell>
                <TableCell>{row.kiln}</TableCell>
                <TableCell>{row.starts}</TableCell>
                <TableCell>
                  <span className="person">
                    <Avatar size="sm">
                      <AvatarFallback>{initials(row.person)}</AvatarFallback>
                    </Avatar>
                    {row.person}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="load">
                    <Progress value={row.load} aria-label={`Load of ${row.name}`} />
                    <span>{row.load}%</span>
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant={row.variant}>{row.status}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TabsContent>
    </Tabs>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
