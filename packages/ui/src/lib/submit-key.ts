/** Which press sends: Enter alone, or only Ctrl+Enter and Cmd+Enter. */
export type SubmitOn = "enter" | "mod-enter";

/** What is read of a keydown event. React's own events have it too. */
interface KeyPress {
  key: string;
  keyCode: number;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  repeat: boolean;
  defaultPrevented: boolean;
  isComposing?: boolean | undefined;
  nativeEvent?: { isComposing?: boolean | undefined } | undefined;
}

/**
 * Whether this keydown in a text box sends what is in it. With `"enter"`, Enter sends and Shift+Enter
 * and Alt+Enter are left to the text box, which makes a new line of the first. Ctrl+Enter and Cmd+Enter
 * send either way. An Enter that confirms a word in Japanese, Chinese or Korean never does.
 *
 * Call `event.preventDefault()` when it says yes, or the text box adds a line as well. A key that is
 * held down sends once: its repeats give `false`, and stop those yourself if the box empties at once.
 */
export function isSubmitKey(event: KeyPress, submitOn: SubmitOn = "enter"): boolean {
  if (event.key !== "Enter" || event.repeat || event.defaultPrevented) return false;
  // Safari ends the composing before it sends the key that confirmed the word. Only 229 tells it then.
  if (event.isComposing || event.nativeEvent?.isComposing || event.keyCode === 229) return false;
  if (event.shiftKey || event.altKey) return false;
  return event.ctrlKey || event.metaKey || submitOn === "enter";
}
