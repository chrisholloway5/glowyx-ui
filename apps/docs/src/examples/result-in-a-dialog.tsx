"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldLabel,
  Form,
  Result,
  ResultActions,
  ResultDescription,
  ResultIcon,
  ResultTitle,
  Textarea,
} from "glowyx-ui";
import { useState } from "react";

export default function ResultInADialog() {
  const [sent, setSent] = useState(false);

  return (
    <Dialog onOpenChangeComplete={(open) => !open && setSent(false)}>
      <DialogTrigger render={<Button variant="outline" />}>Give feedback</DialogTrigger>
      <DialogContent>
        {sent ? (
          // The button that had the focus is gone with the form, so the title takes it.
          <Result size="md" focusOnMount>
            <ResultIcon />
            <ResultTitle render={<DialogTitle />}>Thank you</ResultTitle>
            <ResultDescription render={<DialogDescription />}>
              We read every message, and answer within two days if you asked something.
            </ResultDescription>
            <ResultActions>
              <DialogClose render={<Button />}>Done</DialogClose>
            </ResultActions>
          </Result>
        ) : (
          <Form className="contents" onFormSubmit={() => setSent(true)}>
            <DialogHeader>
              <DialogTitle>Give feedback</DialogTitle>
              <DialogDescription>What works well, and what gets in your way?</DialogDescription>
            </DialogHeader>
            <Field name="message">
              <FieldLabel>Your message</FieldLabel>
              <Textarea required />
            </Field>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
              <Button type="submit">Send</Button>
            </DialogFooter>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
