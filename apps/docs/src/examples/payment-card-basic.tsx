import { PaymentCard, PaymentMark } from "glowyx-ui";

export default function PaymentCardBasic() {
  return (
    <PaymentCard
      label="Debit card"
      issuer="Fjord Bank"
      last4="4242"
      name="Mara Klein"
      expires="2029-04"
      mark={<PaymentMark />}
    />
  );
}
