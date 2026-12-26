"use client";

import { Field, FieldLabel, Input, Repeater, RepeaterAdd, RepeaterItem } from "glowyx-ui";
import { useState } from "react";

const euros = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const start = [
  { what: "Design of a poster", hours: "6", rate: "80" },
  { what: "Printing, 200 copies", hours: "2", rate: "45.5" },
];
const costOf = (line: { hours: string; rate: string }) =>
  Number(line.hours) * Number(line.rate) || 0;

export default function RepeaterTotals() {
  const [lines, setLines] = useState(start);

  return (
    <Repeater
      layout="row"
      columns={[3, "5rem", "6rem", "5.5rem"]}
      name="lines"
      itemLabel="Line"
      createItem={() => ({ what: "", hours: "1", rate: "" })}
      value={lines}
      onValueChange={setLines}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RepeaterAdd className="w-auto">Add a line</RepeaterAdd>
          <p className="font-medium text-sm tabular-nums" suppressHydrationWarning>
            Total {euros.format(lines.reduce((sum, line) => sum + costOf(line), 0))}
          </p>
        </div>
      }
    >
      {(line, { name, update }) => (
        <RepeaterItem>
          <Field name={name("what")}>
            <FieldLabel>What</FieldLabel>
            <Input value={line.what} onValueChange={(what) => update({ what })} />
          </Field>
          <Field name={name("hours")}>
            <FieldLabel>Hours</FieldLabel>
            <Input
              inputMode="decimal"
              value={line.hours}
              onValueChange={(hours) => update({ hours })}
            />
          </Field>
          <Field name={name("rate")}>
            <FieldLabel>Rate</FieldLabel>
            <Input
              inputMode="decimal"
              value={line.rate}
              onValueChange={(rate) => update({ rate })}
            />
          </Field>
          <output className="text-end text-sm tabular-nums" suppressHydrationWarning>
            {euros.format(costOf(line))}
          </output>
        </RepeaterItem>
      )}
    </Repeater>
  );
}
