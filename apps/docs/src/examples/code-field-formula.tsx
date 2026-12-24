"use client";

import { CodeField, type CodeFieldProblem, Field, FieldDescription, FieldLabel } from "glowyx-ui";

/** Finds a bracket without its other half. */
function brackets(text: string): CodeFieldProblem[] {
  const open: number[] = [];
  for (const [i, char] of [...text].entries()) {
    if (char === "(") open.push(i);
    if (char === ")" && open.pop() === undefined) {
      return [{ line: 1, column: i + 1, message: "this bracket closes nothing" }];
    }
  }
  const last = open.pop();
  return last === undefined
    ? []
    : [{ line: 1, column: last + 1, message: "this bracket isn't closed" }];
}

export default function CodeFieldFormula() {
  return (
    <Field className="w-full max-w-md">
      <FieldLabel>Price with discount</FieldLabel>
      <CodeField
        lineNumbers={false}
        wrap
        minRows={1}
        maxRows={4}
        validate={brackets}
        problemLabel={({ column, message }) => `Character ${column}: ${message}`}
        defaultValue="round(price * (1 - discount / 100), 2)"
      />
      <FieldDescription>Use price, discount and quantity.</FieldDescription>
    </Field>
  );
}
