import { Button, Field, FieldDescription, FieldLabel, Grid, Input, Stack } from "glowyx-ui";

export default function GridUneven() {
  return (
    <Grid columns={{ base: 1, md: "14rem 1fr" }} gap={{ base: 4, md: 10 }} width="fill">
      <Stack gap={1}>
        <h3 className="font-semibold">Workshop</h3>
        <p className="text-muted-foreground text-sm">Shown on your public page and on receipts.</p>
      </Stack>
      <Stack gap={5} render={<form />}>
        <Field name="workshop">
          <FieldLabel>Name</FieldLabel>
          <Input defaultValue="Harbour Street Pottery" autoComplete="organization" />
        </Field>
        <Field name="website">
          <FieldLabel>Website</FieldLabel>
          <Input type="url" autoComplete="url" />
          <FieldDescription>With https:// in front.</FieldDescription>
        </Field>
        <Button type="submit" className="self-start">
          Save
        </Button>
      </Stack>
    </Grid>
  );
}
