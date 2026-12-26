"use client";

import { AgentRun, AgentRunActions, AgentRunList } from "glowyx-ui";

const minutesAgo = (minutes: number) => Date.now() - minutes * 60_000;

const nothing = () => {};

export default function AgentRunListHelpers() {
  return (
    <AgentRunList label="Agents" className="max-w-2xl">
      <AgentRun
        value="move"
        title="Move the shop to the new address"
        status="running"
        activity="Waits for its helpers"
        startedAt={minutesAgo(6)}
        tokens={91_400}
      >
        <AgentRunActions onStop={nothing} />
      </AgentRun>
      <AgentRun
        value="move-links"
        parentId="move"
        title="Find links to the old address"
        status="done"
        result="318 links on 46 pages"
        startedAt={minutesAgo(6)}
        endedAt={minutesAgo(5)}
      />
      <AgentRun
        value="move-pictures"
        parentId="move"
        title="Copy the pictures"
        status="running"
        activity="1,204 of 1,960"
        progress={61}
        startedAt={minutesAgo(5)}
      />
      <AgentRun
        value="move-mail"
        parentId="move"
        title="Set up the mail"
        status="running"
        activity="Asks the mail server"
        startedAt={minutesAgo(5)}
        // Nothing has come from it for three minutes, and the row says so.
        updatedAt={minutesAgo(3)}
      />
      <AgentRun
        value="prices"
        title="Round the prices"
        status="done"
        result="412 prices end in .90 or .50"
        startedAt={minutesAgo(20)}
        endedAt={minutesAgo(18)}
        tokens={8_300}
      />
      <AgentRun
        value="prices-check"
        parentId="prices"
        title="Check them against the old list"
        status="done"
        result="No price rose by more than 0.40"
        startedAt={minutesAgo(19)}
        endedAt={minutesAgo(18)}
      />
    </AgentRunList>
  );
}
