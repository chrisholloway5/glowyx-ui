import { Badge, Button, ThemeScope, type ThemeSettings } from "glowyx-ui";

interface Customer {
  name: string;
  plan: string;
  /** Kept with the customer, as a word. */
  brand: ThemeSettings["brand"];
}

const customers: Customer[] = [
  { name: "Kestrel Ferries", plan: "Bookings for 12 boats", brand: "sky" },
  { name: "Orchard Bakery", plan: "Orders from 4 shops", brand: "vermilion" },
  { name: "Fern & Moss", plan: "Visits to 300 gardens", brand: "green" },
];

export default function PresetBrandCustomers() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-3">
      {customers.map(({ name, plan, brand }) => (
        <ThemeScope
          key={name}
          brand={brand}
          className="flex flex-col items-start gap-3 rounded-lg border border-border bg-card p-5 text-card-foreground"
        >
          <Badge>{brand}</Badge>
          <div>
            <p className="font-semibold">{name}</p>
            <p className="text-muted-foreground text-sm">{plan}</p>
          </div>
          <Button size="sm">Open</Button>
        </ThemeScope>
      ))}
    </div>
  );
}
