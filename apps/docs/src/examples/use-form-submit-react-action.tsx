"use client";

import {
  Button,
  Field,
  FieldError,
  FieldLabel,
  Form,
  type FormResult,
  Input,
  useFormSubmit,
} from "glowyx-ui";

/** Usually a server action, in a file of its own that starts with "use server". */
async function renameProject(data: FormData): Promise<FormResult> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  const name = String(data.get("name")).trim();
  if (name === "Website")
    return { ok: false, errors: { name: "There is a project of this name." } };
  return { ok: true };
}

export default function UseFormSubmitReactAction() {
  const { submit, pending, errors, done } = useFormSubmit(async (values: { name: string }) => {
    const data = new FormData();
    data.set("name", values.name);
    return renameProject(data);
  });

  return (
    <Form className="w-full max-w-sm" errors={errors} onFormSubmit={submit}>
      <Field name="name">
        <FieldLabel>Project name</FieldLabel>
        <Input defaultValue="Website" autoComplete="off" />
        <FieldError />
      </Field>
      <Button type="submit" loading={pending} className="self-start">
        Rename
      </Button>
      <p role="status" className="text-sm empty:-mt-6">
        {done && "Renamed."}
      </p>
    </Form>
  );
}
