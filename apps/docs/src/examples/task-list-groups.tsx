import { TaskList, TaskListGroup, TaskListItem, TaskListSummary } from "glowyx-ui";

export default function TaskListGroups() {
  return (
    <TaskList variant="cards" className="max-w-xl">
      <TaskListSummary />
      <TaskListGroup heading="About you" headingLevel={3}>
        <TaskListItem title="Contact details" href="#contact" status="done" />
        <TaskListItem title="Your training" href="#training" status="done" />
        <TaskListItem
          title="Two references"
          href="#references"
          hint="Ines Prado has answered, Tom Lind not yet"
          status="waiting"
        />
      </TaskListGroup>
      <TaskListGroup heading="Your workshop" headingLevel={3}>
        <TaskListItem
          title="Rooms and machines"
          href="#rooms"
          hint="With a floor plan"
          status="started"
        />
        <TaskListItem
          title="Insurance"
          href="#insurance"
          status="error"
          reason="The policy ended in June"
        />
        <TaskListItem title="Opening hours" href="#hours" />
      </TaskListGroup>
    </TaskList>
  );
}
