"use client";

import { MessageForm, type MessageFormValues } from "glowyx-ui";
import { useState } from "react";

export default function MessageFormTopics() {
  const [topic, setTopic] = useState<string>();
  const isOrder = topic === "order";
  return (
    <MessageForm
      className="max-w-lg"
      topics={[
        { value: "order", label: "An order" },
        { value: "repair", label: "A repair" },
        { value: "other", label: "Something else" },
      ]}
      fields={[
        "topic",
        // Asked for only when it helps. What was typed is still there if somebody comes back to it.
        ...(isOrder ? [{ name: "number", label: "Order number", placeholder: "10-4711" }] : []),
        "name",
        "email",
        { name: "phone", description: "Only if you want us to call you back." },
        "message",
      ]}
      onValuesChange={(values: MessageFormValues) => setTopic(values.topic)}
      onSend={async () => {
        await new Promise((resolve) => setTimeout(resolve, 900));
      }}
      reply="We answer within two working days."
    />
  );
}
