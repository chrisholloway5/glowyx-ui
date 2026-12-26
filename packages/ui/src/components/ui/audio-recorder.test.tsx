import { act, fireEvent, render, screen } from "@testing-library/react";
import { type FormEvent, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AudioRecorder, type AudioRecorderProps } from "./audio-recorder.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

class FakeTrack extends EventTarget {
  readyState = "live";
  stop() {
    this.readyState = "ended";
  }
  /** The microphone is pulled out. */
  end() {
    this.stop();
    this.dispatchEvent(new Event("ended"));
  }
}
class FakeStream {
  tracks = [new FakeTrack()];
  getTracks = () => this.tracks;
  getAudioTracks = () => this.tracks;
}

let supported = "audio/webm";
let recorders = 0;
class FakeRecorder {
  static isTypeSupported = (type: string) => type.startsWith(supported);
  state = "inactive";
  mimeType: string;
  onstart?: () => void;
  onstop?: () => void;
  ondataavailable?: (event: { data: Blob }) => void;
  constructor(_: FakeStream, options?: { mimeType: string }) {
    this.mimeType = options?.mimeType ?? "";
    recorders++;
  }
  start() {
    this.state = "recording";
    queueMicrotask(() => this.onstart?.());
  }
  pause() {
    this.state = "paused";
  }
  resume() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    queueMicrotask(() => {
      this.ondataavailable?.({ data: new Blob(["sound"]) });
      this.onstop?.();
    });
  }
}

let streams: FakeStream[] = [];
const getUserMedia = vi.fn<(constraints: MediaStreamConstraints) => Promise<FakeStream>>();
const isOff = () =>
  streams.every(({ tracks }) => tracks.every(({ readyState }) => readyState === "ended"));

const settle = () => act(async () => {});
const wait = (ms: number) => act(async () => vi.advanceTimersByTimeAsync(ms));
const button = (name: string) => screen.getByRole("button", { name });
const none = (name: string) => screen.queryByRole("button", { name });
const press = async (name: string) => {
  act(() => button(name).focus());
  fireEvent.click(button(name));
  await settle();
};
const said = () => document.querySelector("[data-slot=announcer]")?.textContent;

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000 });
  streams = [];
  supported = "audio/webm";
  recorders = 0;
  getUserMedia.mockReset().mockImplementation(async () => {
    const stream = new FakeStream();
    streams.push(stream);
    return stream;
  });
  Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia }, configurable: true });
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  vi.stubGlobal("isSecureContext", true);
  URL.createObjectURL = () => "blob:sound";
  URL.revokeObjectURL = () => {};
});
afterEach(() => {
  Reflect.deleteProperty(navigator, "mediaDevices");
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function setup(props: AudioRecorderProps = {}) {
  const onValueChange = vi.fn<NonNullable<AudioRecorderProps["onValueChange"]>>();
  const view = render(<AudioRecorder locale="en" onValueChange={onValueChange} {...props} />);
  return { ...view, onValueChange, last: () => onValueChange.mock.lastCall };
}

describe("AudioRecorder", () => {
  it("asks for the microphone only after the press, and says before what will happen", async () => {
    setup();
    expect(button("Record")).toHaveAccessibleDescription(
      /^Ready to record Up to 5 minutes\. Your browser may ask/,
    );
    await wait(1000);
    expect(getUserMedia).not.toHaveBeenCalled();
    await press("Record");
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(button("Stop")).toHaveFocus();
    await wait(100);
    expect(said()).toBe("Recording");
  });

  it("records, hands over a file with its length, and gives the focus to the player", async () => {
    const { last, onValueChange } = setup({ fileName: "note" });
    await press("Record");
    await wait(4000);
    expect(screen.getByRole("timer", { name: "4 seconds" })).toHaveTextContent("0:04");
    expect(onValueChange).not.toHaveBeenCalled();
    await press("Stop");
    const [file, details] = last() ?? [];
    expect(file).toBeInstanceOf(File);
    expect(file).toMatchObject({ name: "note.webm", type: "audio/webm", size: 5 });
    expect(details).toEqual({ duration: 4 });
    expect(isOff()).toBe(true);
    expect(button("Play, Your recording")).toHaveFocus();
    expect(screen.getByText("0:04")).toBeInTheDocument();
    await wait(100);
    expect(said()).toBe("Recorded, 4 seconds");
  });

  it.each([
    ["audio/webm", "recording.webm"],
    ["audio/mp4", "recording.m4a"],
    ["audio/ogg", "recording.ogg"],
  ])("names a file of %s %s", async (type, name) => {
    supported = type;
    const { last } = setup();
    await press("Record");
    await press("Stop");
    expect(last()?.[0]).toMatchObject({ name, type });
  });

  it("doesn't count a pause, and keeps the microphone through it", async () => {
    const { last } = setup();
    await press("Record");
    await wait(2000);
    await press("Pause");
    expect(screen.getByText("Paused")).toBeInTheDocument();
    expect(button("Continue")).toHaveFocus();
    await wait(9000);
    expect(screen.getByRole("timer")).toHaveTextContent("0:02");
    expect(isOff()).toBe(false);
    await press("Continue");
    await wait(1000);
    expect(screen.getByRole("timer")).toHaveTextContent("0:03");
    await press("Stop");
    expect(last()?.[1]).toEqual({ duration: 3 });
  });

  it("counts the last ten seconds down, says so once, and keeps the file at the limit", async () => {
    const { last } = setup({ maxDuration: 30 });
    await press("Record");
    await wait(19_000);
    expect(screen.getByRole("timer")).toHaveTextContent("0:19");
    await wait(1100);
    expect(screen.getByRole("timer")).toHaveTextContent("0:10 left");
    expect(said()).toBe("10 seconds left");
    await wait(3000);
    expect(screen.getByRole("timer")).toHaveTextContent("0:07 left");
    expect(said()).toBe("10 seconds left");
    await wait(7000);
    expect(last()?.[1]).toEqual({ duration: 30 });
    expect(isOff()).toBe(true);
    expect(button("Play, Your recording")).toHaveFocus();
  });

  it("deletes a short one at once", async () => {
    const { onValueChange, last } = setup();
    await press("Record");
    await wait(3000);
    await press("Delete");
    expect(isOff()).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(button("Record")).toHaveFocus();
    await press("Record");
    await press("Stop");
    await press("Delete");
    expect(last()).toEqual([null, { duration: null }]);
    expect(button("Record")).toHaveFocus();
    await wait(100);
    expect(said()).toBe("Deleted");
  });

  it("asks before it deletes more than ten seconds, and rests meanwhile", async () => {
    const { last } = setup();
    await press("Record");
    await wait(12_000);
    await press("Delete");
    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(/It is 12 seconds long/);
    await wait(5000);
    fireEvent.click(button("Keep it"));
    await wait(500);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(button("Delete")).toHaveFocus();
    await wait(1000);
    await press("Stop");
    const { duration } = last()?.[1] ?? {};
    // What passed after "Keep it" counts again, and the five seconds of the question don't.
    expect(duration).toBeCloseTo(13.5, 1);

    await press("Delete");
    fireEvent.click(screen.getByRole("alertdialog").querySelectorAll("button")[1] as HTMLElement);
    await wait(500);
    expect(last()).toEqual([null, { duration: null }]);
    expect(button("Record")).toHaveFocus();
  });

  it.each([
    ["NotAllowedError", /may not use the microphone\. Allow it/],
    ["NotFoundError", /No microphone was found\. Connect one/],
    ["NotReadableError", /Another app is using the microphone\. Close it/],
    ["TypeError", /didn’t work\. Try again/],
  ])("says what to do after %s, and tries again", async (name, text) => {
    getUserMedia.mockRejectedValueOnce(Object.assign(new Error("No"), { name }));
    const onError = vi.fn();
    setup({ onError });
    await press("Record");
    expect(button("Record")).toHaveAccessibleDescription(text);
    expect(button("Record")).toHaveFocus();
    await wait(100);
    expect(said()).toMatch(text);
    expect(onError).toHaveBeenCalledTimes(1);
    await press("Record");
    expect(button("Stop")).toBeInTheDocument();
  });

  it("tells a page without HTTPS from a browser that can't", async () => {
    Reflect.deleteProperty(navigator, "mediaDevices");
    const { unmount } = setup();
    await press("Record");
    expect(button("Record")).toHaveAccessibleDescription(/use another one/);
    unmount();
    vi.stubGlobal("isSecureContext", false);
    setup();
    await press("Record");
    expect(button("Record")).toHaveAccessibleDescription(/begins with https/);
  });

  it("takes the question back, and gives back a permission that comes later", async () => {
    let allow = (_: FakeStream) => {};
    getUserMedia.mockReturnValue(
      new Promise((resolve) => {
        allow = resolve;
      }),
    );
    setup();
    await press("Record");
    expect(button("Cancel")).toHaveAccessibleDescription(/^Waiting for the microphone/);
    await press("Cancel");
    const stream = new FakeStream();
    streams.push(stream);
    allow(stream);
    await settle();
    expect(isOff()).toBe(true);
    expect(button("Record")).toHaveFocus();
  });

  it("turns the microphone off when it goes", async () => {
    const { unmount, onValueChange } = setup();
    await press("Record");
    unmount();
    await settle();
    expect(isOff()).toBe(true);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("keeps what there is when the microphone is pulled out", async () => {
    const { last } = setup();
    await press("Record");
    await wait(2000);
    act(() => streams[0]?.tracks[0]?.end());
    await settle();
    expect(last()?.[1]).toEqual({ duration: 2 });
  });

  it("stops and keeps the recording when it is disabled meanwhile", async () => {
    const { rerender, last, onValueChange } = setup();
    await press("Record");
    await wait(1000);
    rerender(<AudioRecorder locale="en" onValueChange={onValueChange} disabled />);
    await settle();
    expect(last()?.[1]).toEqual({ duration: 1 });
    expect(isOff()).toBe(true);
    expect(button("Delete")).toBeDisabled();
  });

  it("asks before the tab closes only while it records", async () => {
    setup();
    const leaves = () => window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
    expect(leaves()).toBe(true);
    await press("Record");
    expect(leaves()).toBe(false);
    await press("Stop");
    expect(leaves()).toBe(true);
  });

  it("can do without the pause and without the player", async () => {
    setup({ pausable: false, playback: false });
    await press("Record");
    expect(none("Pause")).toBeNull();
    await wait(2000);
    await press("Stop");
    expect(none("Play, Your recording")).toBeNull();
    expect(screen.getByText("Recorded, 2 seconds", { selector: "p" })).toHaveFocus();
    await press("Delete");
    expect(button("Record")).toBeInTheDocument();
  });

  it("shows the value of its owner", async () => {
    const file = new File(["sound"], "greeting.mp3", { type: "audio/mpeg" });
    const { rerender, onValueChange } = setup({ value: file });
    expect(button("Play, Your recording")).toBeInTheDocument();
    // It can't be made again, and nobody knows how long it is: so there is a question.
    await press("Delete");
    expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(/^Once it is deleted/);
    fireEvent.click(screen.getByRole("alertdialog").querySelectorAll("button")[1] as HTMLElement);
    await wait(500);
    expect(onValueChange).toHaveBeenCalledWith(null, { duration: null });
    expect(button("Play, Your recording")).toBeInTheDocument();
    rerender(<AudioRecorder locale="en" value={null} onValueChange={onValueChange} />);
    expect(button("Record")).toBeInTheDocument();
  });

  it("belongs to its Field, and is sent and reset with its form", async () => {
    let sent: FormDataEntryValue[] = [];
    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      sent = new FormData(event.currentTarget).getAll("answer");
    };
    render(
      <Form onSubmit={onSubmit}>
        <Field name="answer">
          <FieldLabel>Your answer</FieldLabel>
          <AudioRecorder required locale="en" />
          <FieldDescription>In your own words.</FieldDescription>
          <FieldError match="valueMissing">Record an answer.</FieldError>
        </Field>
        <button type="submit">Send</button>
        <button type="reset">Clear</button>
      </Form>,
    );
    expect(screen.getByRole("group", { name: "Your answer" })).toHaveAccessibleDescription(
      "In your own words.",
    );
    fireEvent.click(button("Send"));
    await wait(100);
    expect(sent).toEqual([]);
    expect(screen.getByText("Record an answer.")).toBeInTheDocument();
    expect(button("Record")).toHaveFocus();
    await press("Record");
    await press("Stop");
    fireEvent.click(button("Send"));
    await wait(100);
    // Its name takes part in the check. That the file is sent in its place only a browser shows.
    expect(sent[0]).toBe("recording.webm");
    fireEvent.click(button("Clear"));
    await wait(100);
    expect(button("Record")).toBeInTheDocument();
    // A reset while it records throws that away as well.
    await press("Record");
    fireEvent.click(button("Clear"));
    await wait(100);
    expect(isOff()).toBe(true);
    expect(button("Record")).toBeInTheDocument();
  });

  it("records once in StrictMode, and draws on a server", async () => {
    const onValueChange = vi.fn();
    render(<AudioRecorder locale="en" onValueChange={onValueChange} />, { wrapper: StrictMode });
    await press("Record");
    expect(recorders).toBe(1);
    await press("Stop");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(renderToString(<AudioRecorder />)).toContain("Up to 5 minutes");
  });
});
