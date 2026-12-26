// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FormCreate } from "./form-create";
import * as data from "./form-create-data";
import { onSaleIn } from "./form-create-fields";
import { sampleNote } from "./form-create-sample";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

testSectionContract(FormCreate, {
  // The page around it has the main landmark. Its sections and the preview are landmarks of their own.
  landmark: "none",
  level: 1,
  looks: [{ mayCreate: false }, { onSaveDraft: null }],
  optional: { description: null, back: null },
  data,
  later: [
    // In what somebody typed, and in closed selects.
    data.values.title,
    data.values.about,
    ...data.values.tickets.map(({ name }) => name),
    ...data.kinds.map(({ label }) => label),
    ...data.halls.map(({ label }) => label),
  ],
});

const fits: data.EventValues = {
  ...data.values,
  day: "2099-03-20",
  tickets: data.values.tickets.map((ticket) => ({ ...ticket, places: ticket.places ?? 5 })),
};
const empty: data.EventValues = {
  ...fits,
  title: "",
  kind: null,
  day: null,
  tickets: [{ name: "", price: null, places: null }],
};

describe("FormCreate", () => {
  const address = () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x");
    vi.spyOn(URL, "revokeObjectURL").mockReturnValue();
  };
  const box = (name: string) => screen.getByRole("textbox", { name }) as HTMLInputElement;
  const type = (name: string, value: string) =>
    act(async () => void fireEvent.change(box(name), { target: { value } }));
  const press = (name: string, times = 1) =>
    act(async () => {
      const button = screen.getByRole("button", { name });
      for (let time = 0; time < times; time++) fireEvent.click(button);
    });
  const preview = () => screen.getByRole("region", { name: "Preview" });

  it("creates once with what is in the form, however often Create is pressed", async () => {
    const onCreate = vi.fn(async () => ({ href: "/events/41" }));
    render(<FormCreate values={fits} onCreate={onCreate} />);
    await type("Title", "Strings by daylight");
    await press("Create event", 3);
    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(onCreate).toHaveBeenCalledWith({ ...fits, title: "Strings by daylight" }, []);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Strings by daylight");
    expect(screen.getByRole("link", { name: "See its page" }).getAttribute("href")).toBe(
      "/events/41",
    );
  });

  it("says everything that is missing, and sends nothing", async () => {
    const onCreate = vi.fn(async () => {});
    render(<FormCreate values={empty} onCreate={onCreate} />);
    await press("Create event");
    expect(onCreate).not.toHaveBeenCalled();
    const { labels } = data;
    for (const words of [
      labels.needsTitle,
      labels.needsKind,
      labels.needsDay,
      labels.needsName,
      labels.needsPrice,
      labels.needsPlaces,
    ]) {
      expect(screen.getAllByText(words, { exact: false }).length).toBeGreaterThan(0);
    }
  });

  it("knows how many places a hall has, and says it at the hall", async () => {
    const onCreate = vi.fn(async () => {});
    const tickets = [{ name: "All", price: "5", places: 130 }];
    render(<FormCreate values={{ ...fits, tickets }} onCreate={onCreate} />);
    expect(screen.getByText("130 of 60 places on sale")).toBeTruthy();
    await press("Create event");
    expect(onCreate).not.toHaveBeenCalled();
    expect(
      screen.getAllByText(/Mirror Room has 60 places, and 130 are on sale\./).length,
    ).toBeGreaterThan(0);
    // Fewer tickets are as good as a larger hall.
    const places = box("Places");
    await act(async () => {
      fireEvent.change(places, { target: { value: "50" } });
      fireEvent.blur(places);
    });
    expect(screen.queryByText(/and 130 are on sale/)).toBeNull();
    await press("Create event");
    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it("keeps every value when nothing was created, and says why", async () => {
    const onCreate = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("The server is resting."))
      .mockRejectedValueOnce({})
      .mockResolvedValueOnce();
    render(<FormCreate values={fits} onCreate={onCreate} />);
    await type("Title", "Kept");
    await press("Create event");
    expect(screen.getByText("The server is resting.")).toBeTruthy();
    expect(box("Title").value).toBe("Kept");
    await press("Create event");
    expect(screen.getByText(data.labels.notSaved)).toBeTruthy();
    await press("Create event");
    expect(onCreate).toHaveBeenCalledTimes(3);
  });

  it("says at the field what the server has against it", async () => {
    const onCreate = vi.fn(async () => {
      throw { fields: { title: "There is one of this name." } };
    });
    render(<FormCreate values={fits} onCreate={onCreate} />);
    await press("Create event");
    expect(box("Title").getAttribute("aria-invalid")).toBe("true");
    expect(screen.getAllByText(/There is one of this name\./).length).toBeGreaterThan(0);
  });

  it("takes a no that is returned for one, at the field or in the bar", async () => {
    const onCreate = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, message: "The calendar is closed." })
      .mockResolvedValueOnce({ ok: false, errors: { title: "There is one of this name." } })
      .mockResolvedValueOnce({ ok: false, canceled: true });
    render(<FormCreate values={fits} onCreate={onCreate} />);
    await press("Create event");
    expect(screen.getByText("The calendar is closed.")).toBeTruthy();
    await press("Create event");
    expect(box("Title").getAttribute("aria-invalid")).toBe("true");
    await press("Create event");
    expect(onCreate).toHaveBeenCalledTimes(3);
    expect(box("Title").value).toBe(fits.title);
    expect(screen.queryByText(data.labels.notSaved)).toBeNull();
  });

  it("isn't held back by what the server said of the last try", async () => {
    const onCreate = vi
      .fn()
      .mockRejectedValueOnce({ fields: { hall: "The hall is taken on this day." } })
      .mockResolvedValueOnce({});
    render(<FormCreate values={fits} onCreate={onCreate} />);
    await press("Create event");
    expect(screen.getAllByText(/The hall is taken on this day\./).length).toBeGreaterThan(0);
    // Another day helps as well as another hall. The words stay until it is tried.
    await type("Title", "On another day");
    expect(screen.getAllByText(/The hall is taken on this day\./).length).toBeGreaterThan(0);
    await press("Create event");
    expect(onCreate).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("button", { name: "Create another" })).toBeTruthy();
  });

  it("shows no words of the browser's, and doesn't claim that nothing was created", async () => {
    const onCreate = () => Promise.reject(new TypeError("Failed to fetch"));
    render(<FormCreate values={fits} onCreate={onCreate} />);
    await press("Create event");
    expect(screen.queryByText("Failed to fetch")).toBeNull();
    expect(screen.getByText(data.labels.notSaved)).toBeTruthy();
    expect(data.labels.notSaved).not.toContain("Nothing was created");
  });

  it("takes nothing in while it creates, as it would be lost", async () => {
    render(<FormCreate values={fits} onCreate={() => new Promise(() => {})} />);
    await press("Create event");
    await type("Title", "Too late");
    expect(box("Title").value).toBe(fits.title);
  });

  it("saves a draft only where somebody keeps it, and the sample says that nobody does", async () => {
    const first = render(<FormCreate values={fits} onCreate={async () => {}} />);
    expect(screen.queryByRole("button", { name: "Save as draft" })).toBeNull();
    first.unmount();
    vi.useFakeTimers();
    try {
      render(<FormCreate values={fits} />);
      await press("Save as draft");
      await act(async () => void (await vi.advanceTimersByTimeAsync(1000)));
      expect(screen.queryByText(data.labels.draftSaved)).toBeNull();
      expect(screen.getByText(sampleNote)).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps on the device what was typed while the draft was saved", async () => {
    vi.useFakeTimers();
    try {
      let saved = () => {};
      const onSaveDraft = () => new Promise<void>((done) => (saved = done));
      render(<FormCreate values={fits} draftKey="event-new" onSaveDraft={onSaveDraft} />);
      await press("Save as draft");
      await type("Title", "Typed on");
      await act(async () => void (await vi.advanceTimersByTimeAsync(2000)));
      await act(async () => saved());
      expect(JSON.stringify({ ...localStorage })).toContain("Typed on");
    } finally {
      vi.useRealTimers();
    }
  });

  it("asks before leaving with another picture than the saved one", async () => {
    address();
    render(<FormCreate values={fits} onSaveDraft={async () => {}} onCreate={async () => {}} />);
    const choose = (name: string) =>
      act(async () => {
        const input = document.querySelector("input[type=file]") as HTMLInputElement;
        const files = [new File(["x"], name, { type: "image/png" })];
        fireEvent.change(input, { target: { files } });
      });
    const asks = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
    await choose("one.png");
    expect(asks()).toBe(true);
    await press("Save as draft");
    expect(asks()).toBe(false);
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: /one\.png/ })));
    await choose("two.png");
    expect(asks()).toBe(true);
  });

  it("hands the pictures over without pretending to send them", async () => {
    address();
    const onCreate = vi.fn(async () => {});
    render(<FormCreate values={fits} onCreate={onCreate} />);
    const file = new File(["x"], "stage.png", { type: "image/png" });
    await act(async () => {
      const input = document.querySelector("input[type=file]") as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });
    });
    await press("Create event");
    const [, pictures] = onCreate.mock.calls[0] as unknown as [unknown, { file: File }[]];
    expect(pictures.map((picture) => picture.file === file)).toEqual([true]);
  });

  it("offers a draft that it finds, and fills nothing in unasked", async () => {
    vi.useFakeTimers();
    try {
      const first = render(<FormCreate values={fits} draftKey="event-new" />);
      act(() => void fireEvent.change(box("Title"), { target: { value: "Half done" } }));
      act(() => void vi.advanceTimersByTime(2000));
      first.unmount();
      render(<FormCreate values={fits} draftKey="event-new" />);
      act(() => void vi.advanceTimersByTime(100));
      expect(screen.getByText("“Half done” is still on this device.")).toBeTruthy();
      expect(box("Title").value).toBe(fits.title);
      act(() => void fireEvent.click(screen.getByRole("button", { name: data.labels.goOn })));
      expect(box("Title").value).toBe("Half done");
    } finally {
      vi.useRealTimers();
    }
  });

  it("saves a draft that isn't finished", async () => {
    const onSaveDraft = vi.fn(async () => {});
    render(<FormCreate values={empty} mayCreate={false} onSaveDraft={onSaveDraft} />);
    expect(screen.queryByRole("button", { name: "Create event" })).toBeNull();
    expect(screen.getByText(data.labels.noPublish)).toBeTruthy();
    await press("Save as draft");
    expect(onSaveDraft).toHaveBeenCalledWith(empty, []);
    expect(screen.getByText(data.labels.draftSaved)).toBeTruthy();
  });

  it("shows in the preview what is typed, and what isn't said yet", async () => {
    render(<FormCreate values={fits} />);
    await type("Title", "Seen at once");
    expect(within(preview()).getByText("Seen at once")).toBeTruthy();
    expect(within(preview()).getByText("Free")).toBeTruthy();
    expect(within(preview()).getByText("€18")).toBeTruthy();
    await type("Title", " ");
    expect(within(preview()).getByText(data.labels.untitled)).toBeTruthy();
  });

  it("begins with an empty form for another one", async () => {
    render(<FormCreate values={fits} onCreate={async () => {}} />);
    await press("Create event");
    await press("Create another");
    expect(box("Title").value).toBe("");
    expect(document.activeElement).toBe(box("Title"));
    expect(screen.queryByText(data.labels.needsTitle)).toBeNull();
  });
});

describe("onSaleIn", () => {
  it("counts a row without a number as none", () => {
    expect(onSaleIn([])).toBe(0);
    expect(onSaleIn(data.values.tickets)).toBe(55);
  });
});
