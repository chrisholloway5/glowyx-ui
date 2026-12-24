"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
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

export default function ResponsiveDialogBasic() {
  const [open, setOpen] = useState(false);
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger render={<Button variant="outline" />}>
        Edit profile
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Edit profile</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Your team sees this beside your messages.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            setOpen(false);
          }}
        >
          <ResponsiveDialogBody className="flex flex-col gap-5">
            <Field name="name">
              <FieldLabel>Name</FieldLabel>
              <Input required autoComplete="name" defaultValue="Ana Reyes" />
              <FieldError />
            </Field>
            <Field name="job">
              <FieldLabel>What you do</FieldLabel>
              <Input defaultValue="Product designer" />
              <FieldDescription>A few words are enough.</FieldDescription>
            </Field>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose render={<Button variant="outline" />}>
              Cancel
            </ResponsiveDialogClose>
            <Button type="submit">Save profile</Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
