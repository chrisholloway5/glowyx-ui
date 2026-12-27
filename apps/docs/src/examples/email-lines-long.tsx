import { EmailFrame, EmailHeading, EmailLines, EmailSection, EmailTotals } from "glowyx-ui";

const seeds = [
  "Beetroot",
  "Broad bean",
  "Carrot",
  "Chard",
  "Courgette",
  "Dill",
  "Fennel",
  "Kale",
  "Leek",
  "Lettuce",
  "Parsley",
  "Radish",
  "Spinach",
  "Sweet pea",
];

export default function EmailLinesLong() {
  return (
    <EmailFrame title="Your seeds for spring" className="w-full">
      <EmailSection>
        <EmailHeading>Your seeds for spring</EmailHeading>
        <EmailLines
          currency="GBP"
          locale="en-GB"
          limit={4}
          moreHref="https://fernyard.example/orders/77"
          items={seeds.map((name) => ({ name, total: "2.40" }))}
        />
        <EmailTotals
          currency="GBP"
          locale="en-GB"
          rows={[{ label: "Total", amount: "33.60", strong: true }]}
        />
      </EmailSection>
    </EmailFrame>
  );
}
