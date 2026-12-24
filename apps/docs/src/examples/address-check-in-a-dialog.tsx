"use client";

import {
  AddressCheck,
  type AddressCheckValue,
  Button,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "glowyx-ui";
import { useState } from "react";

const typed = {
  name: "Grace Turner",
  line1: "410 Congress Ave",
  city: "Austin",
  region: "TX",
  postalCode: "78710",
  country: "US",
};
const found = { ...typed, line1: "401 Congress Avenue", postalCode: "78701-4099" };

export default function AddressCheckInADialog() {
  const [value, setValue] = useState<AddressCheckValue | null>(null);
  return (
    <ResponsiveDialog>
      <ResponsiveDialogTrigger render={<Button />}>Continue to delivery</ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>One question about your address</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            So that your parcel finds you the first time.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <AddressCheck
            layout="rows"
            size="sm"
            entered={typed}
            suggested={found}
            from="US"
            value={value}
            onValueChange={setValue}
          />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose render={<Button variant="outline" />}>
            Change it
          </ResponsiveDialogClose>
          <ResponsiveDialogClose
            render={<Button disabled={value === null} focusableWhenDisabled />}
          >
            Send it there
          </ResponsiveDialogClose>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
