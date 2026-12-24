import { Button, Field, FieldLabel, Input, Stack } from "glowyx-ui";

export default function StackBasic() {
  return (
    <Stack gap={5} width="fill" maxWidth="22rem" render={<form />}>
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input autoComplete="name" />
      </Field>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input type="email" autoComplete="email" />
      </Field>
      <Button type="submit">Join the waiting list</Button>
    </Stack>
  );
}
