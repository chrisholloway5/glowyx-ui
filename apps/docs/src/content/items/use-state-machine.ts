import type { UseStateMachineOptions, UseStateMachineReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseStateMachineOptions> = {
  onChange: {
    type: "(state: State, previous: State, event: Event | null) => void",
    description: "Called once for each change. `event` is `null` when the time of a state was up.",
  },
};

const returned: PropDocs<UseStateMachineReturn> = {
  state: {
    type: "State",
    description: "The present state, one of the names in `states`.",
  },
  send: {
    type: "(event: Event) => void",
    description:
      "Sends an event. Nothing happens when the present state doesn't know it. The same function in every render.",
  },
  can: {
    type: "(event: Event) => boolean",
    description: "Whether the present state knows an event, as for a button.",
  },
};

export default {
  kind: "hook",
  id: "use-state-machine",
  title: "useStateMachine",
  description:
    "Names the states something can be in and the events that lead from one to the next.",
  category: "hooks",
  keywords: [
    "state machine",
    "finite states",
    "fsm",
    "form states",
    "request states",
    "wizard",
    "transitions",
  ],
  imports: ["Button", "useStateMachine"],
  usage: `export function SaveButton({ save }: { save: (signal: AbortSignal) => Promise<unknown> }) {
  const { state, send, can } = useStateMachine({
    initial: "idle",
    states: {
      idle: { on: { SAVE: "saving" } },
      saving: {
        on: { DONE: "saved", FAIL: "failed" },
        enter: ({ send, signal }) => {
          save(signal).then(
            () => send("DONE"),
            () => send("FAIL"),
          );
        },
      },
      saved: { after: { 2000: "idle" } },
      failed: { on: { SAVE: "saving" } },
    },
  });

  return (
    <Button disabled={!can("SAVE")} focusableWhenDisabled onClick={() => send("SAVE")}>
      {{ idle: "Save", saving: "Saving…", saved: "Saved", failed: "Try again" }[state]}
    </Button>
  );
}`,
  clientUsage: true,
  examples: ["use-state-machine-basic", "use-state-machine-traffic"],
  exampleTitles: {
    "use-state-machine-basic": "A message that is sent",
    "use-state-machine-traffic": "A crossing",
  },
  notes: [
    {
      id: "states",
      title: "What a state holds",
      text: "`on` names the state that each event leads to, and `after` the one that follows by itself, by milliseconds. `enter` runs once the state is entered, as an effect does, and what it returns runs when the state is left. Its `send` counts only as long as this state lasts, and its `signal` is aborted then: an answer that comes late changes nothing. A state that an event leads to itself is left and entered again. One that is left before React has drawn it, as with two events in one go, isn't entered at all.",
    },
    {
      id: "types",
      title: "Names that are checked",
      text: "TypeScript reads the names of the states and of the events from the machine: a wrong one is an error in `send`, in `can` and in the machine itself. Written in the component it needs nothing. A machine that stands outside of it needs `as const`, or its names would be any text.",
      code: `const lamp = {
  initial: "off",
  states: { off: { on: { PRESS: "on" } }, on: { on: { PRESS: "off" } } },
} as const;`,
    },
    {
      id: "in-the-render",
      title: "Written in the component",
      text: "Then `enter` and `onChange` see the newest props, and the new object of each render begins nothing anew. `initial` is read once.",
    },
    {
      id: "larger-machines",
      title: "When it is too small",
      text: "It holds one state, and no data beside it: keep that in `useState`. States within states, several at once, conditions and a history are the work of a library for state charts.",
    },
  ],
  signature:
    "useStateMachine<State extends string, Event extends string>(machine: StateMachine<State, Event>, options?: UseStateMachineOptions<State, Event>): UseStateMachineReturn<State, Event>",
  parameters: {
    machine: {
      type: "StateMachine<State, Event>",
      required: true,
      description:
        "`initial`, the state it begins in, and `states` by their names, each with `on`, `after` and `enter` as it needs them.",
    },
    "options.onChange": options.onChange,
  },
  returns: {
    type: "UseStateMachineReturn<State, Event>",
    description: "Where it is, and what leads on.",
    rows: returned,
  },
  accessibility:
    "Say in words what people wait for, in a status region that is in the page from the start. A button that `can` switches off needs `focusableWhenDisabled`, or a keyboard loses its place at the press.",
} as const satisfies Item;
