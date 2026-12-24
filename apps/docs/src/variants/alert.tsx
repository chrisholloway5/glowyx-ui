import { Alert, AlertDescription, AlertTitle } from "glowyx-ui";
import { Archive } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/alert.ts";

export default function AlertVariant({ variant, icon }: CombinationOf<typeof item>) {
  // The default variant has no icon of its own.
  const own = variant === "default" ? <Archive aria-hidden="true" /> : undefined;
  return (
    <Alert variant={variant} icon={icon ? own : null} className="w-72">
      <AlertTitle>The backup is ready</AlertTitle>
      <AlertDescription>It holds all files up to noon.</AlertDescription>
    </Alert>
  );
}
