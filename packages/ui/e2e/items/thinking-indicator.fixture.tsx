import { Message, MessageContent, ThinkingIndicator, type ThinkingIndicatorProps } from "glowyx-ui";
import { type ReactNode, useState } from "react";

const font = { fontFamily: "Arial, sans-serif" };
const long = "Comparing the storm damage in the four photos with what your contract covers";
const variants = ["shimmer", "dots", "pulse", "spinner"] as const;

const Row = ({ name, children }: { name: string; children: ReactNode }) => (
  <div data-testid={name}>
    <Message from="assistant">{children}</Message>
  </div>
);

/** What takes the place of what: a line that waits, one that shows, and the text of a message. */
export const Room = () => (
  <div style={font}>
    <Row name="waits">
      <ThinkingIndicator delay={600_000} onStop={() => {}} />
    </Row>
    <Row name="shows">
      <ThinkingIndicator delay={0} />
    </Row>
    <Row name="stops">
      <ThinkingIndicator delay={0} onStop={() => {}} />
    </Row>
    <Row name="dots">
      <ThinkingIndicator delay={0} showLabel={false} />
    </Row>
    <Row name="text">
      <MessageContent>At 21:40.</MessageContent>
    </Row>
  </div>
);

export const Narrow = () => (
  <div style={{ ...font, display: "grid", gap: 16, width: 220 }}>
    {variants.map((variant) => (
      <ThinkingIndicator
        key={variant}
        delay={0}
        variant={variant}
        label={long}
        detail="contracts/2024/household-and-buildings.pdf"
        startedAt={Date.now() - 754_000}
        onStop={() => {}}
        locale="en"
      />
    ))}
    {/* In a row, where nothing tells it how wide it may be. */}
    <div data-testid="row" style={{ display: "flex", width: 220 }}>
      <ThinkingIndicator delay={0} label={long} />
    </div>
  </div>
);

/** A label that a press changes, for each of what can move. */
export function Changes() {
  const [step, setStep] = useState(1);
  return (
    <div style={font}>
      <button type="button" onClick={() => setStep(step + 1)}>
        Next
      </button>
      {variants.map((variant) => (
        <ThinkingIndicator
          key={variant}
          delay={0}
          variant={variant}
          label={`Reading page ${step}`}
        />
      ))}
    </div>
  );
}

function Goes(props: ThinkingIndicatorProps) {
  const [isThinking, setIsThinking] = useState(true);
  return (
    <div style={font}>
      <button type="button">Before</button>
      {isThinking && <ThinkingIndicator {...props} onStop={() => setIsThinking(false)} />}
      <button type="button">After</button>
    </div>
  );
}
export const Stops = () => <Goes delay={0} />;
export const Waits = () => <Goes delay={600_000} />;

export const FromServer = () => (
  <div style={font}>
    <ThinkingIndicator startedAt={Date.now() - 65_000} locale="en" detail="guide.md" />
  </div>
);
