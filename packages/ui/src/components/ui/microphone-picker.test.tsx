import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Field, FieldLabel } from "./field.js";
import { MicrophonePicker, type UseAudioDevicesReturn } from "./microphone-picker.js";

type Found = Pick<MediaDeviceInfo, "deviceId" | "kind" | "label" | "groupId">;

const input = (deviceId: string, label: string, groupId = deviceId): Found => ({
  deviceId,
  label,
  groupId,
  kind: "audioinput",
});

const webcam = input("cam", "Desk Webcam (046d:085c)");
const headset = input("head", "Travel Headset");

const track = () => ({
  stop: vi.fn(),
  readyState: "live",
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
});

let found: Found[];
let state: PermissionState;
/** What the browser answers to the question for the microphone. */
let answer: () => void;
let tracks: ReturnType<typeof track>[];
let media: EventTarget & { getUserMedia: ReturnType<typeof vi.fn> };

const nameless = (one: Found) => ({ ...one, deviceId: "", label: "", groupId: "" });
const live = () => tracks.filter((one) => one.stop.mock.calls.length === 0);

beforeEach(() => {
  found = [
    input("default", "Default - Desk Webcam (046d:085c)", "cam"),
    input("communications", "Communications - Travel Headset", "head"),
    webcam,
    headset,
  ];
  state = "prompt";
  answer = () => {
    state = "granted";
  };
  tracks = [];
  media = Object.assign(new EventTarget(), {
    enumerateDevices: async () => (state === "granted" ? found : found.map(nameless)),
    getUserMedia: vi.fn(async () => {
      answer();
      const own = track();
      tracks.push(own);
      return {
        getTracks: () => [own],
        getAudioTracks: () => [own],
        addEventListener: () => {},
        removeEventListener: () => {},
      };
    }),
  });
  vi.stubGlobal(
    "navigator",
    Object.create(navigator, {
      mediaDevices: { get: () => media },
      permissions: {
        value: { query: async () => Object.assign(new EventTarget(), { state }) },
      },
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const plug = (next: Found[]) =>
  act(async () => {
    found = next;
    media.dispatchEvent(new Event("devicechange"));
  });
const refuse = (name: string) => () => {
  throw new DOMException("no", name);
};
const picker = () => screen.findByRole("combobox", { name: "Microphone" });
const openList = async () => {
  await userEvent.click(await picker());
  return screen.findByRole("listbox");
};
const optionsOf = (list: HTMLElement) =>
  within(list)
    .getAllByRole("option")
    .map((one) => one.textContent);

describe("MicrophonePicker", () => {
  it("asks only on a press, closes the microphone at once and keeps the focus", async () => {
    render(<MicrophonePicker />);
    const allow = await screen.findByRole("button", { name: "Allow microphone" });
    expect(allow).toHaveAccessibleDescription(/shows your microphones/);
    expect(media.getUserMedia).not.toHaveBeenCalled();
    await userEvent.click(allow);
    expect(await picker()).toHaveFocus();
    expect(media.getUserMedia).toHaveBeenCalledTimes(1);
    expect(live()).toEqual([]);
  });

  it("puts the system's choice first and leaves out what is listed twice", async () => {
    state = "granted";
    render(<MicrophonePicker test={false} />);
    expect(optionsOf(await openList())).toEqual([
      "System default (Desk Webcam)",
      "Desk Webcam",
      "Travel Headset",
    ]);
  });

  it("numbers two of the same make", async () => {
    state = "granted";
    found = [input("a", "USB Mic"), input("b", "USB Mic")];
    render(<MicrophonePicker test={false} />);
    expect(optionsOf(await openList()).slice(1)).toEqual(["USB Mic", "USB Mic (2)"]);
  });

  it("keeps a device that is pulled out, falls back, and comes back by itself", async () => {
    state = "granted";
    const active = vi.fn();
    const change = vi.fn();
    render(
      <MicrophonePicker defaultValue="head" onActiveDeviceChange={active} onValueChange={change} />,
    );
    expect(await picker()).toHaveTextContent("Travel Headset");
    await plug([webcam]);
    expect(await picker()).toHaveTextContent("Travel Headset, not connected");
    expect(active).toHaveBeenLastCalledWith("");
    await plug([webcam, headset]);
    expect((await picker()).textContent).toBe("Travel Headset");
    expect(active).toHaveBeenLastCalledWith("head");
    expect(change).not.toHaveBeenCalled();
  });

  it("shows the name from the last visit for a device that never was here", async () => {
    state = "granted";
    render(<MicrophonePicker value="studio" valueLabel="Studio Mic" />);
    await waitFor(async () =>
      expect(await picker()).toHaveTextContent("Studio Mic, not connected"),
    );
  });

  it("gives the form the chosen one also while the browser doesn't tell the names", async () => {
    render(
      <form data-testid="form">
        <MicrophonePicker name="microphone" defaultValue="head" />
      </form>,
    );
    await screen.findByRole("button", { name: "Allow microphone" });
    const form = screen.getByTestId("form") as HTMLFormElement;
    expect(new FormData(form).getAll("microphone")).toEqual(["head"]);
  });

  it("doesn't send back to a device that is gone when the last one goes too", async () => {
    state = "granted";
    const active = vi.fn();
    render(<MicrophonePicker defaultValue="head" onActiveDeviceChange={active} />);
    await picker();
    await plug([webcam]);
    expect(active.mock.calls).toEqual([[""]]);
    await plug([]);
    expect(active.mock.calls).toEqual([[""]]);
    await plug([webcam, headset]);
    expect(active.mock.calls).toEqual([[""], ["head"]]);
  });

  it("listens to the chosen one only while the list is open", async () => {
    state = "granted";
    const change = vi.fn();
    render(<MicrophonePicker onValueChange={change} />);
    const list = await openList();
    expect(within(list).queryByRole("meter")).toBeNull();
    expect(screen.getByRole("meter", { name: "Input level" })).toBeInTheDocument();
    await waitFor(() => expect(live()).toHaveLength(1));
    await userEvent.click(within(list).getByRole("option", { name: "Travel Headset" }));
    expect(change).toHaveBeenCalledWith("head", {
      id: "head",
      label: "Travel Headset",
      isDefault: false,
    });
    // It stays open, to see whether that one works.
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await waitFor(() =>
      expect(media.getUserMedia).toHaveBeenLastCalledWith({
        audio: { deviceId: { exact: "head" } },
      }),
    );
    expect(live()).toHaveLength(1);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(live()).toEqual([]));
  });

  it("says after three seconds that there was no sound", async () => {
    state = "granted";
    render(<MicrophonePicker />);
    await openList();
    const status = screen.getByText("Say something");
    expect(status).toHaveAttribute("role", "status");
    await waitFor(() => expect(status).toHaveTextContent("No sound yet"), { timeout: 4000 });
  });

  it("has its own words for denied, for none and for a page without HTTPS", async () => {
    const texts = [];
    const hint = () => document.querySelector("[data-slot=microphone-picker-hint]");

    state = "denied";
    const first = render(<MicrophonePicker />);
    expect(await screen.findByRole("button", { name: "Try again" })).toBeEnabled();
    texts.push(hint()?.textContent);
    first.unmount();

    state = "granted";
    found = [];
    const second = render(<MicrophonePicker />);
    expect(await screen.findByRole("button", { name: "No microphone" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    texts.push(hint()?.textContent);
    second.unmount();

    vi.stubGlobal("isSecureContext", false);
    vi.stubGlobal("navigator", Object.create(navigator, { mediaDevices: { value: undefined } }));
    render(<MicrophonePicker />);
    await screen.findByRole("button", { name: "No microphone" });
    texts.push(hint()?.textContent);

    expect(texts).toEqual([
      expect.stringMatching(/blocks/),
      expect.stringMatching(/Connect one/),
      expect.stringMatching(/HTTPS/),
    ]);
  });

  it("says aloud that it was refused, and lets a closed question be asked again", async () => {
    answer = refuse("NotAllowedError");
    render(<MicrophonePicker />);
    const allow = await screen.findByRole("button", { name: "Allow microphone" });
    await userEvent.click(allow);
    // The browser would still ask: nobody has said no.
    expect(await screen.findByRole("button", { name: "Allow microphone" })).toHaveFocus();
    answer = () => {
      state = "denied";
      refuse("NotAllowedError")();
    };
    await userEvent.click(allow);
    expect(await screen.findByRole("alert")).toHaveTextContent(/blocks the microphone/);
    expect(screen.getByRole("button", { name: "Try again" })).toHaveFocus();
  });

  it("names the devices of every picker once one of them was allowed to", async () => {
    render(
      <>
        <MicrophonePicker label="First" />
        <MicrophonePicker label="Second" />
      </>,
    );
    const [first] = await screen.findAllByRole("button", { name: "Allow microphone" });
    await userEvent.click(first as HTMLElement);
    expect(await screen.findByRole("combobox", { name: "First" })).toBeInTheDocument();
    expect(await screen.findByRole("combobox", { name: "Second" })).toBeInTheDocument();
  });

  it("offers speakers only where the browser can choose one", async () => {
    render(<MicrophonePicker kind="output" />);
    expect(await screen.findByText(/set in your system/)).toBeInTheDocument();
  });

  it("belongs to its Field and its form, and goes back with it", async () => {
    state = "granted";
    render(
      <form data-testid="form">
        <Field>
          <FieldLabel>Your microphone</FieldLabel>
          <MicrophonePicker name="mic" defaultValue="cam" test={false} />
        </Field>
      </form>,
    );
    const form = screen.getByTestId("form") as HTMLFormElement;
    const trigger = await screen.findByRole("combobox", { name: "Your microphone" });
    await waitFor(() => expect(trigger).toHaveTextContent("Desk Webcam"));
    await userEvent.click(trigger);
    await userEvent.click(await screen.findByRole("option", { name: "Travel Headset" }));
    expect(new FormData(form).get("mic")).toBe("head");
    await act(async () => {
      form.reset();
      await new Promise((done) => setTimeout(done, 5));
    });
    expect(screen.getByRole("combobox")).toHaveTextContent("Desk Webcam");
  });

  it("draws the state it is given, and asks the browser nothing then", async () => {
    const devices: UseAudioDevicesReturn = {
      devices: [],
      permission: "prompt",
      error: null,
      pending: false,
      request: vi.fn(async () => true),
    };
    render(<MicrophonePicker audioDevices={devices} />);
    fireEvent.click(screen.getByRole("button", { name: "Allow microphone" }));
    expect(devices.request).toHaveBeenCalledTimes(1);
    expect(media.getUserMedia).not.toHaveBeenCalled();
  });

  it("renders on a server as the closed list", () => {
    expect(renderToString(<MicrophonePicker />)).toContain("System default");
  });
});
