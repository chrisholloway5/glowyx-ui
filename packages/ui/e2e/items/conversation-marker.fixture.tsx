import { ConversationMarker, ConversationMarkerAction } from "glowyx-ui";

export function Days() {
  return (
    <section
      data-glowyx-conversation-marker=""
      aria-label="Chat"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: what scrolls must be reachable
      tabIndex={0}
      style={{ height: 200, overflowY: "auto" }}
    >
      {["2024-05-01", "2024-05-02", "2024-05-03"].map((date) => (
        <div key={date}>
          <ConversationMarker kind="day" sticky date={date} locale="en-GB" />
          <p style={{ height: 300, margin: 0 }}>Messages</p>
        </div>
      ))}
    </section>
  );
}

export function Long() {
  return (
    <div data-glowyx-conversation-marker="" style={{ width: 288 }}>
      <ConversationMarker kind="checkpoint">
        Saved before the prices were moved into a table of their own
        <ConversationMarkerAction>Restore</ConversationMarkerAction>
      </ConversationMarker>
    </div>
  );
}

export function Handoff() {
  return (
    <div data-glowyx-conversation-marker="" style={{ width: 412 }}>
      <ConversationMarker>
        Passed on to the billing agent, who can see payments and send money back
      </ConversationMarker>
    </div>
  );
}

export function LateYesterday() {
  return (
    <ConversationMarker data-glowyx-conversation-marker="" kind="day" date="2026-12-23T23:30:00Z" />
  );
}
