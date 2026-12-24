import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useVoiceRecorder } from "../../hooks/use-voice-recorder.js";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputToolbar,
  usePromptInput,
} from "./prompt-input.js";
import {
  useBrowserDictation,
  VoiceInput,
  VoiceInputBar,
  VoiceInputButton,
  type VoiceInputButtonProps,
  type VoiceInputProps,
  type VoiceInputState,
} from "./voice-input.js";

const calls = {
  onStart: vi.fn(),
  onStop: vi.fn(),
  onCancel: vi.fn(),
  onPause: vi.fn(),
  onResume: vi.fn(),
};

/** A voice input that does at once what it is told, unless it `asks` for the microphone first. */
function Demo({
  begin = "idle",
  asks = false,
  button,
  children,
  ...props
}: Partial<VoiceInputProps> & {
  begin?: VoiceInputState;
  asks?: boolean;
  button?: VoiceInputButtonProps;
}) {
  const [state, setState] = useState<VoiceInputState>(begin);
  const to = (next: VoiceInputState, call: () => void) => () => {
    call();
    setState(next);
  };
  return (
    <form>
      <VoiceInput
        state={state}
        startedAt={state === "recording" ? 0 : null}
        onStart={to(asks ? "asking" : "recording", calls.onStart)}
        onStop={to("idle", calls.onStop)}
        onCancel={to("idle", calls.onCancel)}
        {...props}
      >
        <VoiceInputBar>{children ?? <textarea aria-label="Message" />}</VoiceInputBar>
        <VoiceInputButton {...button} />
      </VoiceInput>
    </form>
  );
}

/** Without a form and a text, as for a message that is spoken. */
function Bare() {
  const [state, setState] = useState<VoiceInputState>("idle");
  return (
    <VoiceInput state={state} onStart={() => setState("recording")} onStop={() => setState("idle")}>
      <VoiceInputBar />
      <VoiceInputButton />
    </VoiceInput>
  );
}

const button = (name = "Dictate") => screen.getByRole("button", { name });
const bar = () => screen.queryByRole("group", { name: "Voice input" });
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("VoiceInput", () => {
  beforeEach(() => {
    for (const call of Object.values(calls)) call.mockReset();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("begins and ends with one button, which keeps the focus", async () => {
    render(<Demo />);
    expect(bar()).toBeNull();
    await userEvent.click(button());
    expect(button("Stop dictating")).toHaveFocus();
    expect(button("Stop dictating")).not.toHaveAttribute("aria-pressed");
    expect(bar()).toHaveTextContent("Listening");
    // The text keeps its place and its words, and nobody can reach it.
    const text = screen.getByLabelText("Message").parentElement;
    expect(text).toHaveClass("invisible");
    await userEvent.click(button("Stop dictating"));
    expect(calls.onStop).toHaveBeenCalledOnce();
    expect(calls.onCancel).not.toHaveBeenCalled();
    expect(button()).toHaveFocus();
    expect(text).not.toHaveClass("invisible");
  });

  it("goes from the bar to the text when it is done or cancelled there", async () => {
    render(<Demo />);
    await userEvent.click(button());
    await userEvent.click(button("Done"));
    expect(calls.onStop).toHaveBeenCalledOnce();
    expect(screen.getByLabelText("Message")).toHaveFocus();

    await userEvent.click(button());
    act(() => button("Done").focus());
    await userEvent.keyboard("{Escape}");
    expect(calls.onCancel).toHaveBeenCalledOnce();
    expect(calls.onStop).toHaveBeenCalledOnce();
    expect(screen.getByLabelText("Message")).toHaveFocus();
  });

  it("takes the focus from a text that it covers", () => {
    const { rerender } = render(<Demo state="idle" />);
    act(() => screen.getByLabelText("Message").focus());
    rerender(<Demo state="asking" />);
    expect(button("Done")).toHaveFocus();
    expect(button("Done")).toHaveAttribute("aria-disabled", "true");
    expect(bar()).toHaveTextContent("Allow the microphone to begin.");
  });

  it("cancels with Escape on the button, and not the dialog round it", async () => {
    const outside = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog
      <div onKeyDown={outside}>
        <Demo begin="recording" />
      </div>,
    );
    act(() => button("Stop dictating").focus());
    await userEvent.keyboard("{Escape}");
    expect(calls.onCancel).toHaveBeenCalledOnce();
    expect(outside).not.toHaveBeenCalled();
    // The next one is for the tooltip of the button, as on every icon button, and then for the dialog.
    await userEvent.keyboard("{Escape}{Escape}");
    expect(outside).toHaveBeenCalledOnce();
    expect(calls.onCancel).toHaveBeenCalledOnce();
  });

  it("cancels with Escape on the button while the words are written down", async () => {
    const outside = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog
      <div onKeyDown={outside}>
        <Demo begin="transcribing" />
      </div>,
    );
    act(() => button("Writing it down").focus());
    await userEvent.keyboard("{Escape}");
    expect(calls.onCancel).toHaveBeenCalledOnce();
    expect(outside).not.toHaveBeenCalled();
  });

  it("goes from a bar without a text to the button", async () => {
    render(<Bare />);
    await userEvent.click(button());
    await userEvent.click(button("Done"));
    expect(button()).toHaveFocus();
  });

  it("shows the words, those that may change apart", () => {
    render(<Demo state="recording" transcript="Water the plants" interim="on Fri" />);
    expect(bar()).toHaveTextContent("Water the plants on Fri");
    expect(screen.getByText("on Fri")).toHaveClass("text-muted-foreground");
  });

  it("says that it is paused where there is nothing else to show", () => {
    render(<Demo state="paused" />);
    expect(bar()).toHaveTextContent("Paused");
  });

  it("pauses only where it can", async () => {
    const { rerender } = render(<Demo state="recording" onPause={calls.onPause} />);
    expect(screen.queryByRole("button", { name: "Pause" })).toBeNull();
    const both = { onPause: calls.onPause, onResume: calls.onResume };
    rerender(<Demo state="recording" {...both} />);
    await userEvent.click(button("Pause"));
    expect(calls.onPause).toHaveBeenCalledOnce();
    rerender(<Demo state="paused" startedAt={1000} pausedAt={66_000} {...both} />);
    expect(button("Continue")).toHaveFocus();
    expect(bar()).toHaveTextContent("1:05");
    await userEvent.click(button("Continue"));
    expect(calls.onResume).toHaveBeenCalledOnce();
  });

  it("says why it doesn't work, and the text can be used", async () => {
    render(<Demo begin="error" error="denied" />);
    const reason = /The microphone is blocked/;
    expect(button()).toHaveAccessibleDescription(reason);
    expect(screen.getAllByText(reason)[0]).toBeVisible();
    await userEvent.type(screen.getByLabelText("Message"), "Typed");
    expect(screen.getByLabelText("Message")).toHaveValue("Typed");
    await userEvent.click(button("Dismiss"));
    expect(calls.onCancel).toHaveBeenCalledOnce();
    expect(screen.getByLabelText("Message")).toHaveFocus();
  });

  it("announces what happens, and not the words", () => {
    vi.useFakeTimers();
    const { rerender } = render(<Demo state="idle" />);
    const says = (props: Partial<VoiceInputProps>) => {
      rerender(<Demo {...props} />);
      wait(500);
      return screen.getByRole("status").textContent;
    };
    expect(says({ state: "recording" })).toBe("Listening");
    expect(says({ state: "recording", interim: "Hello" })).toBe("Listening");
    expect(says({ state: "recording", silent: true })).toMatch(/can't hear you/);
    expect(says({ state: "transcribing" })).toBe("Writing it down");
    expect(button("Writing it down")).toHaveAttribute("aria-busy", "true");
    expect(says({ state: "idle" })).toBe("Stopped");
    expect(says({ state: "error", error: "no-device" })).toMatch(/can't find a microphone/);
  });

  describe("held down", () => {
    const down = (name?: string) =>
      fireEvent.pointerDown(button(name), { pointerId: 1, button: 0, clientX: 0, clientY: 0 });
    const up = (x = 0) => {
      const event = { pointerId: 1, clientX: x, clientY: 0 };
      fireEvent.pointerUp(button("Stop dictating"), event);
      if (x === 0) fireEvent.click(screen.getByRole("button", { name: /ictat/ }), { detail: 1 });
    };
    beforeEach(() => {
      vi.useFakeTimers();
    });

    it("listens for as long as it is held", () => {
      render(<Demo button={{ mode: "hold" }} />);
      expect(button()).toHaveAccessibleDescription("Hold to talk, or press once");
      down();
      expect(calls.onStart).toHaveBeenCalledOnce();
      wait(800);
      up();
      expect(calls.onStop).toHaveBeenCalledOnce();
      expect(calls.onStart).toHaveBeenCalledOnce();
    });

    it("takes a hold of 100 ms for a press", () => {
      render(<Demo button={{ mode: "hold" }} />);
      down();
      wait(100);
      up();
      wait(1000);
      expect(calls.onStop).not.toHaveBeenCalled();
      down("Stop dictating");
      up();
      expect(calls.onStop).toHaveBeenCalledOnce();
      expect(calls.onStart).toHaveBeenCalledOnce();
    });

    it("cancels when it is let go beside the button, and says so before", () => {
      render(<Demo button={{ mode: "hold" }} />);
      down();
      wait(800);
      fireEvent.pointerMove(button("Stop dictating"), { pointerId: 1, clientX: 90, clientY: 0 });
      expect(bar()).toHaveTextContent("Release to cancel");
      fireEvent.pointerMove(button("Stop dictating"), { pointerId: 1, clientX: 5, clientY: 0 });
      expect(bar()).not.toHaveTextContent("Release to cancel");
      up(90);
      expect(calls.onCancel).toHaveBeenCalledOnce();
      expect(calls.onStop).not.toHaveBeenCalled();
    });

    it("goes on when the system takes the finger away", () => {
      render(<Demo button={{ mode: "hold" }} />);
      down();
      wait(800);
      fireEvent.pointerCancel(button("Stop dictating"), { pointerId: 1 });
      expect(calls.onStop).not.toHaveBeenCalled();
      expect(calls.onCancel).not.toHaveBeenCalled();
    });

    it("throws away a question for the microphone that nobody waited for", () => {
      render(<Demo asks button={{ mode: "hold" }} />);
      down();
      wait(800);
      up();
      expect(calls.onCancel).toHaveBeenCalledOnce();
      expect(calls.onStop).not.toHaveBeenCalled();
    });

    it.each([" ", "Enter"])("works the same with the key %j", (key) => {
      render(<Demo button={{ mode: "hold" }} />);
      const press = (name: string) => {
        fireEvent.keyDown(button(name), { key });
        fireEvent.keyDown(button("Stop dictating"), { key, repeat: true });
      };
      press("Dictate");
      wait(800);
      fireEvent.keyUp(button("Stop dictating"), { key });
      expect(calls.onStop).toHaveBeenCalledOnce();
      press("Dictate");
      wait(100);
      fireEvent.keyUp(button("Stop dictating"), { key });
      expect(calls.onStop).toHaveBeenCalledOnce();
      expect(calls.onStart).toHaveBeenCalledTimes(2);
    });

    it("takes the click of a screen reader for a press", () => {
      render(<Demo button={{ mode: "hold" }} />);
      fireEvent.click(button(), { detail: 0 });
      expect(calls.onStart).toHaveBeenCalledOnce();
      fireEvent.click(button("Stop dictating"), { detail: 0 });
      expect(calls.onStop).toHaveBeenCalledOnce();
    });
  });

  it("renders on a server", () => {
    expect(renderToString(<Demo />)).toContain("Dictate");
  });
});

let listener: { onstart?: () => void; onresult?: (event: unknown) => void; onend?: () => void };
class FakeRecognition {
  constructor() {
    listener = this;
  }
  onend?: () => void;
  start() {}
  stop() {
    this.onend?.();
  }
  abort() {}
}

function Dictation() {
  const { insertText } = usePromptInput();
  const voice = useBrowserDictation({ onComplete: (words) => insertText(words, { spaced: true }) });
  return (
    <VoiceInput {...voice} onStart={voice.start} onStop={voice.stop} onCancel={voice.cancel}>
      <VoiceInputBar>
        <PromptInputTextarea />
      </VoiceInputBar>
      <PromptInputToolbar>
        <VoiceInputButton />
      </PromptInputToolbar>
    </VoiceInput>
  );
}

const track = { stop: vi.fn(), addEventListener() {}, removeEventListener() {} };
const stream = {
  getTracks: () => [track],
  getAudioTracks: () => [track],
  addEventListener() {},
  removeEventListener() {},
};
class FakeRecorder {
  state = "inactive";
  onstart?: () => void;
  start() {
    this.state = "recording";
    this.onstart?.();
  }
  stop() {
    this.state = "inactive";
  }
}

function Recording() {
  const voice = useVoiceRecorder();
  return (
    <VoiceInput {...voice} onStart={voice.start} onStop={voice.stop}>
      <VoiceInputBar />
      <VoiceInputButton />
    </VoiceInput>
  );
}

describe("VoiceInput with its hooks", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("puts the words in at the caret, and none after cancel", async () => {
    vi.stubGlobal("webkitSpeechRecognition", FakeRecognition);
    const words = (transcript: string) =>
      act(() => {
        listener.onstart?.();
        listener.onresult?.({ results: [Object.assign([{ transcript }], { isFinal: true })] });
      });
    render(
      <PromptInput defaultValue="Dear Ada, goodbye">
        <Dictation />
      </PromptInput>,
    );
    const text = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Message" });
    act(() => {
      text.focus();
      text.setSelectionRange(9, 9);
    });
    await userEvent.click(button());
    words("the rent is paid");
    await userEvent.click(button("Stop dictating"));
    expect(text).toHaveValue("Dear Ada, the rent is paid goodbye");

    await userEvent.click(button());
    words("never mind");
    await userEvent.click(button("Cancel"));
    expect(text).toHaveValue("Dear Ada, the rent is paid goodbye");
  });

  it("turns the microphone off when it goes", async () => {
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    vi.stubGlobal("navigator", {
      userAgent: "",
      mediaDevices: { getUserMedia: async () => stream },
    });
    const { unmount } = render(<Recording />);
    fireEvent.click(button());
    await act(async () => {});
    expect(button("Stop dictating")).toHaveAttribute("data-state", "recording");
    // Nothing offers to cancel without onCancel.
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
    expect(track.stop).not.toHaveBeenCalled();
    unmount();
    expect(track.stop).toHaveBeenCalled();
  });
});
