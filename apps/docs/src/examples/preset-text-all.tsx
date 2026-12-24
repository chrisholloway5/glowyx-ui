import { Badge, Button, Field, FieldLabel, Input } from "glowyx-ui";

const sizes = ["letters-small", "letters-normal", "letters-large", "letters-largest"];

export default function PresetTextAll() {
  return (
    <div className="grid w-full gap-x-8 gap-y-10 sm:grid-cols-2">
      {sizes.map((name) => (
        <div key={name} className={`${name} flex flex-col items-start gap-3`}>
          <p className="font-mono text-muted-foreground text-xs">{name}</p>
          <div className="flex items-center gap-2">
            <p className="font-semibold text-lg">Your order</p>
            <Badge variant="secondary">Paid</Badge>
          </div>
          <p className="text-sm">It is on its way, and arrives between 9 and 12 on Thursday.</p>
          <Field>
            <FieldLabel>Note for the driver</FieldLabel>
            <Input placeholder="Ring twice" autoComplete="off" />
          </Field>
          <Button>Save the note</Button>
        </div>
      ))}
    </div>
  );
}
