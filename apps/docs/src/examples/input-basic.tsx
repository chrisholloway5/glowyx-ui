import { Input } from "glowyx-ui";

export default function InputBasic() {
  return (
    <label className="grid w-full max-w-sm gap-1.5 font-medium text-sm">
      Email
      <Input type="email" autoComplete="email" placeholder="you@example.com" />
    </label>
  );
}
