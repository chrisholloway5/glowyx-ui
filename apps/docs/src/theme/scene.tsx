"use client";

import {
  Aurora,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldDescription,
  FieldLabel,
  GradientText,
  Input,
  LineChart,
  Progress,
  ProgressLabel,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Toggle,
  ToggleGroup,
  toast,
} from "glowyx-ui";

const weeks = [
  { week: "3 Nov", throwing: 14, building: 9, glazing: 6 },
  { week: "10 Nov", throwing: 16, building: 11, glazing: 5 },
  { week: "17 Nov", throwing: 15, building: 13, glazing: 8 },
  { week: "24 Nov", throwing: 18, building: 12, glazing: 9 },
  { week: "1 Dec", throwing: 17, building: 15, glazing: 7 },
  { week: "8 Dec", throwing: 20, building: 14, glazing: 11 },
];

const bookings = [
  { name: "Ines Moreau", places: 2, status: "Paid", variant: "success" },
  { name: "Tomás Reyes", places: 1, status: "Owes", variant: "warning" },
  { name: "Priya Shah", places: 1, status: "New", variant: "info" },
  { name: "Jonah Weiss", places: 3, status: "Bounced", variant: "error" },
] as const;

const levels = [
  { value: "beginner", label: "Beginners" },
  { value: "improver", label: "Improvers" },
  { value: "open", label: "Open studio" },
];

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

/** At twice the text size a phone has no room for the words on one line. */
const roomy = "h-auto min-h-10 max-w-full whitespace-normal py-2";

function BookingDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<Button className={roomy} />}>Take a booking</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Take a booking</DialogTitle>
          <DialogDescription>Two places are left on Friday.</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel>Name</FieldLabel>
          <Input autoComplete="off" />
        </Field>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <DialogClose
            render={<Button />}
            onClick={() => toast.success("Booked", { description: "One place is left on Friday." })}
          >
            Book the place
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** One screen of an app: a pottery studio's bookings. It touches every token that changes. */
export function Scene() {
  return (
    <section aria-label="Preview" className="flex min-w-0 flex-col gap-5 lg:flex-1">
      <Card className="relative isolate overflow-hidden">
        <Aurora blur={48} paused />
        <CardHeader>
          <CardTitle
            render={
              <h2>
                <GradientText paused>Friday throwing</GradientText>
              </h2>
            }
            className="font-extrabold font-stretch-expanded text-3xl tracking-tight"
          />
          <CardDescription className="text-foreground">
            Kiln Lane studio, 18:30 to 20:30
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <Progress value={18} max={20} className="max-w-sm">
            <ProgressLabel>18 of 20 places taken</ProgressLabel>
          </Progress>
          <div className="flex flex-wrap gap-2">
            <BookingDialog />
            <Button
              variant="secondary"
              className={roomy}
              onClick={() => toast.info("Reminder sent", { description: "18 people will get it." })}
            >
              Remind the class
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-5">
        <Card className="min-w-0 flex-[3_1_min(100%,24rem)]">
          <CardHeader>
            <CardTitle render={<h2>Places booked</h2>} />
          </CardHeader>
          <CardContent>
            <LineChart
              data={weeks}
              index="week"
              series={[
                { key: "throwing", label: "Throwing", area: true },
                { key: "building", label: "Hand-building" },
                { key: "glazing", label: "Glazing" },
              ]}
              label="Places booked each week, by class"
              indexLabel="Week"
              locale="en-GB"
              className="xl:min-h-72"
            />
          </CardContent>
        </Card>
        <Card className="min-w-0 flex-[1_1_min(100%,18rem)]">
          <CardHeader>
            <CardTitle render={<h2>Class settings</h2>} />
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <Field>
              <FieldLabel>Level</FieldLabel>
              <Select items={levels} defaultValue="beginner">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {levels.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <ToggleGroup
              aria-label="Days it runs"
              multiple
              size="icon"
              variant="outline"
              defaultValue={["Wednesday", "Friday"]}
              className="flex-wrap"
            >
              {days.map((day) => (
                <Toggle key={day} value={day} aria-label={day} title={day}>
                  {day.charAt(0)}
                </Toggle>
              ))}
            </ToggleGroup>
            <Field>
              <FieldLabel>
                <Switch defaultChecked /> Waiting list
              </FieldLabel>
              <FieldDescription className="ps-12">Fills a place that comes free.</FieldDescription>
            </Field>
            <Button variant="outline" onClick={() => toast.success("Class settings saved")}>
              Save
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle render={<h2 id="newest-bookings">Friday&apos;s newest bookings</h2>} />
        </CardHeader>
        <CardContent>
          <Table aria-labelledby="newest-bookings">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-end">Places</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map(({ name, places, status, variant }) => (
                <TableRow key={name}>
                  <TableCell>{name}</TableCell>
                  <TableCell>
                    <Badge variant={variant}>{status}</Badge>
                  </TableCell>
                  <TableCell className="text-end">{places}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </section>
  );
}
