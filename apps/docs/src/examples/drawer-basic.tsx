import {
  Button,
  Checkbox,
  CheckboxGroup,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  Field,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
} from "glowyx-ui";

export default function DrawerBasic() {
  return (
    <Drawer>
      <DrawerTrigger render={<Button variant="outline" />}>Filters</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Filters</DrawerTitle>
          <DrawerDescription>Narrow the list of results.</DrawerDescription>
        </DrawerHeader>
        <Field>
          <Fieldset render={<CheckboxGroup />}>
            <FieldsetLegend>Status</FieldsetLegend>
            <FieldItem>
              <FieldLabel>
                <Checkbox value="open" /> Open
              </FieldLabel>
            </FieldItem>
            <FieldItem>
              <FieldLabel>
                <Checkbox value="in-progress" /> In progress
              </FieldLabel>
            </FieldItem>
            <FieldItem>
              <FieldLabel>
                <Checkbox value="done" /> Done
              </FieldLabel>
            </FieldItem>
          </Fieldset>
        </Field>
        <DrawerFooter>
          <DrawerClose render={<Button variant="outline" />}>Clear filters</DrawerClose>
          <DrawerClose render={<Button />}>Apply filters</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
