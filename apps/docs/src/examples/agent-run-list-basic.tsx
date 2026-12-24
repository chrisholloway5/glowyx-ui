"use client";

import { AgentRun, AgentRunActions, AgentRunList } from "glowyx-ui";

/** So that the example always shows young runs. Yours have the times your server knows. */
const minutesAgo = (minutes: number) => Date.now() - minutes * 60_000;

const nothing = () => {};

export default function AgentRunListBasic() {
  return (
    <AgentRunList label="Agents" sort="attention" className="max-w-2xl">
      <AgentRun
        value="suppliers"
        title="Compare three suppliers"
        agent="Researcher"
        status="running"
        activity="Reads the terms of the second one"
        progress={45}
        startedAt={minutesAgo(4)}
        tokens={48_200}
      >
        <AgentRunActions onStop={nothing} />
      </AgentRun>
      <AgentRun
        value="invoices"
        title="Check the invoices of March"
        agent="Bookkeeper"
        status="waiting"
        activity="Two invoices have the number 0381. Which one is right?"
        startedAt={minutesAgo(12)}
        tokens={31_900}
      >
        <AgentRunActions onAnswer={nothing} onStop={nothing} />
      </AgentRun>
      <AgentRun
        value="photos"
        title="Name the photos of the trade fair"
        agent="Archivist"
        status="error"
        error="The folder “Fair 2026” can't be opened with your rights."
        startedAt={minutesAgo(9)}
        endedAt={minutesAgo(8)}
        tokens={2_100}
      >
        <AgentRunActions onRetry={nothing} />
      </AgentRun>
      <AgentRun
        value="minutes"
        title="Write up Monday's meeting"
        agent="Writer"
        status="done"
        result="Two pages, with five things to do"
        startedAt={minutesAgo(30)}
        endedAt={minutesAgo(27)}
        tokens={12_840}
      />
      <AgentRun
        value="newsletter"
        title="Draft the newsletter"
        agent="Writer"
        status="pending"
        activity="Begins when the photos are named"
      >
        <AgentRunActions onStop={nothing} />
      </AgentRun>
    </AgentRunList>
  );
}
