import { Input, Label } from "glowyx-ui";

export default function LabelBasic() {
  return (
    <div className="grid w-full max-w-sm gap-1.5">
      <Label htmlFor="label-name">Name</Label>
      <Input id="label-name" autoComplete="name" />
    </div>
  );
}
