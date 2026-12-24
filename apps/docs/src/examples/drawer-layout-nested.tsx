import {
  Button,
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
  FieldLabel,
  Input,
} from "glowyx-ui";

export default function DrawerLayoutNested() {
  return (
    <Drawer>
      <DrawerTrigger render={<Button variant="outline" />}>Plan a visit</DrawerTrigger>
      <DrawerContent scroll="body">
        <DrawerHeader>
          <DrawerTitle>Plan a visit</DrawerTitle>
          <DrawerDescription>We are open from Tuesday to Saturday.</DrawerDescription>
        </DrawerHeader>
        <DrawerBody className="flex flex-col gap-5">
          <Field>
            <FieldLabel>How many are you?</FieldLabel>
            <Input inputMode="numeric" defaultValue="2" />
          </Field>
          <Drawer>
            <DrawerTrigger render={<Button variant="outline" className="self-start" />}>
              Add a guest
            </DrawerTrigger>
            <DrawerContent scroll="body">
              <DrawerHeader>
                <DrawerTitle>Add a guest</DrawerTitle>
              </DrawerHeader>
              <DrawerBody>
                <Field>
                  <FieldLabel>Name</FieldLabel>
                  <Input autoComplete="off" />
                </Field>
              </DrawerBody>
              <DrawerFooter>
                <DrawerClose render={<Button />}>Add guest</DrawerClose>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose render={<Button />}>Ask for a date</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
