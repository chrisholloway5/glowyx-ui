import { Button, ButtonGroup } from "glowyx-ui";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function ButtonGroupBasic() {
  return (
    <ButtonGroup aria-label="Week">
      <Button variant="outline">
        <ChevronLeft aria-hidden="true" className="rtl:rotate-180" />
        Previous
      </Button>
      <Button variant="outline">Today</Button>
      <Button variant="outline">
        Next
        <ChevronRight aria-hidden="true" className="rtl:rotate-180" />
      </Button>
    </ButtonGroup>
  );
}
