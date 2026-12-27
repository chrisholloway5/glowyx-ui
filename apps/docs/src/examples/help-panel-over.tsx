import { HelpLink, HelpPanel, HelpPanelProvider, type HelpTopic, Textarea } from "glowyx-ui";

const topics: Record<string, HelpTopic> = {
  message: {
    title: "A message that gets an answer",
    content: (
      <>
        <p>Say in the first sentence what you need, and until when.</p>
        <ol>
          <li>One question for each message.</li>
          <li>Name the order or the invoice it is about.</li>
          <li>Leave out what the other person knows already.</li>
        </ol>
      </>
    ),
  },
};

export default function HelpPanelOver() {
  return (
    <HelpPanelProvider topics={topics}>
      <div className="flex w-full max-w-sm flex-col items-start gap-2">
        <Textarea aria-label="Message" rows={4} placeholder="Hello, …" />
        <HelpLink topic="message" className="text-sm">
          What makes a good message?
        </HelpLink>
      </div>
      <HelpPanel mode="over" />
    </HelpPanelProvider>
  );
}
