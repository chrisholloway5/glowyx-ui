import { SplitLayout, SplitLayoutAside, SplitLayoutMain } from "glowyx-ui";

export default function SplitLayoutBasic() {
  return (
    <SplitLayout asideWidth="14rem" stackBelow="sm" divided className="max-w-3xl">
      <SplitLayoutMain render={<article />} className="space-y-4 leading-7">
        <h3 className="font-semibold text-2xl">How to read a tide table</h3>
        <p>
          The first column is the time, the second the height of the water above the lowest it ever
          gets. Between two high tides there are a little more than twelve hours, so each day is
          almost an hour later than the last.
        </p>
        <p>
          For a walk on the sand, leave two hours before low water. You go out with the tide and are
          back before it turns.
        </p>
      </SplitLayoutMain>
      <SplitLayoutAside
        aria-label="Notes"
        className="space-y-3 text-muted-foreground text-sm leading-6"
      >
        <p>
          <strong className="font-medium text-foreground">Spring tide</strong> has nothing to do
          with the season. It comes at full and new moon, when the water rises highest.
        </p>
        <p>
          <strong className="font-medium text-foreground">Summer time</strong> isn't in most printed
          tables. Add an hour from April to October.
        </p>
      </SplitLayoutAside>
    </SplitLayout>
  );
}
