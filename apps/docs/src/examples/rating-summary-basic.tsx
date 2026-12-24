import { RatingSummary } from "glowyx-ui";

export default function RatingSummaryBasic() {
  return (
    <RatingSummary
      layout="split"
      distribution={{ 5: 218, 4: 62, 3: 19, 2: 6, 1: 7 }}
      className="w-full max-w-lg"
    />
  );
}
