"use client";

import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  Textarea,
} from "glowyx-ui";
import { useState } from "react";

export default function DialogLayoutForm() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" />}>Add an address</DialogTrigger>
      <DialogContent scroll="body">
        <DialogHeader>
          <DialogTitle>New address</DialogTitle>
        </DialogHeader>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            setOpen(false);
          }}
        >
          <DialogBody className="flex flex-col gap-5">
            <Field name="name">
              <FieldLabel>Name</FieldLabel>
              <Input required autoComplete="name" />
              <FieldError />
            </Field>
            <Field name="street">
              <FieldLabel>Street and number</FieldLabel>
              <Input required autoComplete="street-address" />
              <FieldError />
            </Field>
            <Field name="extra">
              <FieldLabel>Flat, floor or company</FieldLabel>
              <Input autoComplete="address-line2" />
            </Field>
            <Field name="postcode">
              <FieldLabel>Postcode</FieldLabel>
              <Input required autoComplete="postal-code" />
              <FieldError />
            </Field>
            <Field name="city">
              <FieldLabel>Town or city</FieldLabel>
              <Input required autoComplete="address-level2" />
              <FieldError />
            </Field>
            <Field name="note">
              <FieldLabel>Note for the driver</FieldLabel>
              <Textarea rows={3} />
              <FieldDescription>Where to leave a parcel when nobody is in.</FieldDescription>
            </Field>
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit">Save address</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
