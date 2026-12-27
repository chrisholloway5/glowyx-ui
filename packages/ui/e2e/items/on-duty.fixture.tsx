import { OnDuty } from "glowyx-ui";

export function Long() {
  return (
    <OnDuty
      duty={{
        label: "Night desk",
        now: {
          id: "a",
          name: "Wolfeschlegelsteinhausenbergerdorffwelchevoralternwarengewissenhaft",
          phone: "+44 20 7946 0000",
          href: "mailto:desk@example.com",
        },
        until: "2026-05-04T22:00:00Z",
      }}
      onStandIn={() => {}}
      now="2026-05-04T12:00:00Z"
      locale="en-GB"
      timeZone="Asia/Kolkata"
    />
  );
}
