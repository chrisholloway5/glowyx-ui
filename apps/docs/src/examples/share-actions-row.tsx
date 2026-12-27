import { ShareActions } from "glowyx-ui";

export default function ShareActionsRow() {
  return (
    <div className="w-full max-w-md">
      <p className="leading-relaxed">
        Leave on the turn, and the ebb carries you as far as the lighthouse. Then have your lunch
        there: the way back takes twice as long until the water comes in again.
      </p>
      {/* The icons have room round them. So the first one stands at the edge of the text. */}
      <ShareActions
        className="-ms-2 mt-4"
        url="https://kelpworth.example/guides/tides"
        title="How to read the tide"
      />
    </div>
  );
}
