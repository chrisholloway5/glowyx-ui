import { ProcessStep, ProcessStepMeta, ProcessSteps, ProcessStepTitle } from "glowyx-ui";

const tables = [
  "Countries",
  "Currencies",
  "Tax rates",
  "Warehouses",
  "Suppliers",
  "Products",
  "Pictures",
  "Prices",
  "Customers",
  "Addresses",
  "Orders",
  "Invoices",
  "Payments",
  "Returns",
];
const current = 9;

export default function ProcessStepsLong() {
  return (
    <ProcessSteps density="compact" foldDone label="Move to the new shop" className="max-w-sm">
      {tables.map((table, i) => (
        <ProcessStep
          key={table}
          status={i < current ? "done" : i === current ? "running" : "pending"}
          progress={i === current ? 72 : undefined}
        >
          <ProcessStepTitle>{table}</ProcessStepTitle>
          {i === current && <ProcessStepMeta>8,640 of 12,000</ProcessStepMeta>}
        </ProcessStep>
      ))}
    </ProcessSteps>
  );
}
