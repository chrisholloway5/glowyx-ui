import { TaskList, TaskListGroup, TaskListItem, TaskListSummary } from "glowyx-ui";

const all = (
  <>
    <TaskListSummary />
    <TaskListGroup heading="About you">
      <TaskListItem title="Contact details" href="#contact" hint="Name and address" status="done" />
      <TaskListItem title="Your plan" href="#plan" status="started" />
    </TaskListGroup>
    <TaskListGroup heading="Your workshop">
      <TaskListItem
        title="Costs"
        href="#costs"
        hint="In euros"
        status="blocked"
        reason="Start with Your plan"
      />
      <TaskListItem title="Opening hours" href="#hours" />
    </TaskListGroup>
  </>
);

export const Wide = () => (
  <main style={{ width: 600, padding: 20 }}>
    <TaskList data-glowyx-task-list="">{all}</TaskList>
  </main>
);

export const Cards = () => (
  <main style={{ width: 600, padding: 20 }}>
    <TaskList data-glowyx-task-list="" variant="cards" numbered>
      {all}
    </TaskList>
  </main>
);

export const Narrow = () => (
  <main style={{ width: 260 }}>
    <TaskList
      data-glowyx-task-list=""
      items={[
        {
          id: "long",
          title: "Donaudampfschifffahrtsgesellschaftskapitänsmütze",
          href: "#long",
          hint: "https://example.com/a/very/long/address/that/has/no/place/to/break",
          status: "waiting",
        },
        { id: "short", title: "Hat", href: "#hat", status: "In review by the harbour office" },
      ]}
    />
  </main>
);
