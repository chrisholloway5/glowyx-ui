"use client";

import {
  Button,
  Checkbox,
  CheckboxGroup,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  FieldTrigger,
  FieldTriggerValue,
  Label,
} from "glowyx-ui";
import { useState } from "react";

const diets = ["Vegetarian", "Vegan", "Gluten-free", "Dairy-free", "Nut-free", "Halal", "Kosher"];

export default function FieldTriggerDrawer() {
  const [chosen, setChosen] = useState(["Vegetarian", "Gluten-free", "Nut-free", "Halal"]);

  return (
    <Drawer side="bottom">
      <DrawerTrigger
        render={
          <FieldTrigger
            aria-label="Diet"
            className="max-w-xs"
            placeholder="Anything"
            showClear
            onClear={() => setChosen([])}
          >
            <FieldTriggerValue chips={chosen} />
          </FieldTrigger>
        }
      />
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Diet</DrawerTitle>
        </DrawerHeader>
        <CheckboxGroup aria-label="Diet" value={chosen} onValueChange={setChosen}>
          {diets.map((diet) => (
            <Label key={diet}>
              <Checkbox value={diet} /> {diet}
            </Label>
          ))}
        </CheckboxGroup>
        <DrawerFooter>
          <DrawerClose render={<Button />}>Done</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
