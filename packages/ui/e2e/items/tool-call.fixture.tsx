import {
  type RunStatus,
  ToolCall,
  ToolCallContent,
  ToolCallError,
  ToolCallInput,
  ToolCallOutput,
  type ToolCallProps,
  ToolCallTrigger,
  type ToolCallTriggerProps,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";

const states: RunStatus[] = ["pending", "running", "waiting", "done", "error", "stopped"];
const START = Date.parse("2026-12-24T09:00:00Z");

/** Widths count here, so the font is one that every computer has. */
const Column = ({ width, children }: { width: number; children: ReactNode }) => (
  <div data-testid="column" style={{ width, fontFamily: "Arial, sans-serif" }}>
    {children}
  </div>
);

interface CallProps extends Partial<ToolCallProps> {
  trigger?: ToolCallTriggerProps;
}
function Search({ trigger, children, ...props }: CallProps) {
  return (
    <ToolCall name="search_orders" status="done" defaultOpen={false} {...props}>
      <ToolCallTrigger title="Searched the orders" {...trigger} />
      {children ?? (
        <ToolCallContent>
          <ToolCallInput value={{ customer: "Ada" }} />
        </ToolCallContent>
      )}
    </ToolCall>
  );
}

const time = { startedAt: START, endedAt: START + 72_000 };

/** Each state with all a line can hold, with nothing but its title, and without anything to open. */
export const Lines = () => (
  <Column width={480}>
    {(["card", "line"] as const).map((variant) =>
      states.map((status) => (
        <div key={variant + status}>
          <Search {...{ variant, status }} trigger={{ summary: "14 results", ...time }} />
          <Search {...{ variant, status }} />
          <Search {...{ variant, status }} trigger={{ icon: null }}>
            {null}
          </Search>
        </div>
      )),
    )}
  </Column>
);

export const Narrow = () => (
  <Column width={260}>
    <Search trigger={{ summary: "14 results in the last two years, and one of today", ...time }} />
  </Column>
);

const unbroken = "the_name_of_a_tool_that_somebody_generated_from_a_path/".repeat(3);

export const Unbroken = () => (
  <Column width={280}>
    {(["card", "line", "compact"] as const).map((variant) => (
      <ToolCall key={variant} name={unbroken} status="error" variant={variant} defaultOpen>
        <ToolCallTrigger summary={unbroken} {...time} />
        <ToolCallError message={unbroken} attempt={2} onRetry={() => {}} />
        <ToolCallContent>
          <ToolCallInput value={{ [unbroken]: unbroken }} />
          <ToolCallOutput value={unbroken} label={unbroken} />
        </ToolCallContent>
      </ToolCall>
    ))}
  </Column>
);

const long = Array.from({ length: 900 }, (_, index) => `Line ${index}`).join("\n");

export const Long = () => (
  <Column width={400}>
    <Search defaultOpen>
      <ToolCallContent>
        <ToolCallInput value="short" />
        <ToolCallOutput value={long} />
      </ToolCallContent>
    </Search>
  </Column>
);

/** Asks for something as soon as the button is pressed. */
export function Asks() {
  const [status, setStatus] = useState<RunStatus>("running");
  return (
    <Column width={400}>
      <button type="button" onClick={() => setStatus("waiting")}>
        Go on
      </button>
      <Search status={status}>
        <ToolCallContent>
          <button type="button">Allow</button>
        </ToolCallContent>
      </Search>
    </Column>
  );
}

export function Fails() {
  const [status, setStatus] = useState<RunStatus>("error");
  return (
    <Column width={400}>
      <Search status={status}>
        <ToolCallError message="Timed out" onRetry={() => setStatus("running")} />
      </Search>
    </Column>
  );
}

const Text = ({ children }: { children: ReactNode }) => (
  <div style={{ fontSize: 15, lineHeight: "28px" }}>
    The boat can leave the harbour from half past nine on{children}, and there is room for six
    people on the Thursday after that, if nobody minds the rain.
  </div>
);

export const InText = () => (
  <Column width={360}>
    <div data-testid="plain">
      <Text>
        {/* As wide as the pill, so that both break at the same words. */}
        <span style={{ display: "inline-block", width: 100 }} />
      </Text>
    </div>
    <div data-testid="pill">
      <Text>
        <ToolCall name="get_tides" status="done" variant="compact" style={{ display: "inline" }}>
          <ToolCallTrigger title="Tides" style={{ width: 100 }} />
          <ToolCallContent>
            <ToolCallOutput value={{ high: ["10:42", "23:05"] }} />
          </ToolCallContent>
        </ToolCall>
      </Text>
    </div>
  </Column>
);
