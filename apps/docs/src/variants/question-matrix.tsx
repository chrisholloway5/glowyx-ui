import { QuestionMatrix } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type questionMatrix from "../content/items/question-matrix.ts";

const rows = [
  { value: "price", label: "The price is fair" },
  { value: "staff", label: "The staff were kind" },
  { value: "wait", label: "The wait was short" },
];
const columns = [
  { value: "no", label: "Disagree" },
  { value: "so", label: "Neither" },
  { value: "yes", label: "Agree" },
];

export default function QuestionMatrixVariant({
  type,
  layout,
  size,
  lines,
  state,
}: CombinationOf<typeof questionMatrix>) {
  const isPartly = state === "partly answered";
  const shared = {
    "aria-label": "Your visit",
    rows,
    columns,
    layout,
    size,
    stripes: lines === "striped",
    disabled: state === "disabled",
    errors: state === "invalid" ? { staff: "This needs an answer" } : undefined,
    className: layout === "cards" ? "w-72 max-w-full" : "w-[36rem] max-w-full",
  } as const;
  if (type === "checkbox") {
    return (
      <QuestionMatrix
        {...shared}
        type="checkbox"
        defaultValue={isPartly ? { price: ["so", "yes"] } : undefined}
      />
    );
  }
  if (type === "text") return <QuestionMatrix {...shared} type="text" />;
  if (type === "number") return <QuestionMatrix {...shared} type="number" />;
  return (
    <QuestionMatrix
      {...shared}
      type={type}
      defaultValue={isPartly ? { price: "yes" } : undefined}
    />
  );
}
