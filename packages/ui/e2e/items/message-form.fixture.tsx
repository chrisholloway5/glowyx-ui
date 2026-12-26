import {
  FileUpload,
  Link,
  MessageForm,
  type MessageFormAnswer,
  type MessageFormProps,
  type MessageFormValues,
} from "glowyx-ui";
import { useState } from "react";

/** A form in a box of its own, with something below it that must not move. */
function Boxed({ width = 520, ...props }: MessageFormProps & { width?: number }) {
  const [sent, setSent] = useState<string[]>([]);
  return (
    <div data-testid="box" style={{ width, maxWidth: "100%", fontFamily: "Arial" }}>
      <MessageForm
        onSend={async (values, { formData }): Promise<MessageFormAnswer> => {
          const files = [...formData.entries()].flatMap(([name, value]) =>
            typeof value === "string" ? [] : [`${name}: ${value.name}`],
          );
          setSent((all) => [...all, JSON.stringify({ ...values, files })]);
          if (values.email?.startsWith("no@")) return { errors: { email: "Not this one." } };
          if (values.email?.startsWith("off@")) throw new Error("offline");
        }}
        onError={() => {}}
        reply="We answer within two working days."
        mailTo="hello@example.com"
        {...props}
      />
      <p data-testid="below">Below</p>
      <output style={{ display: "block", overflowWrap: "anywhere" }}>{sent.at(-1)}</output>
    </div>
  );
}

export const Basic = () => <Boxed />;
/** Higher than the window, whose foot is where the button is. */
export const Tall = () => (
  <Boxed layout="stacked" size="lg" fields={["name", "email", "phone", "company", "message"]} />
);
export const Stacked = () => <Boxed layout="stacked" />;

export const Topics = () => {
  const [topic, setTopic] = useState<string>();
  return (
    <Boxed
      topics={["Order", "Other"]}
      fields={["topic", ...(topic === "Order" ? [{ name: "number" }] : []), "email", "message"]}
      onValuesChange={(values: MessageFormValues) => setTopic(values.topic)}
    />
  );
};

export const Draft = () => <Boxed keepDraft="contact" fields={["email", "message"]} />;
export const Files = () => <Boxed fields={["message", "files"]} />;

const controls = { files: FileUpload };
export const Upload = () => <Boxed fields={["message", "files"]} controls={controls} />;

const wide = "W".repeat(40);
export const LongWords = () => (
  <Boxed
    fields={[
      "name",
      { name: "email", description: wide },
      "topic",
      { name: "agreed", label: wide, kind: "checkbox", required: true },
      "message",
    ]}
    topics={[wide, "Other"]}
    labels={{ name: wide, email: wide, message: wide }}
    sendLabel={wide}
    privacy={wide}
    mailTo={`${wide}@example.com`}
    defaultState={{ status: "error", message: wide }}
  />
);

/** The parent is as wide as what is in it, and a query for its width must not make it 0. */
export const InARow = () => (
  <div data-testid="row" style={{ display: "flex", gap: 16 }}>
    <h2>Write to us</h2>
    <MessageForm />
  </div>
);

/** A link of the page's own beside the library's, which draws its focus by itself. */
export const Links = () => (
  <Boxed
    privacy={
      <>
        We keep it for a year. <a href="#kept">What we keep</a>,{" "}
        <Link href="#asked">what you may ask</Link>
      </>
    }
  />
);

export const Posting = () => (
  <MessageForm action="/contact-post" trap fields={["email", "files"]} />
);
