import { Aurora, PaymentCard } from "glowyx-ui";

export default function PaymentCardMovingLight() {
  return (
    <PaymentCard
      size="lg"
      variant="dark"
      label="Virtual card"
      issuer="Night Owl"
      last4="1906"
      name="Priya Nair"
      expires="2031-02"
      background={<Aurora />}
    />
  );
}
