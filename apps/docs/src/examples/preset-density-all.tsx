import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  FieldLabel,
  Form,
  Input,
  Label,
  Switch,
} from "glowyx-ui";

const densities = ["density-compact", "density-cozy", "density-normal", "density-touch"];

export default function PresetDensityAll() {
  return (
    <div className="grid w-full items-start gap-6 sm:grid-cols-2">
      {densities.map((name) => (
        <Card key={name} className={name}>
          <CardHeader>
            <CardTitle className="font-mono text-sm">{name}</CardTitle>
          </CardHeader>
          <CardContent>
            <Form>
              <Field name="table">
                <FieldLabel>Table</FieldLabel>
                <Input defaultValue="12, by the window" autoComplete="off" />
              </Field>
              <Label>
                <Switch defaultChecked /> Send to the kitchen
              </Label>
              <div className="flex flex-wrap gap-2">
                <Button>Order</Button>
                <Button variant="outline">Split</Button>
              </div>
            </Form>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
