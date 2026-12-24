import {
  Button,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type drawerLayout from "../content/items/drawer-layout.ts";

const steps = Array.from({ length: 14 }, (_, index) => `Step ${index + 1}`);

/** The trigger, named after its drawer: those of a whole table can't be open at once. */
export default function DrawerLayoutVariant({
  side,
  size,
  variant,
  backdrop,
  scroll,
}: CombinationOf<typeof drawerLayout>) {
  const words = [side, size, variant === "floating" && variant, `${scroll} scrolls`];
  const name = [...words, backdrop === "none" && "no backdrop"].filter(Boolean).join(", ");
  return (
    <Drawer side={side} modal={backdrop === "dim"}>
      <DrawerTrigger render={<Button variant="outline" size="sm" />}>{name}</DrawerTrigger>
      <DrawerContent size={size} variant={variant} backdrop={backdrop} scroll={scroll}>
        <DrawerHeader>
          <DrawerTitle>{name}</DrawerTitle>
        </DrawerHeader>
        <DrawerBody className="flex flex-col gap-4 text-sm">
          {steps.map((step) => (
            <p key={step}>{step}</p>
          ))}
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose render={<Button />}>Done</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
