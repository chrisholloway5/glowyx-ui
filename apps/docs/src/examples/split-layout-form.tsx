import {
  Button,
  Field,
  FieldLabel,
  Input,
  SplitLayout,
  SplitLayoutAside,
  SplitLayoutMain,
  Stack,
} from "glowyx-ui";

export default function SplitLayoutForm() {
  return (
    // The explanation is written first: people read it before they fill in the fields.
    <SplitLayout side="start" asideWidth="15rem" stackBelow="sm" className="max-w-3xl">
      <SplitLayoutAside render={<div />}>
        <h3 className="font-semibold">Where we send it</h3>
        <p className="mt-1 text-muted-foreground text-sm leading-6">
          We post parcels on Tuesdays and Fridays. The driver needs a phone number only for islands.
        </p>
      </SplitLayoutAside>
      <SplitLayoutMain>
        <Stack gap={4} render={<form />}>
          <Field name="name">
            <FieldLabel>Name</FieldLabel>
            <Input autoComplete="name" />
          </Field>
          <Field name="street">
            <FieldLabel>Street and number</FieldLabel>
            <Input autoComplete="street-address" />
          </Field>
          <Field name="town">
            <FieldLabel>Town</FieldLabel>
            <Input autoComplete="address-level2" />
          </Field>
          <Button type="submit" className="self-start">
            Save the address
          </Button>
        </Stack>
      </SplitLayoutMain>
    </SplitLayout>
  );
}
