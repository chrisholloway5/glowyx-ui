import { Timeline } from "glowyx-ui";

export default function TimelineOrder() {
  return (
    <Timeline
      label="Your order"
      items={[
        {
          id: "paid",
          title: "Paid",
          time: "Monday, 09:12",
          dateTime: "2026-12-21T09:12",
          state: "done",
        },
        {
          id: "packed",
          title: "Packed",
          time: "Monday, 15:40",
          dateTime: "2026-12-21T15:40",
          state: "done",
        },
        {
          id: "way",
          title: "On its way",
          time: "Since Tuesday, 07:05",
          dateTime: "2026-12-22T07:05",
          description: "The parcel left the depot in Leeds.",
          state: "current",
        },
        { id: "delivered", title: "Delivered", description: "By Thursday", state: "upcoming" },
      ]}
    />
  );
}
