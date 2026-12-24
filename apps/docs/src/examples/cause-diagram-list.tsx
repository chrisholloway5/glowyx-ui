import { CauseDiagram } from "glowyx-ui";

export default function CauseDiagramList() {
  return (
    <CauseDiagram
      layout="list"
      problem="Sign-ups fell in June"
      causes={[
        {
          id: "page",
          label: "Page",
          items: ["The form asks for a phone number", "Slow on older phones"],
        },
        { id: "price", label: "Price", items: ["The free plan is hard to find"] },
        {
          id: "traffic",
          label: "Traffic",
          items: [{ label: "The newsletter went out late", mark: "confirmed" }],
        },
      ]}
      className="w-full max-w-sm"
    />
  );
}
