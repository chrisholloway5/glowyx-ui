import { Sparkline } from "glowyx-ui";

/** Goals more than the other side, over twenty games. */
const games = [2, 1, -1, 3, 0, 1, -2, -1, 1, 2, 1, 0, -1, 2, 4, 1, -1, 1, 2, 1];

export default function SparklineWinLoss() {
  return (
    <p className="flex flex-wrap items-center gap-3">
      <span className="font-medium">Harbour United</span>
      <Sparkline
        variant="win-loss"
        size="lg"
        tone="sign"
        mark="none"
        data={games}
        summary
        text={{ winLoss: "{above} won, {below} lost, {zero} drawn" }}
      />
      <span className="text-muted-foreground text-sm">13 won, 5 lost, 2 drawn</span>
    </p>
  );
}
