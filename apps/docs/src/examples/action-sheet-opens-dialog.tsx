"use client";

import {
  ActionSheet,
  ActionSheetCancel,
  ActionSheetContent,
  ActionSheetHeader,
  ActionSheetItem,
  ActionSheetTrigger,
  Button,
  Field,
  FieldError,
  FieldLabel,
  Input,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "glowyx-ui";
import { ChevronDown, Copy, Pencil } from "lucide-react";
import { useState } from "react";

export default function ActionSheetOpensDialog() {
  const [name, setName] = useState("Summer at the lake");
  const [renaming, setRenaming] = useState(false);
  return (
    <>
      <ActionSheet>
        <ActionSheetTrigger render={<Button variant="outline" className="max-w-full" />}>
          <span className="truncate">{name}</span> <ChevronDown />
        </ActionSheetTrigger>
        <ActionSheetContent>
          <ActionSheetHeader>{name}</ActionSheetHeader>
          <ActionSheetItem icon={<Pencil />} opensDialog onClick={() => setRenaming(true)}>
            Rename
          </ActionSheetItem>
          <ActionSheetItem icon={<Copy />}>Duplicate</ActionSheetItem>
          <ActionSheetCancel />
        </ActionSheetContent>
      </ActionSheet>
      <ResponsiveDialog open={renaming} onOpenChange={setRenaming}>
        <ResponsiveDialogContent>
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>Rename the album</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          <form
            className="contents"
            onSubmit={(event) => {
              event.preventDefault();
              setName(String(new FormData(event.currentTarget).get("name")));
              setRenaming(false);
            }}
          >
            <ResponsiveDialogBody>
              <Field name="name">
                <FieldLabel>Name</FieldLabel>
                <Input required defaultValue={name} />
                <FieldError />
              </Field>
            </ResponsiveDialogBody>
            <ResponsiveDialogFooter>
              <ResponsiveDialogClose render={<Button variant="outline" />}>
                Cancel
              </ResponsiveDialogClose>
              <Button type="submit">Save</Button>
            </ResponsiveDialogFooter>
          </form>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </>
  );
}
