"use client";

import { LinkGuard, Message, MessageContent } from "glowyx-ui";

export default function LinkGuardBasic() {
  return (
    <LinkGuard className="w-full max-w-xl">
      <Message from="assistant">
        <MessageContent className="[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4">
          <p>
            The night train to Vienna runs again from March. You find its times in{" "}
            <a href="https://trains.example/timetable?from=zurich&to=vienna&date=2027-03-01">
              the timetable
            </a>
            , and what a sleeping car is like in{" "}
            <a href="https://nightowl.example/reviews/sleeping-cars">this review</a>.
          </p>
        </MessageContent>
      </Message>
    </LinkGuard>
  );
}
