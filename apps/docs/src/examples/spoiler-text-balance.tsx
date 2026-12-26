import { SpoilerText } from "glowyx-ui";

export default function SpoilerTextBalance() {
  return (
    <div className="w-full max-w-xs rounded-lg border border-border bg-card p-6 text-card-foreground">
      <p className="text-muted-foreground text-sm">Savings</p>
      <p className="mt-1 font-semibold text-2xl tabular-nums">
        <SpoilerText variant="blur" hideAgain label="Show the balance" hideLabel="Hide the balance">
          €4,182.60
        </SpoilerText>
      </p>
    </div>
  );
}
