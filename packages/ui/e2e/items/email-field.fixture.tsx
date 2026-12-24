import { EmailField, type EmailFieldProps } from "glowyx-ui";
import { useState } from "react";

function Letter(props: EmailFieldProps) {
  const [sent, setSent] = useState("");
  return (
    <form
      style={{ width: 280, margin: 40 }}
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get("email")));
      }}
    >
      <EmailField aria-label="Email" name="email" required {...props} />
      <button type="submit" style={{ display: "block", height: 20 }}>
        Send
      </button>
      <output>{sent}</output>
    </form>
  );
}

export const Plain = () => <Letter />;

export const Completing = () => <Letter complete />;

export const Steady = () => <Letter reserveLine />;
