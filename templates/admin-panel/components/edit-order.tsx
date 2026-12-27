"use client";

import {
  Button,
  ConfirmDialog,
  DatePicker,
  DatePickerContent,
  DatePickerField,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  Textarea,
} from "glowyx-ui";
import { useState } from "react";
import { act } from "@/lib/act";
import { isHere } from "@/lib/orders";
import { saveOrder } from "@/lib/server";
import type { Order } from "@/lib/types";

/** Changes an order beside it. What was written stays until it is saved, or somebody agrees to lose it. */
export function EditOrder({
  order,
  open,
  onOpenChange,
}: {
  order: Order;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [values, setValues] = useState<Pick<Order, "address" | "note" | "due"> | null>(null);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const now = values ?? { address: order.address, note: order.note, due: order.due };
  const dirty = now.address !== order.address || now.note !== order.note || now.due !== order.due;
  const set = (change: Partial<typeof now>) => setValues({ ...now, ...change });
  const close = () => {
    setValues(null);
    onOpenChange(false);
  };

  async function save() {
    if (!dirty) return close();
    setSaving(true);
    const done = await act(() => saveOrder(order.id, { ...now, address: now.address.trim() }));
    setSaving(false);
    // Refused: what was written stays where it is.
    if (done) close();
  }

  return (
    <>
      <Drawer
        open={open}
        onOpenChange={(next, details) => {
          if (next || !dirty) {
            onOpenChange(next);
            return;
          }
          details.cancel();
          setAsking(true);
        }}
      >
        <DrawerContent size="md" scroll="body">
          <Form className="contents" onFormSubmit={() => void save()}>
            <DrawerHeader>
              <DrawerTitle>Order {order.id}</DrawerTitle>
            </DrawerHeader>
            <DrawerBody className="flex flex-col gap-4">
              <Field name="address">
                <FieldLabel>Address</FieldLabel>
                <Textarea
                  required
                  rows={3}
                  value={now.address}
                  onValueChange={(address) => set({ address })}
                />
                <FieldDescription>
                  For this order alone. The customer keeps theirs.
                </FieldDescription>
                <FieldError>Say where it goes.</FieldError>
              </Field>
              {isHere(order) && (
                <Field name="due">
                  <FieldLabel>Has to leave by</FieldLabel>
                  <DatePicker required value={now.due} onValueChange={(due) => due && set({ due })}>
                    <DatePickerField />
                    <DatePickerContent />
                  </DatePicker>
                  <FieldError>Choose a day.</FieldError>
                </Field>
              )}
              <Field name="note">
                <FieldLabel>Note for whoever packs it</FieldLabel>
                <Textarea rows={4} value={now.note} onValueChange={(note) => set({ note })} />
              </Field>
            </DrawerBody>
            <DrawerFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => (dirty ? setAsking(true) : close())}
              >
                Close
              </Button>
              <Button type="submit" loading={saving}>
                Save
              </Button>
            </DrawerFooter>
          </Form>
        </DrawerContent>
      </Drawer>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Close without saving?"
        description="What you have changed here is lost."
        action="Close"
        cancel="Keep editing"
        variant="destructive"
        onConfirm={close}
      />
    </>
  );
}
