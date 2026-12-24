import { Timeline } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type timeline from "../content/items/timeline.ts";

export default function TimelineVariant(props: CombinationOf<typeof timeline>) {
  return (
    <Timeline
      {...props}
      items={[
        { id: "1", title: "Paid", time: "Monday", state: "done" },
        { id: "2", title: "Sent", time: "Tuesday", state: "current" },
        { id: "3", title: "Delivered", state: "upcoming" },
      ]}
      className={props.orientation === "horizontal" ? "w-72" : "w-44"}
    />
  );
}
