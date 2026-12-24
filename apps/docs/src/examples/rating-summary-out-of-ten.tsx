import { RatingSummary } from "glowyx-ui";

export default function RatingSummaryOutOfTen() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <RatingSummary
        max={10}
        size="sm"
        distribution={{ 10: 402, 9: 655, 8: 512, 7: 190, 6: 74, 5: 31, 4: 12, 3: 5, 2: 2, 1: 9 }}
      />
      <RatingSummary layout="inline" max={10} average={8.7} count={14892} />
    </div>
  );
}
