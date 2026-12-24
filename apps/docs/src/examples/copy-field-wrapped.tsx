import { CopyField } from "glowyx-ui";

export default function CopyFieldWrapped() {
  return (
    <CopyField
      label="command"
      wrap
      className="w-full max-w-sm"
      value="curl https://api.example.com/v1/orders --header 'Accept: application/json' --data 'status=open' --data 'limit=50'"
    />
  );
}
