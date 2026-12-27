"use client";

import {
  QueryBuilder,
  type QueryCondition,
  type QueryField,
  QueryGroup,
  QueryRule,
  testCondition,
} from "glowyx-ui";

const guests = [
  { name: "Ana", age: 34, city: "Porto" },
  { name: "Ben", age: 19, city: "Lagos" },
  { name: "Li", age: 61, city: "Porto" },
  { name: "Mia", age: 45, city: "Turin" },
];

const fields: QueryField<(typeof guests)[number]>[] = [
  { id: "age", label: "Age", kind: "number" },
  { id: "city", label: "City", kind: "text" },
];

const count = (rule: QueryCondition) =>
  guests.filter((guest) => testCondition(rule, guest, fields)).length;

export default function QueryBuilderCounts() {
  return (
    <QueryBuilder
      aria-label="Guests"
      className="w-full max-w-2xl"
      fields={fields}
      defaultValue={{
        id: "root",
        combinator: "or",
        rules: [
          { id: "rule-1", field: "age", operator: "at-least", value: 60 },
          { id: "rule-2", field: "city", operator: "is", value: "Porto" },
        ],
      }}
    >
      <QueryGroup>
        {(rule) => (
          <QueryRule rule={rule}>
            <p className="mt-1 text-muted-foreground text-xs">
              {count(rule)} of {guests.length} guests
            </p>
          </QueryRule>
        )}
      </QueryGroup>
    </QueryBuilder>
  );
}
