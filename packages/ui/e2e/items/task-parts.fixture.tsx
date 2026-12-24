// The scenes of the task parts. task-parts.spec.ts uses Row and QuickAdd.

import { useState } from "react";
import { createRoot } from "react-dom/client";
import { samplePeople } from "../../src/components/ui/sample-people.js";
import {
  AssigneePicker,
  DueLabel,
  PriorityMark,
  PrioritySelect,
  sampleTasks,
  type Task,
  TaskQuickAdd,
  TaskStateMark,
  TaskStateSelect,
  taskPriorities,
  taskStates,
} from "../../src/components/ui/task-parts.js";
import { sampleNow } from "../../src/lib/sample-series.js";

const column = { display: "grid", gap: 12, justifyItems: "start" } as const;
const people = samplePeople.map((person) =>
  person.id === "kwabena-asiedu" ? { ...person, leftOn: "2026-06-12" } : person,
);

export function Marks() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 40, fontSize: 14 }}>
      <div style={column}>
        {taskStates.map((state) => (
          <TaskStateMark key={state} state={state} label="visible" />
        ))}
        <span style={{ display: "flex", gap: 8 }}>
          {taskStates.map((state) => (
            <TaskStateMark key={state} state={state} size="sm" />
          ))}
        </span>
      </div>
      <div style={column}>
        {taskPriorities.map((priority) => (
          <PriorityMark key={priority} priority={priority} label="visible" />
        ))}
        <span style={{ display: "flex", gap: 8 }}>
          {taskPriorities.map((priority) => (
            <PriorityMark key={priority} priority={priority} size="sm" />
          ))}
        </span>
      </div>
    </div>
  );
}

const some = ["kit-8", "kit-10", "kit-12", "kit-20", "kit-3", "kit-23", "fair-8", "kit-9"];

export function Rows() {
  const [tasks, setTasks] = useState<Task[]>(() =>
    some.flatMap((id) => sampleTasks.find((task) => task.id === id) ?? []),
  );
  const change = (id: string, part: Partial<Task>) =>
    setTasks((all) => all.map((task) => (task.id === id ? { ...task, ...part } : task)));
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0, width: "100%", maxWidth: 640 }}>
      {tasks.map((task) => (
        <li
          key={task.id}
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "4px 8px",
            padding: "8px 0",
            borderBottom: "1px solid var(--border)",
            fontSize: 14,
          }}
        >
          <TaskStateSelect
            taskKey={task.key}
            value={task.state}
            onValueChange={(state) => change(task.id, { state })}
          />
          <PrioritySelect
            taskKey={task.key}
            value={task.priority}
            onValueChange={(priority) => change(task.id, { priority })}
          />
          <span style={{ flex: "1 1 10rem", minWidth: 0 }}>{task.title}</span>
          <DueLabel due={task.due} state={task.state} now={sampleNow} locale="en-GB" />
          <AssigneePicker
            taskKey={task.key}
            people={people}
            meId="ada-berg"
            value={task.assigneeIds}
            onValueChange={(assigneeIds) => change(task.id, { assigneeIds })}
          />
        </li>
      ))}
    </ul>
  );
}

export function Fields() {
  return (
    <div style={{ display: "grid", gap: 12, width: "100%", maxWidth: 320 }}>
      <TaskStateSelect variant="field" defaultValue="doing" />
      <PrioritySelect variant="field" defaultValue="urgent" />
      <AssigneePicker variant="field" people={people} />
      <AssigneePicker variant="field" people={people} defaultValue={["ada-berg", "bo-ek"]} />
      <AssigneePicker
        variant="field"
        people={people}
        defaultValue={["ada-berg", "bo-ek", "linh-dang", "hemi-paraone", "grace-nabwire"]}
      />
      <TaskStateSelect variant="field" defaultValue="done" disabled />
      <AssigneePicker variant="field" people={people} defaultValue={["ada-berg"]} disabled />
    </div>
  );
}

export function QuickAdd() {
  const [titles, setTitles] = useState<string[]>([]);
  return (
    <div style={{ display: "grid", gap: 12, width: "100%", maxWidth: 400 }}>
      <TaskQuickAdd onAdd={(added) => setTitles((all) => [...all, ...added])} />
      <TaskQuickAdd aria-label="Add a step" size="sm" onAdd={() => {}} />
      <TaskQuickAdd aria-label="Out of use" onAdd={() => {}} disabled />
      <ol data-testid="added">
        {titles.map((title) => (
          <li key={title}>{title}</li>
        ))}
      </ol>
    </div>
  );
}

const root = typeof document === "undefined" ? null : document.getElementById("root");
if (root) {
  createRoot(root).render(
    <>
      <Marks />
      <Rows />
      <QuickAdd />
    </>,
  );
}
