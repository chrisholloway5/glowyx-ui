"use client";

import { LinkGuard, Message, MessageContent } from "glowyx-ui";

export default function LinkGuardMismatch() {
  return (
    <LinkGuard className="w-full max-w-xl">
      <Message from="assistant">
        <MessageContent className="[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4">
          <p>
            Your parcel is held back. Pay the fee at{" "}
            <a href="https://parcel-fees.example/pay?name=Ada%20Lind&street=Harbour%20Road%207&ref=TX-20418">
              www.post.example
            </a>{" "}
            and it goes on tomorrow. If that doesn't work, use{" "}
            <a href="https://post.example@parcel-fees.example/">the other counter</a>.
          </p>
        </MessageContent>
      </Message>
    </LinkGuard>
  );
}
