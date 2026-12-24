import {
  Button,
  Checkbox,
  CheckboxGroup,
  Drawer,
  DrawerBody,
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

const groups = [
  { legend: "Light", options: ["Full sun", "Half shade", "Shade", "A north window"] },
  { legend: "Water", options: ["Every day", "Twice a week", "Once a week", "Hardly ever"] },
  { legend: "Height", options: ["Under 30 cm", "30 to 80 cm", "80 cm to 2 m", "Over 2 m"] },
  { legend: "Flowers", options: ["White", "Yellow", "Red", "Blue", "None"] },
  { legend: "Safe for", options: ["Cats", "Dogs", "Small children"] },
];

export default function DrawerLayoutHeadAndFoot() {
  return (
    <Drawer>
      <DrawerTrigger render={<Button variant="outline" />}>Filter plants</DrawerTrigger>
      <DrawerContent size="sm" scroll="body">
        <DrawerHeader>
          <DrawerTitle>Filter plants</DrawerTitle>
          <DrawerDescription>248 in the shop today.</DrawerDescription>
        </DrawerHeader>
        <DrawerBody className="flex flex-col gap-6">
          {groups.map(({ legend, options }) => (
            <Field key={legend}>
              <Fieldset render={<CheckboxGroup />}>
                <FieldsetLegend>{legend}</FieldsetLegend>
                {options.map((option) => (
                  <FieldItem key={option}>
                    <FieldLabel>
                      <Checkbox value={option} /> {option}
                    </FieldLabel>
                  </FieldItem>
                ))}
              </Fieldset>
            </Field>
          ))}
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose render={<Button variant="outline" />}>Clear all</DrawerClose>
          <DrawerClose render={<Button />}>Show plants</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
