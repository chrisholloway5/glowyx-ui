import { PaymentCard, PaymentCardNumber } from "glowyx-ui";

export default function PaymentCardStates() {
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex flex-wrap justify-center gap-4">
        <PaymentCard
          size="sm"
          variant="gradient"
          issuer="Old one"
          last4="6620"
          name="Tomás Rey"
          expires="2024-08"
        />
        <PaymentCard
          size="sm"
          variant="primary"
          issuer="Everyday"
          last4="4242"
          name="Tomás Rey"
          expires="2030-04"
          status="frozen"
        />
        <PaymentCard size="sm" last4="" status="loading" />
      </div>
      <p className="text-sm">
        Paying with <PaymentCardNumber last4="4242" short />
      </p>
    </div>
  );
}
