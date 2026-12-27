"use client";

import {
  Field,
  FieldError,
  PaymentFieldFrame,
  PaymentMark,
  PaymentMethod,
  PaymentMethodPanel,
  PaymentMethodPicker,
  PickupPicker,
  type PickupPickerProps,
} from "glowyx-ui";
import type { ReactNode } from "react";
import type { CheckoutMethod, labels as ourLabels } from "./checkout-steps-data";

// The page fetches this file once it stands: nobody needs these two in the first step.

/** The shops to collect it from. */
export function CheckoutPlaces(props: PickupPickerProps) {
  return <PickupPicker {...props} />;
}

export interface CheckoutMethodsProps {
  methods: readonly CheckoutMethod[];
  value: string | null;
  onValueChange: (value: string | null) => void;
  /** The fields of your payment provider, below the way to pay that has some. */
  payment: ReactNode;
  currency: string;
  locale: string;
  labels: typeof ourLabels;
}

/** The ways to pay. */
export function CheckoutMethods({ methods, payment, labels, ...props }: CheckoutMethodsProps) {
  return (
    <Field name="method">
      <PaymentMethodPicker required labels={labels.methods} {...props}>
        {methods.map(({ kind, hasFields, ...one }) => (
          <PaymentMethod key={one.value} {...one} mark={<PaymentMark kind={kind} />}>
            {hasFields && (
              <PaymentMethodPanel>
                {payment ?? <GreyFields names={labels.card} />}
              </PaymentMethodPanel>
            )}
          </PaymentMethod>
        ))}
      </PaymentMethodPicker>
      <FieldError>{labels.methodMissing}</FieldError>
    </Field>
  );
}

/** Where the fields of your payment provider go. They are grey, since none of the page's own may be there. */
function GreyFields({ names }: { names: readonly string[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 @sm:grid-cols-2">
      {names.map((name, i) => (
        <PaymentFieldFrame
          key={name}
          label={name}
          loading
          className={i === 0 ? "@sm:col-span-2" : ""}
        >
          {null}
        </PaymentFieldFrame>
      ))}
    </div>
  );
}
