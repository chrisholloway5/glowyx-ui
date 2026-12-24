import { Button, Container, Field, FieldLabel, Input, Stack } from "glowyx-ui";

export default function ContainerNested() {
  return (
    <div className="w-full rounded-xl border border-border py-8">
      <Container size="lg">
        <h3 className="font-semibold text-2xl">Your workshop</h3>
        <p className="mt-1 text-muted-foreground">
          Customers see these details on every invoice you send them.
        </p>
        {/* No second margin on a phone, though it stands in another Container. */}
        <Container size="sm" align="start" className="mt-6">
          <Stack gap={4} render={<form />}>
            <Field name="workshop">
              <FieldLabel>Name of the workshop</FieldLabel>
              <Input autoComplete="organization" />
            </Field>
            <Field name="street">
              <FieldLabel>Street and number</FieldLabel>
              <Input autoComplete="street-address" />
            </Field>
            <Button type="submit" className="self-start">
              Save
            </Button>
          </Stack>
        </Container>
      </Container>
    </div>
  );
}
