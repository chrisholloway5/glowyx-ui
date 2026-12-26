import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  type MediaAsset,
  MediaPicker,
  MediaPickerBrowser,
  type MediaPickerBrowserProps,
  MediaPickerContent,
  type MediaPickerProps,
  MediaPickerTrigger,
  type MediaUploadTask,
} from "./media-picker.js";

const assets: MediaAsset[] = [
  { id: "a", name: "harbour.jpg", src: "/a.jpg", alt: "Boats at noon", folder: "places" },
  { id: "b", name: "hills.jpg", src: "/b.jpg", folder: "places", width: 1200, height: 800 },
  { id: "c", name: "dish.jpg", src: "/c.jpg", folder: "food", bytes: 248_000 },
  { id: "d", name: "concert.mp4", src: "/d.mp4", duration: 94 },
  { id: "e", name: "menu.pdf", src: "/e.pdf" },
];
const folders = [
  { id: "places", name: "Places", count: 2 },
  { id: "food", name: "Food" },
];

const Picker = <Multiple extends boolean = false>(
  props: Partial<MediaPickerProps<Multiple>> & { title?: string },
) => (
  <MediaPicker assets={assets} {...props}>
    <MediaPickerTrigger />
    <MediaPickerContent title={props.title} />
  </MediaPicker>
);

const trigger = () => screen.getByRole("button", { name: "Choose media" });
const open = () => userEvent.click(trigger());
const option = (name: RegExp | string) => screen.getByRole("option", { name });
const names = () =>
  [...document.querySelectorAll("[data-slot=media-picker-name]")].map((name) => name.textContent);
const chosen = () =>
  [...document.querySelectorAll<HTMLElement>("[data-slot=media-picker-tile][data-selected]")].map(
    (tile) => tile.dataset.id,
  );
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const search = (text: string) =>
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: text } });
const input = () => document.querySelector("input[type=file]") as HTMLInputElement;
const file = (name: string, type = "image/jpeg", size = 4) =>
  new File(["x".repeat(size)], name, { type });
/** As the browser does after its dialog. */
const choose = (...files: File[]) =>
  fireEvent.change(input(), { target: { files } as unknown as EventTarget });

/** An `onUpload` that is answered by hand. */
function byHand() {
  const tasks: (MediaUploadTask & {
    done: (asset: MediaAsset) => void;
    fail: (error: Error) => void;
  })[] = [];
  const onUpload = (task: MediaUploadTask) =>
    new Promise<MediaAsset>((done, fail) => {
      tasks.push({ ...task, done, fail });
    });
  return { tasks, onUpload };
}

describe("MediaPicker", () => {
  it("chooses a file, and takes it over with Use", async () => {
    const change = vi.fn();
    render(<Picker onValueChange={change} />);
    await open();
    expect(screen.getByRole("dialog", { name: "Choose media" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Use none" })).toBeDisabled();
    await userEvent.click(option("harbour.jpg, Picture, Boats at noon"));
    expect(chosen()).toEqual(["a"]);
    expect(change).not.toHaveBeenCalled();
    await expectNoA11yViolations(screen.getByRole("dialog"));
    await press("Use");
    expect(change).toHaveBeenCalledExactlyOnceWith("a", [assets[0]]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(trigger()).toHaveFocus();
  });

  it("leaves the value as it was when the window is closed in any other way", async () => {
    const change = vi.fn();
    render(<Picker defaultValue="b" onValueChange={change} />);
    await open();
    expect(chosen()).toEqual(["b"]);
    await userEvent.click(option(/^dish/));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await open();
    expect(chosen()).toEqual(["b"]);
    await userEvent.click(option(/^dish/));
    await press("Cancel");
    expect(change).not.toHaveBeenCalled();
  });

  it("uses a file at once with Enter or a double press", async () => {
    const change = vi.fn();
    render(<Picker onValueChange={change} />);
    await open();
    option(/^hills/).focus();
    await userEvent.keyboard("{Enter}");
    expect(change).toHaveBeenLastCalledWith("b", [assets[1]]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await open();
    await userEvent.dblClick(option(/^dish/));
    expect(change).toHaveBeenLastCalledWith("c", [assets[2]]);
    expect(change).toHaveBeenCalledTimes(2);
  });

  it("can take the only file away again", async () => {
    const change = vi.fn();
    render(<Picker defaultValue="b" onValueChange={change} />);
    await open();
    await press("Clear");
    expect(screen.getByRole("button", { name: "Clear" })).toHaveFocus();
    await press("Use none");
    expect(change).toHaveBeenCalledExactlyOnceWith(null, []);
  });

  it("keeps the order in which several are chosen", async () => {
    const change = vi.fn();
    render(<Picker multiple defaultValue={["c"]} onValueChange={change} />);
    await open();
    await userEvent.click(option(/^harbour/));
    await userEvent.click(option(/^menu/));
    await userEvent.click(option(/^dish/));
    expect(option(/^menu/).querySelector("[data-slot=media-picker-mark]")).toHaveTextContent("2");
    expect(screen.getByText("2 chosen")).toBeInTheDocument();
    await press("Use 2 files");
    expect(change).toHaveBeenCalledExactlyOnceWith(["a", "e"], [assets[0], assets[4]]);
  });

  it("is open and holds a value as its owner says", async () => {
    const asked = vi.fn();
    const change = vi.fn();
    render(<Picker open value="a" onOpenChange={asked} onValueChange={change} />);
    expect(chosen()).toEqual(["a"]);
    await userEvent.dblClick(option(/^hills/));
    expect(change).toHaveBeenCalledExactlyOnceWith("b", [assets[1]]);
    expect(asked).toHaveBeenCalledWith(false, expect.anything());
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("begins with all files each time, and not with those that were chosen before", async () => {
    render(<Picker multiple defaultValue={["a"]} />);
    await open();
    await userEvent.click(option(/^dish/));
    await press("Show chosen");
    expect(names()).toEqual(["harbour.jpg", "dish.jpg"]);
    await press("Cancel");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await open();
    expect(screen.getByRole("button", { name: "Show chosen" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(names()).toHaveLength(5);
    expect(chosen()).toEqual(["a"]);
  });

  it("speaks another language", async () => {
    render(
      <Picker
        title="Titelbild"
        labels={{ trigger: "Bild wählen", use: () => "Nehmen", oneOf: () => "Bild" }}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Bild wählen" }));
    expect(screen.getByRole("dialog", { name: "Titelbild" })).toBeInTheDocument();
    expect(option("hills.jpg, Bild")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nehmen" })).toBeInTheDocument();
  });

  it("tells what its parts need", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<MediaPickerTrigger />)).toThrow("MediaPickerTrigger must stand inside");
    error.mockRestore();
  });
});

describe("MediaPicker: in a form", () => {
  const entries = (form: HTMLElement) => new FormData(form as HTMLFormElement).getAll("photos");

  it("sends an entry for each id, and goes back with the form", async () => {
    render(
      <form aria-label="Flat">
        <Picker multiple name="photos" defaultValue={["b", "a"]} />
        <button type="reset">Reset</button>
      </form>,
    );
    const form = screen.getByRole("form");
    expect(entries(form)).toEqual(["b", "a"]);
    await open();
    await userEvent.click(option(/^dish/));
    expect(entries(form)).toEqual(["b", "a"]);
    await press("Use 3 files");
    expect(entries(form)).toEqual(["b", "a", "c"]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await press("Reset");
    await waitFor(() => expect(entries(form)).toEqual(["b", "a"]));
  });

  it("is named by its Field, and says when something has to be chosen", async () => {
    const submit = vi.fn((event) => event.preventDefault());
    render(
      <Form onSubmit={submit}>
        <Field name="photos">
          <FieldLabel>Cover</FieldLabel>
          <Picker required />
          <FieldError match="valueMissing">Choose a cover.</FieldError>
        </Field>
        <button type="submit">Save</button>
      </Form>,
    );
    const button = screen.getByRole("button", { name: "Cover Choose media" });
    await press("Save");
    expect(await screen.findByText("Choose a cover.")).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
    await waitFor(() => expect(button).toHaveFocus());
    expect(button).toHaveAttribute("data-invalid");
    await userEvent.click(button);
    // The search in the window is no control of that Field.
    expect(screen.getByRole("searchbox")).toHaveAccessibleName("Search media");
    await userEvent.dblClick(option(/^hills/));
    await waitFor(() => expect(screen.queryByText("Choose a cover.")).toBeNull());
  });

  it("can be out of use", () => {
    render(<Picker disabled name="photos" defaultValue="a" />);
    expect(trigger()).toBeDisabled();
  });
});

const Page = <Multiple extends boolean = false>(
  props: Partial<MediaPickerBrowserProps<Multiple>>,
) => <MediaPickerBrowser assets={assets} {...props} />;

describe("MediaPickerBrowser", () => {
  it("chooses at once, and gives its other props to the element", async () => {
    const change = vi.fn();
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <MediaPickerBrowser
        multiple
        assets={assets}
        onValueChange={change}
        ref={ref}
        id="library"
        className="h-96"
      />,
    );
    expect(ref.current).toHaveAttribute("id", "library");
    expect(ref.current).toHaveClass("h-96");
    expect(ref.current).not.toHaveClass("h-144");
    await userEvent.click(option(/^dish/));
    expect(change).toHaveBeenCalledExactlyOnceWith(["c"], [assets[2]]);
    await expectNoA11yViolations(container);
  });

  it("chooses a run with Shift, by press and by key", async () => {
    const change = vi.fn();
    render(<Page multiple onValueChange={change} />);
    await userEvent.click(option(/^hills/));
    fireEvent.click(option(/^concert/), { shiftKey: true });
    expect(chosen()).toEqual(["b", "c", "d"]);
    fireEvent.keyDown(option(/^harbour/), { key: " ", shiftKey: true });
    expect(change).toHaveBeenLastCalledWith(["b", "c", "d", "a"], expect.anything());
    await userEvent.click(option(/^dish/));
    expect(chosen()).toEqual(["a", "b", "d"]);
  });

  it("stops at the most that may be chosen, and says why", async () => {
    const change = vi.fn();
    render(<Page multiple max={2} defaultValue={["a", "b"]} onValueChange={change} />);
    const full = "2 of 2 chosen. Take one away to choose another.";
    expect(screen.getByText(full)).toBeInTheDocument();
    expect(option(/^dish/)).toHaveAttribute("aria-disabled", "true");
    expect(option(/^harbour/)).not.toHaveAttribute("aria-disabled");
    fireEvent.click(option(/^dish/));
    expect(change).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getAllByText(full)).toHaveLength(2));
    await userEvent.click(option(/^harbour/));
    await userEvent.click(option(/^dish/));
    expect(change).toHaveBeenLastCalledWith(["b", "c"], expect.anything());
  });

  it("counts truly when more are chosen than may be, and takes none away by itself", async () => {
    const change = vi.fn();
    render(<Page multiple max={2} defaultValue={["a", "b", "c"]} onValueChange={change} />);
    expect(screen.getByText("3 of 2 chosen")).toBeInTheDocument();
    fireEvent.click(option(/^menu/));
    expect(change).not.toHaveBeenCalled();
    expect(chosen()).toEqual(["a", "b", "c"]);
    await userEvent.click(option(/^hills/));
    expect(change).toHaveBeenCalledExactlyOnceWith(["a", "c"], [assets[0], assets[2]]);
  });

  it("keeps what is chosen while the search and the folder hide it", async () => {
    const change = vi.fn();
    render(<Page multiple folders={folders} defaultValue={["a"]} onValueChange={change} />);
    search("DISH jpg");
    expect(names()).toEqual(["dish.jpg"]);
    await userEvent.click(option(/^dish/));
    expect(change).toHaveBeenLastCalledWith(["a", "c"], [assets[0], assets[2]]);
    // The description is searched, too.
    search("noon");
    expect(names()).toEqual(["harbour.jpg"]);
    search("");
    const list = screen.getByRole("listbox", { name: "Folders", hidden: true });
    fireEvent.click(within(list).getByRole("option", { name: /^Places/, hidden: true }));
    expect(names()).toEqual(["harbour.jpg", "hills.jpg"]);
    expect(screen.getByText("2 chosen")).toBeInTheDocument();
  });

  it("shows one kind, and no more kinds than there are", async () => {
    const { rerender } = render(<Page />);
    const kinds = screen.getByRole("radiogroup", { name: "Kind of file" });
    expect(within(kinds).getAllByRole("radio")).toHaveLength(4);
    await userEvent.click(within(kinds).getByRole("radio", { name: "Videos" }));
    expect(names()).toEqual(["concert.mp4"]);
    rerender(<Page kinds={["image"]} />);
    expect(screen.queryByRole("radiogroup", { name: "Kind of file" })).toBeNull();
  });

  it("shows the chosen ones by themselves, in their order", async () => {
    render(<Page multiple defaultValue={["d", "a"]} />);
    const only = screen.getByRole("button", { name: "Show chosen" });
    await userEvent.click(only);
    expect(names()).toEqual(["concert.mp4", "harbour.jpg"]);
    // One that is taken away stays, so that a slip can be put right.
    await userEvent.click(option(/^concert/));
    expect(names()).toEqual(["concert.mp4", "harbour.jpg"]);
    expect(chosen()).toEqual(["a"]);
    await userEvent.click(only);
    expect(names()).toHaveLength(5);
  });

  it("shows a chosen file that it knows nothing of by its id, to be taken away", async () => {
    const change = vi.fn();
    render(<Page multiple mode="server" defaultValue={["a", "x-17"]} onValueChange={change} />);
    expect(screen.getByText("2 chosen")).toBeInTheDocument();
    await press("Show chosen");
    expect(names()).toEqual(["harbour.jpg", "x-17"]);
    await userEvent.click(option(/^x-17/));
    expect(change).toHaveBeenCalledExactlyOnceWith(["a"], [assets[0]]);
  });

  it("doesn't send the form around it with Enter in the search", async () => {
    const submit = vi.fn((event) => event.preventDefault());
    render(
      <form onSubmit={submit}>
        <Page />
      </form>,
    );
    await userEvent.type(screen.getByRole("searchbox"), "dish{Enter}");
    expect(names()).toEqual(["dish.jpg"]);
    expect(submit).not.toHaveBeenCalled();
  });

  it("says what is chosen and no longer there, and takes it away", async () => {
    const change = vi.fn();
    render(<Page multiple defaultValue={["a", "gone"]} onValueChange={change} />);
    expect(screen.getByText("1 chosen file is no longer there.")).toBeInTheDocument();
    await press("Take it away");
    expect(change).toHaveBeenCalledExactlyOnceWith(["a"], [assets[0]]);
    expect(screen.queryByText("1 chosen file is no longer there.")).toBeNull();
  });

  it("shows the facts of the file that the focus is on", () => {
    render(<Page renderDetails={({ id }) => <p>Used on {id === "b" ? "2 pages" : "none"}</p>} />);
    const details = screen.getByRole("group", { name: "Details", hidden: true });
    expect(details).toHaveTextContent("Choose a file to see more of it.");
    act(() => option(/^hills/).focus());
    expect(details).toHaveTextContent("hills.jpg");
    expect(details).toHaveTextContent("1200 × 800");
    expect(details).toHaveTextContent("Used on 2 pages");
    act(() => option(/^concert/).focus());
    expect(details).toHaveTextContent("1:34");
    expect(details.querySelector("video")).toHaveAccessibleName("concert.mp4");
  });

  it("draws again only what a key or a press changes", async () => {
    const drawn: string[] = [];
    const renderPicture = ({ id }: MediaAsset, place: string) => {
      if (place === "tile") drawn.push(id);
      return <i />;
    };
    const many = Array.from({ length: 100 }, (_, index) => ({
      id: `m${index}`,
      name: `m${index}.jpg`,
      src: "",
    }));
    render(<Page multiple assets={many} renderPicture={renderPicture} />);
    act(() => option(/^m0\./).focus());
    drawn.length = 0;
    // A letter goes to the next as an arrow does, which needs a layout.
    fireEvent.keyDown(option(/^m0\./), { key: "m" });
    expect(option(/^m1\./)).toHaveFocus();
    expect(new Set(drawn).size).toBeLessThanOrEqual(2);
    drawn.length = 0;
    fireEvent.click(option(/^m5\./));
    expect(new Set(drawn).size).toBeLessThanOrEqual(3);
  });
});

describe("MediaPickerBrowser: without files to show", () => {
  it("tells an empty library from a search that finds nothing", async () => {
    const { rerender } = render(<Page assets={[]} />);
    expect(screen.getByText("No media yet")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Upload" })).toBeNull();
    rerender(<Page assets={[]} onUpload={async () => assets[0] as MediaAsset} />);
    expect(screen.getAllByRole("button", { name: "Upload" })).toHaveLength(2);
    rerender(<Page />);
    search("zebra");
    expect(screen.getByText("Nothing found")).toBeInTheDocument();
    screen.getByRole("button", { name: "Show everything" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(names()).toHaveLength(5);
    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(document.body).not.toHaveFocus();
  });

  it("shows what went wrong, in place of the files or above them", async () => {
    const retry = vi.fn();
    const { rerender } = render(<Page assets={[]} error="No answer." onRetry={retry} />);
    expect(screen.getByText("The media didn't load")).toBeInTheDocument();
    expect(screen.getByText("No answer.")).toBeInTheDocument();
    await press("Try again");
    expect(retry).toHaveBeenCalledTimes(1);
    rerender(<Page error onRetry={retry} />);
    expect(names()).toHaveLength(5);
    expect(screen.getByText("The media didn't load")).toBeInTheDocument();
  });

  it("waits with grey tiles, and dims the files that are there", () => {
    const { rerender } = render(<Page assets={[]} loading />);
    expect(screen.getByText("Loading media")).toHaveRole("status");
    expect(screen.queryByText("No media yet")).toBeNull();
    rerender(<Page loading />);
    expect(screen.getByRole("listbox", { name: "Media" })).toHaveAttribute("aria-busy", "true");
  });
});

describe("MediaPickerBrowser: uploads", () => {
  const sea: MediaAsset = { id: "s", name: "sea.jpg", src: "/s.jpg" };

  it("chooses a file as soon as it is there, and puts it first", async () => {
    const { tasks, onUpload } = byHand();
    const change = vi.fn();
    render(<Page multiple defaultValue={["a"]} onUpload={onUpload} onValueChange={change} />);
    choose(file("sea.jpg"));
    const row = screen.getByRole("list", { name: "Uploads" });
    act(() => tasks[0]?.onProgress(40.4));
    expect(within(row).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "40");
    await act(async () => tasks[0]?.done(sea));
    expect(change).toHaveBeenCalledExactlyOnceWith(["a", "s"], [assets[0], sea]);
    expect(names()[0]).toBe("sea.jpg");
    expect(screen.queryByRole("list", { name: "Uploads" })).toBeNull();
    await waitFor(() => expect(screen.getByText("sea.jpg uploaded")).toBeInTheDocument());
  });

  it("sends three at a time, and two that end together both count", async () => {
    const { tasks, onUpload } = byHand();
    const change = vi.fn();
    render(<Page multiple onUpload={onUpload} onValueChange={change} />);
    choose(...["1", "2", "3", "4"].map((name) => file(`${name}.jpg`)));
    expect(tasks).toHaveLength(3);
    expect(screen.getByText(/Waiting/)).toBeInTheDocument();
    await act(async () => {
      tasks[0]?.done({ id: "1", name: "1.jpg", src: "" });
      tasks[1]?.done({ id: "2", name: "2.jpg", src: "" });
    });
    expect(change.mock.lastCall?.[0]).toEqual(["1", "2"]);
    expect(tasks).toHaveLength(4);
  });

  it("says why a file isn't taken, and lets one that failed be tried again", async () => {
    const { tasks, onUpload } = byHand();
    render(<Page kinds={["image"]} maxSize={2000} onUpload={onUpload} />);
    expect(input()).toHaveAttribute("accept", "image/*");
    choose(
      file("big.jpg", "image/jpeg", 2001),
      file("menu.pdf", "application/pdf"),
      file("sea.jpg"),
    );
    expect(screen.getByText("big.jpg is too large. The limit is 2 kB.")).toBeInTheDocument();
    expect(
      screen.getByText("menu.pdf is not a type of file that can be added here."),
    ).toBeInTheDocument();
    await act(async () => tasks[0]?.fail(new Error("The disk is full.")));
    expect(screen.getByText(/The disk is full\./)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /again|retry/i }));
    expect(tasks).toHaveLength(2);
    await act(async () => tasks[1]?.done(sea));
    expect(chosen()).toEqual(["s"]);
  });

  it("shows one that arrives among the chosen ones, too", async () => {
    const { tasks, onUpload } = byHand();
    render(<Page multiple defaultValue={["a"]} onUpload={onUpload} />);
    choose(file("sea.jpg"));
    await press("Show chosen");
    await act(async () => tasks[0]?.done(sea));
    expect(screen.getByText("2 chosen")).toBeInTheDocument();
    expect(names()).toEqual(["harbour.jpg", "sea.jpg"]);
  });

  it("leaves the only file that people have chosen while it was on its way", async () => {
    const { tasks, onUpload } = byHand();
    const change = vi.fn();
    render(<Page defaultValue="a" onUpload={onUpload} onValueChange={change} />);
    choose(file("sea.jpg"));
    await userEvent.click(option(/^dish/));
    await act(async () => tasks[0]?.done(sea));
    expect(names()[0]).toBe("sea.jpg");
    expect(chosen()).toEqual(["c"]);
    expect(change).toHaveBeenCalledExactlyOnceWith("c", [assets[2]]);
    choose(file("lake.jpg"));
    await act(async () => tasks[1]?.fail(new Error("The disk is full.")));
    await userEvent.click(option(/^dish/));
    await press("Try lake.jpg again");
    await act(async () => tasks[2]?.done({ id: "l", name: "lake.jpg", src: "" }));
    expect(chosen()).toEqual(["l"]);
  });

  it("forgets one that its owner has taken over and deletes", async () => {
    const { tasks, onUpload } = byHand();
    const { rerender } = render(<Page multiple onUpload={onUpload} />);
    choose(file("sea.jpg"));
    await act(async () => tasks[0]?.done(sea));
    rerender(<Page multiple onUpload={onUpload} assets={[sea, ...assets]} />);
    expect(names()).toHaveLength(6);
    rerender(<Page multiple onUpload={onUpload} />);
    expect(names()).toHaveLength(5);
    expect(screen.getByText("1 chosen file is no longer there.")).toBeInTheDocument();
  });

  it("sends a file again that failed, and refuses one that is on its way", async () => {
    const { tasks, onUpload } = byHand();
    render(<Page onUpload={onUpload} />);
    const same = file("sea.jpg");
    choose(same);
    choose(same);
    expect(tasks).toHaveLength(1);
    expect(screen.getByText("sea.jpg is on its way already.")).toBeInTheDocument();
    await act(async () => tasks[0]?.fail(new Error("The disk is full.")));
    choose(same);
    expect(tasks).toHaveLength(2);
    expect(screen.queryByText("sea.jpg is on its way already.")).toBeNull();
    expect(screen.queryByText(/The disk is full\./)).toBeNull();
    expect(document.querySelectorAll("[data-slot=media-picker-uploads] > li")).toHaveLength(1);
  });

  it("names the first files that it doesn't take, and counts the others", () => {
    render(<Page kinds={["image"]} onUpload={byHand().onUpload} />);
    const refused = () =>
      [...document.querySelectorAll("[data-slot=media-picker-refused]")].map(
        (line) => line.textContent,
      );
    const papers = ["1", "2", "3", "4", "5"].map((name) => file(`${name}.pdf`, "application/pdf"));
    choose(...papers.slice(0, 3));
    expect(refused()).toHaveLength(3);
    choose(...papers);
    expect(refused()).toHaveLength(3);
    expect(refused().at(-1)).toBe("3 more files were not added.");
  });

  it("stops one that is cancelled, and all when the picker goes", async () => {
    const { tasks, onUpload } = byHand();
    const { unmount } = render(<Page onUpload={onUpload} />);
    choose(file("1.jpg"), file("2.jpg"));
    fireEvent.click(screen.getByRole("button", { name: "Cancel the upload of 1.jpg" }));
    expect(tasks[0]?.signal.aborted).toBe(true);
    expect(tasks[1]?.signal.aborted).toBe(false);
    // A server that didn't hear of it may still answer.
    await act(async () => tasks[0]?.done(sea));
    expect(names()).toHaveLength(5);
    expect(chosen()).toEqual([]);
    unmount();
    expect(tasks[1]?.signal.aborted).toBe(true);
  });

  it("keeps one that failed while the window was closed, to be tried again", async () => {
    const { tasks, onUpload } = byHand();
    render(<Picker onUpload={onUpload} />);
    await open();
    choose(file("sea.jpg"), file("lake.jpg"));
    await press("Cancel");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await act(async () => {
      tasks[0]?.fail(new Error("The disk is full."));
      tasks[1]?.done({ id: "l", name: "lake.jpg", src: "" });
    });
    await open();
    expect(names()[0]).toBe("lake.jpg");
    expect(chosen()).toEqual([]);
    expect(screen.getByText(/The disk is full\./)).toBeInTheDocument();
    await press("Try sea.jpg again");
    await act(async () => tasks[2]?.done(sea));
    expect(chosen()).toEqual(["s"]);
  });

  it("goes on while the window is closed, and chooses nothing then", async () => {
    const { tasks, onUpload } = byHand();
    const change = vi.fn();
    render(<Picker onUpload={onUpload} onValueChange={change} />);
    await open();
    choose(file("sea.jpg"));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(tasks[0]?.signal.aborted).toBe(false);
    await act(async () => tasks[0]?.done(sea));
    await open();
    expect(names()[0]).toBe("sea.jpg");
    expect(chosen()).toEqual([]);
    expect(change).not.toHaveBeenCalled();
  });
});

function Server({ onAsk }: { onAsk: (query: string) => void }) {
  const [query, setQuery] = useState("");
  return (
    <Page
      multiple
      mode="server"
      kinds={["image", "video"]}
      query={query}
      onQueryChange={(next) => {
        onAsk(next);
        setQuery(next);
      }}
      assets={query ? assets.slice(1, 2) : assets.slice(0, 1)}
      known={assets.slice(3, 4)}
      defaultValue={["d"]}
      total={query ? 1 : 300}
    />
  );
}

describe("MediaPickerBrowser: from a server", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("asks once people stop typing, and draws what comes as it is", () => {
    const ask = vi.fn();
    render(<Server onAsk={ask} />);
    expect(names()).toEqual(["harbour.jpg"]);
    fireEvent.click(option(/^harbour/));
    search("z");
    search("zz");
    expect(screen.getByRole("searchbox")).toHaveValue("zz");
    expect(ask).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(400));
    expect(ask).toHaveBeenCalledExactlyOnceWith("zz");
    // Nothing here has two z in its name: the server knows better.
    expect(names()).toEqual(["hills.jpg"]);
    // It still knows the two that this answer doesn't hold.
    expect(screen.getByText("2 chosen")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show chosen" }));
    expect(names()).toEqual(["concert.mp4", "harbour.jpg"]);
  });
});

describe("MediaPicker: on a server", () => {
  it("wakes up without a complaint", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const ui = (
      <StrictMode>
        <Page multiple folders={folders} defaultValue={["b"]} layout="list" />
        <Picker name="cover" defaultValue="a" />
      </StrictMode>
    );
    const host = document.createElement("div");
    host.innerHTML = renderToString(ui);
    document.body.append(host);
    expect(host.textContent).toContain("harbour.jpg");
    const root = await act(async () => hydrateRoot(host, ui));
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    host.remove();
    error.mockRestore();
  });
});
