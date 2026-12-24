"use client";

import {
  Button,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "glowyx-ui";
import { useState } from "react";

export default function DrawerLayoutResizable() {
  const [width, setWidth] = useState(480);
  return (
    <Drawer>
      <DrawerTrigger render={<Button variant="outline" />}>Open the notes</DrawerTrigger>
      <DrawerContent
        scroll="body"
        resizable
        width={width}
        onWidthChange={setWidth}
        minWidth={320}
        maxWidth={800}
      >
        <DrawerHeader>
          <DrawerTitle>Notes on the east garden</DrawerTitle>
          <DrawerDescription>{width}px wide. Drag the inner edge.</DrawerDescription>
        </DrawerHeader>
        <DrawerBody className="flex flex-col gap-3 text-sm leading-relaxed">
          <p>
            The wall keeps the wind out, so the figs can stay outside in most winters. The bed below
            it dries out first: water there before anywhere else.
          </p>
          <p>
            In the corner by the gate nothing has grown since the old pear came down. We dug in two
            loads of compost last autumn and will try beans.
          </p>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
