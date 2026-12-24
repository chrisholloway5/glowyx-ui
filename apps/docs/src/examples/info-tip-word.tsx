import { InfoTip } from "glowyx-ui";

export default function InfoTipWord() {
  return (
    <p className="max-w-md text-sm leading-relaxed">
      The price includes <InfoTip text="VAT">Value added tax, 19% for this order.</InfoTip>. We send
      the goods <InfoTip text="carriage paid">We pay for the transport to your door.</InfoTip>{" "}
      within three working days.
    </p>
  );
}
