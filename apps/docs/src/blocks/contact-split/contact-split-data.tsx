import type { PlaceFacts } from "glowyx-ui";
import type { ReactNode } from "react";

export const text = {
  title: "Ask somebody who has carried the chairs",
  description:
    "A question before you start, help with a plan, a wrong invoice: it all comes to the same few people.",
  /** Written once: it stands under the title, beside the button and in the answer. */
  reply: "We answer within one working day.",
  privacy: "Your address is only for the answer.",
  hours: "Monday to Friday, 9 to 6 in New York",
  formTitle: "Write to us",
};

/** Who you are. The number has its calling code, for visitors from abroad. */
export const place: PlaceFacts = {
  name: "Loomferry",
  kind: "service",
  url: "https://loomferry.example/",
  phone: "+1 (212) 555-0142",
  email: "hello@loomferry.example",
  address: {
    lines: ["Loomferry", "48 Loftwater Street, third floor"],
    city: "New York",
    region: "NY",
    postcode: "10013",
    country: "US",
  },
};

/** The language of the country's name. */
export const locale = "en-US";

/** What a message can be about. With an empty list nobody is asked. */
export const topics: readonly string[] = [
  "Before I start",
  "Help with my plan",
  "Invoices and payment",
];

/** The words of the facts and of the form. */
export const labels = {
  phone: "Phone",
  email: "Email",
  address: "Address",
  hours: "Hours",
  /** The name of the number's link. */
  call: (phone: string) => `Call ${phone}`,
  directions: "Get directions",
  copyEmail: "Copy email address",
  copyAddress: "Copy address",
  name: "Name",
  topic: "What is it about?",
  message: "Message",
  optional: "(optional)",
  choose: "Choose…",
  none: "No answer",
  send: "Send message",
  sending: "Sending…",
  /** For a field that is empty and mustn't be, by its name. */
  missing: (name: string) =>
    ({
      name: "Enter your name.",
      email: "Enter your email address.",
      message: "Write your message.",
    })[name] ?? "Fill in this field.",
  invalid: "Check the address. It should look like name@example.com.",
  tooLong: "This is too long. Shorten it to send it.",
  /** Near the limit, and below 0 over it. */
  left: (count: number) => {
    const characters = Math.abs(count) === 1 ? "1 character" : `${Math.abs(count)} characters`;
    return `${characters} ${count < 0 ? "too many" : "left"}`;
  },
  limit: (max: number) => `Up to ${max} characters`,
  failed: "Your message wasn't sent. Try again, or call us. What you wrote is still here.",
  offline: "You're offline. Go on writing, and send it when you're connected again.",
  /** Offers the text as an email when it can't be sent. */
  mail: (address: ReactNode): ReactNode => (
    <>Or send it by email to {address}. Your text goes along.</>
  ),
  /** The subject of that email without a topic. */
  subject: "Message",
  cut: "[The rest had no room here. Copy it from the form.]",
  /** In place of the form where no script runs, before your mail address. */
  noScript: "This form needs JavaScript. An email does as well:",
  sent: "We have your message",
  answer: (email: ReactNode): ReactNode => <>The answer goes to {email}.</>,
  again: "Send another",
};
