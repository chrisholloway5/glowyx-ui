import { Price, RatingSummary } from "glowyx-ui";

export default function RatingSummaryInline() {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="font-semibold text-lg">Rain jacket</h3>
      <RatingSummary layout="inline" average={4.6} count={312} countHref="#rating-summary-inline" />
      <Price value="129.00" currency="EUR" locale="en-IE" />
    </div>
  );
}
