import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Form,
  Input,
  Textarea,
} from "glowyx-ui";

const corners = [
  "corners-square",
  "corners-sharp",
  "corners-small",
  "corners-medium",
  "corners-round",
  "corners-large",
  "corners-pill",
];

export default function PresetRadiusAll() {
  return (
    <div className="grid w-full gap-6 sm:grid-cols-2">
      {corners.map((name) => (
        <Card key={name} className={name}>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center justify-between gap-2 font-mono text-sm">
              {name} <Badge variant="secondary">New</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form>
              <Field name="name">
                <FieldLabel>Name</FieldLabel>
                <Input defaultValue="Ana Silva" autoComplete="off" />
              </Field>
              <Field name="note">
                <FieldLabel>Note</FieldLabel>
                <Textarea defaultValue="Ring twice, the bell is quiet." rows={2} />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button>Save</Button>
                <Button variant="outline">Cancel</Button>
              </div>
            </Form>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
