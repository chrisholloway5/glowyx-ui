import * as React from "react";

type Send = (data: FormData) => void | Promise<void>;
type FormProps = Pick<React.ComponentProps<"form">, "action" | "onSubmit">;

const isOld = !("useActionState" in React);

/**
 * Props for a form that hands what it sends to a function and then starts again. React 19 does both for
 * `action`. On React 18, which these pages are built with too (../react.ts), an app does it like this.
 */
export function formAction(send: Send): FormProps {
  if (!isOld) return { action: send };
  return {
    onSubmit: async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      await send(new FormData(form));
      form.reset();
    },
  };
}

function useOldActionState<State>(
  action: (state: State, data: FormData) => Promise<State>,
  initial: State,
): [State, Send] {
  const [state, setState] = React.useState(initial);
  const last = React.useRef(initial);
  const send = async (data: FormData) => {
    last.current = await action(last.current, data);
    setState(last.current);
  };
  return [state, send];
}

/** React's own, or on React 18 as much of it as these pages need. */
export const useActionState = isOld
  ? useOldActionState
  : (React.useActionState as unknown as typeof useOldActionState);
