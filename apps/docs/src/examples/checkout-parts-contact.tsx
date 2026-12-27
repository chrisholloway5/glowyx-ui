import { CheckoutContact, Form } from "glowyx-ui";

export default function CheckoutPartsContact() {
  return (
    <div className="grid w-full gap-10 md:grid-cols-2">
      <Form aria-label="Only an email address">
        <CheckoutContact action={<a href="#sign-in">Sign in</a>} />
      </Form>
      <Form aria-label="With a phone number">
        <CheckoutContact
          phone="required"
          news
          labels={{ phoneHint: "The driver calls half an hour before." }}
        />
      </Form>
    </div>
  );
}
