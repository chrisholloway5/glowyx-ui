import {
  EmailButton,
  EmailFrame,
  EmailHeading,
  EmailLines,
  EmailSection,
  EmailText,
  EmailTotals,
} from "glowyx-ui";

const money = { currency: "EUR", locale: "en-IE" } as const;

/** Yours are addresses of files: "https://alder.example/shirt.jpg". */
const picture = (ground: string, shape: string, drawing: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><path fill="${ground}" d="M0 0h56v56H0z"/><path fill="${shape}" d="${drawing}"/></svg>`,
  )}`;
const shirt = picture(
  "#dfe8e2",
  "#5b7f6c",
  "M20 12l-10 6 4 9 4-2v19h20V25l4 2 4-9-10-6c-3 4-13 4-16 0z",
);
const mug = picture(
  "#f1e4d8",
  "#b0603a",
  "M14 18h22v4h4a6 6 0 0 1 0 14h-4a8 8 0 0 1-8 6h-6a8 8 0 0 1-8-8zM36 26v6h3a3 3 0 0 0 0-6z",
);

export default function EmailLinesBasic() {
  return (
    <EmailFrame title="Thank you for your order" className="w-full">
      <EmailSection>
        <EmailHeading>Thank you for your order</EmailHeading>
        <EmailText>We pack it today. This is what comes to you:</EmailText>
        <EmailLines
          {...money}
          items={[
            {
              name: "Linen shirt",
              detail: "Size M, moss",
              quantity: 2,
              total: "88.00",
              image: shirt,
              href: "https://alder.example/linen-shirt",
            },
            { name: "Stoneware mug", detail: "Rust", total: "18.50", image: mug },
          ]}
        />
        <EmailTotals
          {...money}
          rows={[
            { label: "Goods", amount: "106.50" },
            { label: "Delivery", text: "Free" },
            { label: "Total, with 19.91 VAT", amount: "106.50", strong: true },
          ]}
        />
        <EmailButton href="https://alder.example/orders/2041">See your order</EmailButton>
      </EmailSection>
    </EmailFrame>
  );
}
