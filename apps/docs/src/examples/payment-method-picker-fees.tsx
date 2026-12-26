import { PaymentMark, PaymentMethod, PaymentMethodPicker } from "glowyx-ui";

export default function PaymentMethodPickerFees() {
  return (
    <PaymentMethodPicker className="max-w-md" currency="EUR">
      <PaymentMethod value="card" title="Card" mark={<PaymentMark kind="card" />} />
      <PaymentMethod
        value="cash"
        title="Cash"
        detail="To the courier, at your door"
        mark={<PaymentMark kind="cash" />}
        fee="2.50"
      />
      <PaymentMethod
        value="invoice"
        title="Invoice"
        mark={<PaymentMark kind="invoice" />}
        disabled
        reason="For orders up to €500"
      />
    </PaymentMethodPicker>
  );
}
