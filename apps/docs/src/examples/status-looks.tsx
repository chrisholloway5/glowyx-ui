import { Status } from "glowyx-ui";

const variants = ["dot", "icon", "soft", "outline"] as const;

export default function StatusLooks() {
  return (
    <div className="flex flex-col gap-4">
      {variants.map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Status variant={variant} tone="success">
            Paid
          </Status>
          <Status variant={variant} tone="warning">
            Due today
          </Status>
          <Status variant={variant} tone="error">
            Overdue
          </Status>
          <Status variant={variant}>Draft</Status>
        </div>
      ))}
    </div>
  );
}
