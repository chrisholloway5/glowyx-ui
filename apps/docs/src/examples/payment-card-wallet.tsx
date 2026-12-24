import { PaymentCard, PaymentMark } from "glowyx-ui";

const cards = [
  { issuer: "Joint account", last4: "7310", expires: "2028-09", variant: "dark" },
  { issuer: "Travel", last4: "0005", expires: "2029-01", variant: "primary", numberLength: 15 },
  { issuer: "Everyday", last4: "4242", expires: "2030-04", variant: "surface" },
] as const;

export default function PaymentCardWallet() {
  return (
    <ul aria-label="Your cards" className="flex w-full max-w-75 flex-col">
      {cards.map((card) => (
        <li key={card.last4} className="not-first:-mt-[48%]">
          <PaymentCard {...card} name="Aylin Demir" mark={<PaymentMark size="sm" />} />
        </li>
      ))}
    </ul>
  );
}
