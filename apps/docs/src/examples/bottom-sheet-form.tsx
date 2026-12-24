"use client";

import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetClose,
  BottomSheetContent,
  BottomSheetFooter,
  BottomSheetHeader,
  BottomSheetTitle,
  BottomSheetTrigger,
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  Textarea,
} from "glowyx-ui";
import { useState } from "react";

export default function BottomSheetForm() {
  const [open, setOpen] = useState(false);
  return (
    // A half-written note is easily swiped away by accident: only its buttons close this one.
    <BottomSheet open={open} onOpenChange={setOpen} dismissible={false}>
      <BottomSheetTrigger render={<Button variant="outline" />}>Add a note</BottomSheetTrigger>
      <BottomSheetContent>
        <BottomSheetHeader>
          <BottomSheetTitle>New note</BottomSheetTitle>
        </BottomSheetHeader>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            setOpen(false);
          }}
        >
          <BottomSheetBody className="flex flex-col gap-5">
            <Field name="title">
              <FieldLabel>Title</FieldLabel>
              <Input required autoComplete="off" />
              <FieldError />
            </Field>
            <Field name="text">
              <FieldLabel>Note</FieldLabel>
              <Textarea rows={3} />
              <FieldDescription>Only you can read it.</FieldDescription>
            </Field>
          </BottomSheetBody>
          <BottomSheetFooter>
            <BottomSheetClose render={<Button variant="outline" />}>Cancel</BottomSheetClose>
            <Button type="submit">Save note</Button>
          </BottomSheetFooter>
        </form>
      </BottomSheetContent>
    </BottomSheet>
  );
}
