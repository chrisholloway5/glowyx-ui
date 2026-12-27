"use client";

import {
  CheckoutContact,
  CheckoutFrame,
  CheckoutGroup,
  CheckoutMain,
  Field,
  FieldLabel,
  Form,
  Textarea,
  useCheckoutDraft,
} from "glowyx-ui";

export default function CheckoutPartsDraft() {
  const draft = useCheckoutDraft("example");
  return (
    <CheckoutFrame draft={draft}>
      <CheckoutMain>
        <Form aria-label="Checkout">
          <CheckoutContact />
          <CheckoutGroup title="A few words for the card">
            <Field name="card">
              <FieldLabel>Your words</FieldLabel>
              <Textarea
                rows={3}
                defaultValue={String(draft.values.card ?? "")}
                onValueChange={(card) => draft.keep({ card })}
              />
            </Field>
          </CheckoutGroup>
          <p className="text-muted-foreground text-sm">Write something and load the page again.</p>
        </Form>
      </CheckoutMain>
    </CheckoutFrame>
  );
}
