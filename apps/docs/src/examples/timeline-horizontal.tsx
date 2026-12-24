import { Timeline } from "glowyx-ui";

export default function TimelineHorizontal() {
  return (
    <Timeline
      orientation="horizontal"
      marker="icon"
      label="Phases of the project"
      className="w-full"
      items={[
        { id: "brief", title: "Brief", time: "January", state: "done" },
        { id: "design", title: "Design", time: "February to March", state: "done" },
        {
          id: "build",
          title: "Building",
          time: "April to June",
          description: "The ground floor is finished.",
          state: "current",
        },
        { id: "check", title: "Inspection", time: "July", state: "upcoming" },
        { id: "move", title: "Moving in", time: "August", state: "upcoming" },
      ]}
    />
  );
}
