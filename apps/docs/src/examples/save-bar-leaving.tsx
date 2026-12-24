"use client";

import { buttonVariants, Field, FieldLabel, Form, SaveBar, Textarea } from "glowyx-ui";

/** Stands in for your request. */
const save = () => new Promise((done) => setTimeout(done, 900));

export default function SaveBarLeaving() {
  return (
    <Form className="w-full max-w-md">
      <Field name="about">
        <FieldLabel>About you</FieldLabel>
        <Textarea defaultValue="I draw maps." />
      </Field>
      <a
        href="/docs/components/"
        className={buttonVariants({ variant: "link", className: "self-start px-0" })}
      >
        All components
      </a>
      <SaveBar
        onSave={save}
        labels={{
          leaveTitle: "Save what you wrote?",
          leaveText: "Nobody else has seen it yet, and it is lost if you don’t.",
        }}
      />
    </Form>
  );
}
