import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DeviceFrame,
  DeviceFrameScreen,
} from "glowyx-ui";

const courses = [
  { name: "Bread for beginners", when: "Saturday, 10 to 13", left: "4 places left" },
  { name: "Sourdough, step by step", when: "Sunday, 9 to 15", left: "Full" },
  { name: "Buns and plaits", when: "Wednesday, 18 to 21", left: "7 places left" },
  { name: "Rye and whole grain", when: "Friday, 17 to 21", left: "2 places left" },
  { name: "Pizza at home", when: "Saturday, 16 to 19", left: "9 places left" },
  { name: "Baking with children", when: "Sunday, 14 to 17", left: "5 places left" },
];

export default function DeviceFrameLivePage() {
  return (
    <DeviceFrame
      device="laptop"
      size="lg"
      finish="light"
      label="The website of a baking school, with its courses for the week"
    >
      {/* Laid out 1280px wide, then made smaller as a whole. */}
      <DeviceFrameScreen screenWidth={1280} scroll>
        <div className="flex flex-col gap-12 px-20 py-10">
          <div className="flex items-center gap-8">
            <p className="me-auto font-semibold text-xl">Flour &amp; Water</p>
            <span className="text-muted-foreground">Courses</span>
            <span className="text-muted-foreground">Vouchers</span>
            <Button>Book a place</Button>
          </div>
          <div className="flex flex-col gap-4">
            <p className="max-w-2xl font-semibold text-6xl tracking-tight">
              Learn to bake good bread
            </p>
            <p className="max-w-xl text-muted-foreground text-xl">
              Small classes in a real bakery. You take home what you made, and the recipe.
            </p>
          </div>
          {/* A container query sees the 1280px of the laptop. A media query would see your window. */}
          <div className="grid @3xl:grid-cols-3 gap-6">
            {courses.map(({ name, when, left }) => (
              <Card key={name}>
                <CardHeader>
                  <CardTitle>{name}</CardTitle>
                  <CardDescription>{when}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Badge variant="secondary">{left}</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="flex flex-col gap-3 rounded-3xl bg-muted p-12">
            <p className="font-semibold text-3xl">Bring nothing but time</p>
            <p className="max-w-2xl text-lg text-muted-foreground">
              Flour, aprons and coffee are here. The ovens are hot from eight in the morning, and
              the tram stops at the door.
            </p>
          </div>
        </div>
      </DeviceFrameScreen>
    </DeviceFrame>
  );
}
