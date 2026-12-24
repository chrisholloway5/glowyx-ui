import {
  BarChart,
  BrowserFrame,
  BrowserFrameScreen,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "glowyx-ui";

const figures = [
  { label: "Loaves today", value: "412", note: "38 more than last Thursday" },
  { label: "Still in the oven", value: "64", note: "Ready at 10:40" },
  { label: "Orders to pack", value: "17", note: "3 leave before noon" },
];

const week = [
  { day: "Mon", loaves: 318 },
  { day: "Tue", loaves: 342 },
  { day: "Wed", loaves: 371 },
  { day: "Thu", loaves: 412 },
  { day: "Fri", loaves: 455 },
  { day: "Sat", loaves: 610 },
];

export default function BrowserFrameLive() {
  return (
    <BrowserFrame
      bar="tabs"
      tabs={[{ title: "Today at the bakery" }, { title: "Deliveries" }, { title: "Recipes" }]}
      glow
      label="A bakery's dashboard in a browser"
      className="max-w-2xl"
    >
      {/* Laid out 1200px wide, then made smaller as a whole. */}
      <BrowserFrameScreen screenWidth={1200} ratio={16 / 10}>
        <div className="flex h-full flex-col gap-8 p-12">
          <p className="font-semibold text-4xl">Good morning</p>
          <div className="grid grid-cols-3 gap-6">
            {figures.map(({ label, value, note }) => (
              <Card key={label}>
                <CardHeader>
                  <CardDescription className="text-lg">{label}</CardDescription>
                  <CardTitle className="text-4xl">{value}</CardTitle>
                </CardHeader>
                <CardContent className="text-lg text-muted-foreground">{note}</CardContent>
              </Card>
            ))}
          </div>
          <BarChart
            label="Loaves sold each day this week"
            data={week}
            index="day"
            series={[{ key: "loaves", label: "Loaves" }]}
            locale="en-US"
            className="min-h-0 flex-1"
          />
        </div>
      </BrowserFrameScreen>
    </BrowserFrame>
  );
}
