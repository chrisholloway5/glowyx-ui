"use client";

import {
  Checkbox,
  CheckboxGroup,
  Field,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  PieProgressIcon,
} from "glowyx-ui";
import { useState } from "react";

const tasks = ["Book the room", "Invite everyone", "Order the food", "Print the plan"];

export default function PieProgressIconSteps() {
  const [done, setDone] = useState(tasks.slice(0, 2));
  return (
    <Field name="tasks" className="w-full max-w-sm">
      <Fieldset render={<CheckboxGroup value={done} onValueChange={setDone} />}>
        <FieldsetLegend>Summer party</FieldsetLegend>
        <p className="flex items-center gap-2 text-muted-foreground text-sm">
          <PieProgressIcon
            value={done.length / tasks.length}
            steps={tasks.length}
            className="data-done:text-success"
          />
          {done.length} of {tasks.length} done
        </p>
        {tasks.map((task) => (
          <FieldItem key={task}>
            <FieldLabel>
              <Checkbox value={task} /> {task}
            </FieldLabel>
          </FieldItem>
        ))}
      </Fieldset>
    </Field>
  );
}
