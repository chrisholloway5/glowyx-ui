import { Button, Truncate } from "glowyx-ui";
import { GitBranch } from "lucide-react";

export default function TruncateInAButton() {
  return (
    <Button variant="outline" className="max-w-56">
      <GitBranch aria-hidden="true" />
      <Truncate at="middle" keepEnd={10}>
        fix/round-totals-before-tax-in-the-basket
      </Truncate>
    </Button>
  );
}
