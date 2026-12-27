import { AnswerFeedback, MessageActionRating, MessageActions } from "glowyx-ui";
import { useState } from "react";

function Made({
  layout,
  width = 420,
  rtl,
}: {
  layout?: "inline" | "popover";
  width?: number;
  rtl?: boolean;
}) {
  const [rating, setRating] = useState<"up" | "down" | null>(null);
  const [sent, setSent] = useState("");
  return (
    <div dir={rtl ? "rtl" : undefined} style={{ width, padding: 10 }}>
      <MessageActions>
        <MessageActionRating value={rating} onValueChange={setRating} />
      </MessageActions>
      <AnswerFeedback
        layout={layout}
        rating={rating}
        reasons={["Not correct", "Too long", "Out of date, or for another country"]}
        disclosure="This chat is sent along."
        onSubmit={async (answer) => setSent(JSON.stringify(answer))}
      />
      <p id="after">What follows</p>
      <output>{sent}</output>
    </div>
  );
}

export const Inline = () => <Made />;

export const InPopover = () => <Made layout="popover" />;

export const Narrow = () => <Made width={240} rtl />;
