"use client";

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  useMediaQuery,
} from "glowyx-ui";

const title = "Delivery";
const text =
  "We bring orders on weekdays between 8:00 and 18:00. You can choose the hour at the till.";

export default function UseMediaQueryBasic() {
  const wide = useMediaQuery("(min-width: 40rem)");

  if (wide) {
    return (
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>About delivery</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{text}</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <Drawer side="bottom">
      <DrawerTrigger render={<Button variant="outline" />}>About delivery</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription>{text}</DrawerDescription>
        </DrawerHeader>
      </DrawerContent>
    </Drawer>
  );
}
