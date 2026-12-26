"use client";

import { AgentRun, AgentRunActions, AgentRunList } from "glowyx-ui";

const minutesAgo = (minutes: number) => Date.now() - minutes * 60_000;

const nothing = () => {};

export default function AgentRunListGrid() {
  return (
    <AgentRunList label="Translations" layout="grid">
      <AgentRun
        value="de"
        title="German"
        status="running"
        activity="Page 14 of 22"
        progress={64}
        model="Nova 3"
        startedAt={minutesAgo(3)}
      >
        <AgentRunActions onStop={nothing} />
      </AgentRun>
      <AgentRun
        value="pt"
        title="Portuguese"
        status="waiting"
        activity="Should the reader be “você” or “o senhor”?"
        model="Nova 3"
        startedAt={minutesAgo(3)}
      >
        <AgentRunActions onAnswer={nothing} onStop={nothing} />
      </AgentRun>
      <AgentRun
        value="nl"
        title="Dutch"
        status="done"
        result="22 pages, 3 words marked for you"
        model="Nova 3"
        startedAt={minutesAgo(8)}
        endedAt={minutesAgo(4)}
      />
    </AgentRunList>
  );
}
