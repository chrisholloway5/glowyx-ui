import { PaymentMark } from "glowyx-ui";

/** Stands in for the file you get from the owner of the brand. */
function OfficialMark() {
  return (
    <svg viewBox="0 0 48 30" aria-hidden="true">
      <path d="M10 24V14h6v10zM21 24V9h6v15zM32 24V4h6v20z" fill="#0b6e4f" />
    </svg>
  );
}

export default function PaymentMarkYourOwn() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      {(["sm", "md", "lg"] as const).map((size) => (
        <span key={size} className="inline-flex items-center gap-2">
          <PaymentMark size={size} label="Example Pay">
            <OfficialMark />
          </PaymentMark>
          <PaymentMark size={size} kind="wallet" label="Wallet" />
          {/* As `alt` is empty, the label names it. This file is missing, so the icon shows. */}
          <PaymentMark size={size} kind="bank" label="Example Bank">
            {/* biome-ignore lint/performance/noImgElement: a framework's image component takes the same props. */}
            <img src="data:image/png;base64,AAAA" alt="" />
          </PaymentMark>
        </span>
      ))}
    </div>
  );
}
