import { CountUp } from "glowyx-ui";

export default function CountUpBigNumber() {
  return (
    <p className="flex flex-col items-center gap-2 text-center">
      <CountUp
        value={12480}
        className="font-extrabold font-stretch-expanded text-5xl tracking-tight"
      />
      <span className="text-muted-foreground">deploys this month</span>
    </p>
  );
}
