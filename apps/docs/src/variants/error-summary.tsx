import { ErrorSummary } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type errorSummary from "../content/items/error-summary.ts";

const errors = [
  { label: "Name", message: "Enter your name.", href: "#name" },
  { label: "Email", message: "Enter an address with an @.", href: "#email" },
  { label: "Postcode", message: "Enter five digits.", href: "#postcode" },
  { label: "City", message: "Enter a city.", href: "#city" },
  { label: "Phone", message: "Enter a number we can call.", href: "#phone" },
];

const counts = { one: 1, several: 3, many: 5 };

export default function ErrorSummaryVariant({
  variant,
  size,
  errors: many,
}: CombinationOf<typeof errorSummary>) {
  return (
    <ErrorSummary
      variant={variant}
      size={size}
      errors={errors.slice(0, counts[many])}
      max={many === "many" ? 3 : undefined}
    />
  );
}
