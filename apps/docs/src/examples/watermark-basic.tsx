import { Watermark } from "glowyx-ui";

export default function WatermarkBasic() {
  return (
    <Watermark
      text="Draft"
      className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-card-foreground text-sm leading-relaxed"
    >
      <h3 className="mb-3 font-semibold text-base">Rental agreement</h3>
      <p>
        The landlord lets the flat on the second floor from 1 March. The rent is due on the first
        working day of each month.
      </p>
      <p className="mt-3">
        Either side may end the agreement in writing, with notice of three months to the end of a
        month. Repairs under €80 are the tenant's to pay, up to €240 a year.
      </p>
    </Watermark>
  );
}
