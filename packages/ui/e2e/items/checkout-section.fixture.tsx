import {
  Checkout,
  CheckoutSection,
  CheckoutSectionContent,
  CheckoutSectionContinue,
  CheckoutSectionSummary,
  CheckoutSectionTitle,
  Field,
  FieldError,
  FieldLabel,
  Form,
  Input,
} from "glowyx-ui";
import { type CSSProperties, useState } from "react";
import { createRoot } from "react-dom/client";

/** A step that is higher than the window, with a header that stays at the top. */
function Step({ value, name }: { value: string; name: string }) {
  return (
    <CheckoutSection value={value}>
      <CheckoutSectionTitle>{name}</CheckoutSectionTitle>
      <CheckoutSectionSummary>Entered</CheckoutSectionSummary>
      <CheckoutSectionContent>
        <Form aria-label={name}>
          <Field name={value}>
            <FieldLabel>{name} field</FieldLabel>
            <Input required />
            <FieldError>Fill this in.</FieldError>
          </Field>
          <div style={{ height: 1200 }} />
          <CheckoutSectionContinue>Go on from {name}</CheckoutSectionContinue>
        </Form>
      </CheckoutSectionContent>
    </CheckoutSection>
  );
}

/** With `late` on the window, the page learns only from a press that somebody has to say who they are. */
function Steps() {
  const [isKnown, setKnown] = useState("late" in window);
  return (
    <>
      {isKnown && (
        <button type="button" onClick={() => setKnown(false)}>
          Not signed in
        </button>
      )}
      <Checkout>
        {!isKnown && <Step value="contact" name="Contact" />}
        <Step value="delivery" name="Delivery" />
        <Step value="payment" name="Payment" />
      </Checkout>
    </>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <main style={{ "--glowyx-sticky-top": "60px" } as CSSProperties}>
      <header style={{ position: "sticky", top: 0, height: 60, background: "silver", zIndex: 9 }} />
      <Steps />
    </main>,
  );
