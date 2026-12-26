import { Link, SignupForm, type SignupFormAnswer, type SignupFormProps } from "glowyx-ui";
import { useState } from "react";

/** A form in a box of its own, with something below it that must not move. */
function Boxed({ width = 480, ...props }: SignupFormProps & { width?: number }) {
  const [sent, setSent] = useState<string[]>([]);
  return (
    <div data-testid="box" style={{ width, padding: 8, fontFamily: "Arial" }}>
      <SignupForm
        note="One letter a month."
        onSubscribe={async (values): Promise<SignupFormAnswer> => {
          setSent((all) => [...all, JSON.stringify(values)]);
          if (values.email.startsWith("no@")) return { error: "This address can't get mail." };
          if (values.email.startsWith("off@")) throw new Error("offline");
          return { confirm: true };
        }}
        onError={() => {}}
        {...props}
      />
      <p data-testid="below">Below</p>
      <output>{sent.join("\n")}</output>
    </div>
  );
}

export const Joined = () => <Boxed />;
export const Large = () => <Boxed size="lg" />;
export const Row = () => <Boxed layout="row" labelVisible />;

export const Consent = () => (
  <Boxed
    consent={
      <>
        Write to me about new things. <a href="#privacy">What we keep</a>
      </>
    }
  />
);

/** A link of the page's own beside the library's, which draws its focus by itself. */
export const Links = () => (
  <Boxed
    note={
      <>
        One letter a month. <a href="#kept">What we keep</a>,{" "}
        <Link href="#asked">what you may ask</Link>
      </>
    }
  />
);

const wide = "W".repeat(40);
export const LongWords = () => (
  <Boxed label={wide} labelVisible buttonLabel={wide} note={wide} consent={wide} />
);

/** The parent is as wide as what is in it, and a query for its width must not make it 0. */
export const InARow = () => (
  <div data-testid="row" style={{ display: "flex", gap: 16 }}>
    <h2>Our letter</h2>
    <SignupForm />
  </div>
);

export const Posting = () => <SignupForm action="/newsletter-post" fieldName="EMAIL" trap />;
