import { TransferDetails } from "glowyx-ui";

export default function TransferDetailsPrinted() {
  return (
    <section
      aria-labelledby="bill-title"
      className="w-full max-w-2xl rounded-md border border-border bg-card p-6 text-card-foreground"
    >
      <h3 id="bill-title" className="m-0 font-semibold text-lg">
        Invoice 2027-0118
      </h3>
      <p className="mt-1 mb-6 text-muted-foreground text-sm">
        Repair of a garden bench, 3 June 2027
      </p>
      <TransferDetails
        variant="plain"
        size="sm"
        name="Lindenhof Garden Supplies"
        iban="DE89 3704 0044 0532 0130 00"
        bic="COBADEFFXXX"
        amount="230.00"
        currency="EUR"
        locale="en-IE"
        reference="RF18 5390 0754 7034"
        due="2027-07-03"
        labels={{ waiting: "Please pay by bank transfer." }}
      />
    </section>
  );
}
