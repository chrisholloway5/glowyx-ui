import { Input } from "glowyx-ui";

export default function InputInvalid() {
  return (
    <div className="grid w-full max-w-sm gap-1.5">
      <label htmlFor="username" className="font-medium text-sm">
        Username
      </label>
      <Input
        id="username"
        defaultValue="glowyx ui"
        aria-invalid
        aria-describedby="username-error"
      />
      <p id="username-error" className="text-destructive text-sm">
        Use letters, numbers and hyphens only.
      </p>
    </div>
  );
}
