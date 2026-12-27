import { Button, CustomerCard, CustomerCardFacts } from "glowyx-ui";

export default function CustomerCardNarrow() {
  return (
    <div className="max-w-64">
      <CustomerCard name="+49 30 1234 5678" unknown size="sm">
        <CustomerCardFacts
          items={[
            { label: "Called", value: "Twice today" },
            { label: "Last mail from", value: "orders.department@harbour-books.example" },
          ]}
        />
        <Button size="sm" variant="outline">
          Add as a customer
        </Button>
      </CustomerCard>
    </div>
  );
}
