import { Button, Card, UpgradeIllustration } from "glowyx-ui";

export default function ProductIllustrationsUpgrade() {
  return (
    <Card className="flex w-full max-w-2xl flex-row flex-wrap items-center justify-center gap-x-8 gap-y-4 p-6">
      <UpgradeIllustration tone="warm" className="shrink-0" />
      <div className="flex min-w-0 flex-1 basis-56 flex-col items-start gap-3">
        <h3 className="font-semibold text-lg">Room for the whole team</h3>
        <p className="text-muted-foreground text-sm">
          You have used all five seats. The next plan has twenty, and everything you made stays as
          it is.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button>Compare plans</Button>
          <Button variant="ghost">Not now</Button>
        </div>
      </div>
    </Card>
  );
}
