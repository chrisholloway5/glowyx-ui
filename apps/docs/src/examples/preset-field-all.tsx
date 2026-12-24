import {
  Field,
  FieldLabel,
  Form,
  Input,
  NumberField,
  Select,
  SelectContent,
  SelectFieldLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "glowyx-ui";

const looks = ["fields-outline", "fields-filled", "fields-underline", "fields-plain"];
const rooms = [
  { value: "garden", label: "Garden room" },
  { value: "attic", label: "Attic" },
];

export default function PresetFieldAll() {
  return (
    <div className="grid w-full gap-x-8 gap-y-10 sm:grid-cols-2">
      {looks.map((name) => (
        <Form key={name} aria-label={name} className={name}>
          <p className="font-mono text-muted-foreground text-xs">{name}</p>
          <Field name="guest">
            <FieldLabel>Guest</FieldLabel>
            <Input defaultValue="Ana Silva" autoComplete="off" />
          </Field>
          <Field>
            <Select items={rooms} defaultValue="garden">
              <SelectFieldLabel>Room</SelectFieldLabel>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {rooms.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field name="nights">
            <FieldLabel>Nights</FieldLabel>
            <NumberField defaultValue={3} min={1} />
          </Field>
          <Field name="note">
            <FieldLabel>Note</FieldLabel>
            <Textarea rows={2} placeholder="Late arrival, a cot" />
          </Field>
        </Form>
      ))}
    </div>
  );
}
