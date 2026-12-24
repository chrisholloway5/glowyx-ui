import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AvatarUpload, type AvatarUploadProps } from "./avatar-upload.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";

vi.mock("../../lib/image-export.js", async (load) => ({
  ...(await load<typeof import("../../lib/image-export.js")>()),
  exportImage: vi.fn(async (_: unknown, { type = "image/webp" }) => new Blob(["cut"], { type })),
  // jsdom reads no pictures. This one goes by what is in the file, as the real one does.
  loadBitmap: vi.fn(async (file: File) => {
    if (file.size === 5) throw new Error("not a picture");
    return { close() {} };
  }),
}));

const own = Object.getOwnPropertyDescriptors(HTMLImageElement.prototype);
beforeEach(() => {
  const values = { complete: true, naturalWidth: 1200, naturalHeight: 800 };
  for (const [name, value] of Object.entries(values)) {
    Object.defineProperty(HTMLImageElement.prototype, name, {
      configurable: true,
      get: () => value,
    });
  }
  URL.createObjectURL = vi.fn((file: Blob) => `blob:${(file as File).name}`);
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  for (const name of ["complete", "naturalWidth", "naturalHeight"] as const) {
    Object.defineProperty(HTMLImageElement.prototype, name, own[name] as PropertyDescriptor);
  }
});

const png = (name = "ada.png", text = "picture") => new File([text], name, { type: "image/png" });
const root = () => document.querySelector("[data-slot=avatar-upload]") as HTMLElement;
const chooser = () => document.querySelector("[data-slot=avatar-upload-input]") as HTMLInputElement;
const main = () => document.querySelector("[data-slot=avatar-upload-button]") as HTMLButtonElement;
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const error = () => document.querySelector("[data-slot=avatar-upload-error]")?.textContent;
const choose = async (file: File) => {
  await act(async () => {
    fireEvent.change(chooser(), { target: { files: [file] } });
  });
};
const press = async (element: Element) => {
  await act(async () => {
    fireEvent.click(element);
  });
};
/** Uses the crop, once the browser has said that the picture in the window is there. */
const use = async () => {
  fireEvent.load(screen.getByRole("dialog").querySelector("img") as Element);
  await press(button("Use picture"));
};
/** What the form around it sends. jsdom reads it without the event that every browser has. */
const sent = () => {
  const form = document.forms[0] as HTMLFormElement;
  const formData = new FormData(form);
  form.dispatchEvent(Object.assign(new Event("formdata", { bubbles: true }), { formData }));
  return formData.getAll("picture");
};
const Upload = (props: Partial<AvatarUploadProps>) => (
  <AvatarUpload personName="Ada Lovelace" {...props} />
);
const Beside = (props: Partial<AvatarUploadProps>) => (
  <Upload layout="beside" crop={false} {...props} />
);
function Held() {
  const [value, setValue] = useState<File | null | undefined>();
  return (
    <>
      <Beside src="/ada.jpg" name="picture" value={value} onValueChange={setValue} />
      <output>{value === null ? "removed" : (value?.name ?? "unchanged")}</output>
      <button type="button" onClick={() => setValue(undefined)}>
        Saved
      </button>
    </>
  );
}
/** A server that waits for the test. */
function server() {
  const calls: {
    file: File;
    signal: AbortSignal;
    onProgress: (progress: number) => void;
    done: (answer?: { src?: string }) => void;
    fail: (error: Error) => void;
  }[] = [];
  const onUpload: NonNullable<AvatarUploadProps["onUpload"]> = (file, context) =>
    new Promise((done, fail) => {
      calls.push({ file, ...context, done, fail });
    });
  return { calls, onUpload };
}

it("names its button after the person, and opens the choice of a file at once without a picture", async () => {
  const { rerender } = render(<Upload />);
  const click = vi.spyOn(chooser(), "click").mockImplementation(() => {});
  expect(root()).toHaveAccessibleName("Picture of Ada Lovelace");
  expect(root()).toHaveTextContent("AL");
  await press(button("Add a picture of Ada Lovelace"));
  expect(click).toHaveBeenCalledOnce();

  rerender(<Upload src="/ada.jpg" />);
  expect(button("Change picture of Ada Lovelace")).toHaveAttribute("aria-haspopup", "menu");
  await press(main());
  const items = await screen.findAllByRole("menuitem");
  expect(items.map((item) => item.textContent)).toEqual(["Choose a picture", "Crop", "Remove"]);
  await press(items[0] as Element);
  expect(click).toHaveBeenCalledTimes(2);
});

it("doesn't offer to crop a picture that a script may not read", () => {
  render(<Upload layout="beside" src="https://pictures.example/ada.jpg" />);
  expect(screen.queryByRole("button", { name: "Crop" })).toBeNull();
  expect(button("Remove")).toBeInTheDocument();
});

it("gives the cropped file, and lets the first one be cropped anew", async () => {
  const onValueChange = vi.fn();
  render(<Upload layout="beside" output={{ width: 256 }} onValueChange={onValueChange} />);
  await choose(png());
  expect(screen.getByRole("dialog", { name: "Crop the picture" })).toBeInTheDocument();
  expect(onValueChange).not.toHaveBeenCalled();
  await use();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  const [file] = onValueChange.mock.calls[0] as [File];
  expect(file).toMatchObject({ name: "ada.webp", type: "image/webp" });

  const { exportImage } = await import("../../lib/image-export.js");
  expect(vi.mocked(exportImage).mock.lastCall?.[1]).toMatchObject({ width: 256 });
  await press(button("Crop"));
  await use();
  expect(vi.mocked(exportImage).mock.lastCall?.[0]).toHaveProperty("name", "ada.png");
});

it("changes nothing when the crop is called off", async () => {
  const onValueChange = vi.fn();
  render(<Upload onValueChange={onValueChange} />);
  await choose(png());
  await press(button("Cancel"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(onValueChange).not.toHaveBeenCalled();
});

it("takes the same file twice", async () => {
  const onValueChange = vi.fn();
  // Before React sees the input: it keeps the setter that it finds.
  const value = vi.spyOn(HTMLInputElement.prototype, "value", "set");
  render(<Beside onValueChange={onValueChange} />);
  await choose(png());
  expect(value).toHaveBeenCalledWith("");
  value.mockRestore();
  await press(button("Remove"));
  await choose(png());
  expect(onValueChange.mock.calls.map(([file]) => file?.name)).toEqual([
    "ada.png",
    undefined,
    "ada.png",
  ]);
});

it("says what is wrong with a file and keeps the picture", async () => {
  const onValueChange = vi.fn();
  render(<Beside src="/ada.jpg" maxSize={20_000} locale="en" onValueChange={onValueChange} />);
  await choose(new File(["words"], "notes.txt", { type: "text/plain" }));
  expect(error()).toBe(
    "This isn’t a picture we can take. Choose a file of type PNG, JPEG or WebP.",
  );
  expect(button("Choose a picture")).toHaveAccessibleDescription(error() as string);
  await choose(png("large.png", "x".repeat(20_001)));
  expect(error()).toBe("This file is too large. Choose one of up to 20 kB.");
  await choose(png("empty.png", ""));
  expect(error()).toBe("This file is empty. Choose another one.");
  // A text file under another name.
  await choose(png("notes.png", "words"));
  expect(error()).toBe("This file can’t be read as a picture. Choose another one.");
  expect(onValueChange).not.toHaveBeenCalled();
  expect(root()).toHaveAttribute("data-invalid");
  await choose(png());
  expect(error()).toBeUndefined();
  expect(onValueChange).toHaveBeenCalledOnce();
});

it("names each type once", async () => {
  render(<Beside accept=".jpg, .jpeg, image/avif, image/*" />);
  await choose(new File(["words"], "notes.txt", { type: "text/plain" }));
  expect(error()).toBe("This isn’t a picture we can take. Choose a file of type JPEG or AVIF.");
});

it("tells a removed picture from one that hasn't changed, and undoes it", async () => {
  const onValueChange = vi.fn();
  render(
    <form>
      <Beside src="/ada.jpg" name="picture" onValueChange={onValueChange} />
    </form>,
  );
  expect(sent()).toEqual([]);
  await press(button("Remove"));
  expect(onValueChange).toHaveBeenLastCalledWith(null);
  expect(sent()).toEqual([""]);
  await press(button("Undo removing"));
  expect(onValueChange).toHaveBeenLastCalledWith(undefined);
  expect(sent()).toEqual([]);
});

it("puts the file into its form, and starts again with it", async () => {
  render(
    <form>
      <input name="picture" defaultValue="another" />
      <Beside name="picture" required />
      <button type="reset">Start again</button>
    </form>,
  );
  const form = document.forms[0] as HTMLFormElement;
  expect(form.checkValidity()).toBe(false);
  await choose(png());
  expect(form.checkValidity()).toBe(true);
  const [text, file] = sent();
  expect(text).toBe("another");
  expect(file).toBeInstanceOf(File);
  expect(file).toMatchObject({ name: "ada.png", size: 7 });

  await press(button("Start again"));
  await waitFor(() => expect(sent()).toEqual(["another"]));
  expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
});

it("shows a file at once while it is sent, and then gives its address to the form", async () => {
  const { calls, onUpload } = server();
  const onValueChange = vi.fn();
  render(
    <form>
      <Beside name="picture" onUpload={onUpload} onValueChange={onValueChange} />
    </form>,
  );
  await choose(png());
  expect(URL.createObjectURL).toHaveBeenCalledOnce();
  const ring = screen.getByRole("progressbar", { name: "Uploading the picture" });
  expect(ring).not.toHaveAttribute("aria-valuenow");
  act(() => calls[0]?.onProgress(0.4));
  expect(ring).toHaveAttribute("aria-valuenow", "40");
  expect(onValueChange).not.toHaveBeenCalled();
  await act(async () => calls[0]?.done({ src: "/pictures/7.webp" }));
  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(onValueChange).toHaveBeenCalledOnce();
  expect(sent()).toEqual(["/pictures/7.webp"]);
});

it("brings the old picture back after a failure, and sends the same file again", async () => {
  const { calls, onUpload } = server();
  const onValueChange = vi.fn();
  const labels = { failed: (reason: unknown) => `No luck: ${(reason as Error).message}` };
  render(
    <Beside src="/ada.jpg" onUpload={onUpload} onValueChange={onValueChange} labels={labels} />,
  );
  await choose(png());
  await act(async () => calls[0]?.fail(new Error("no network")));
  expect(error()).toBe("No luck: no network");
  expect(onValueChange).not.toHaveBeenCalled();
  await press(button("Try again"));
  expect(calls[1]?.file).toBe(calls[0]?.file);
  expect(error()).toBeUndefined();
  await act(async () => calls[1]?.done());
  expect(onValueChange).toHaveBeenCalledWith(calls[0]?.file);
});

it("stops an upload that is called off, replaced or left behind", async () => {
  const { calls, onUpload } = server();
  const onValueChange = vi.fn();
  const { unmount } = render(
    <Upload crop={false} onUpload={onUpload} onValueChange={onValueChange} />,
  );
  await choose(png());
  await press(button("Cancel upload"));
  expect(calls[0]?.signal.aborted).toBe(true);
  expect(screen.queryByRole("progressbar")).toBeNull();
  await act(async () => calls[0]?.done());

  await choose(png("one.png"));
  await choose(png("two.png"));
  expect(calls.map(({ signal }) => signal.aborted)).toEqual([true, true, false]);
  unmount();
  expect(calls[2]?.signal.aborted).toBe(true);
  expect(onValueChange).not.toHaveBeenCalled();
});

it("goes on with an upload when the next file is refused, and hears no progress after its end", async () => {
  const { calls, onUpload } = server();
  const onValueChange = vi.fn();
  render(<Beside onUpload={onUpload} onValueChange={onValueChange} />);
  await choose(png());
  await choose(png("empty.png", ""));
  expect(error()).toBe("This file is empty. Choose another one.");
  expect(calls[0]?.signal.aborted).toBe(false);
  await act(async () => calls[0]?.done());
  expect(onValueChange).toHaveBeenCalledWith(calls[0]?.file);
  act(() => calls[0]?.onProgress(1));
  expect(screen.queryByRole("progressbar")).toBeNull();
});

it("takes a file that is dropped on it, and none beside it", async () => {
  const onValueChange = vi.fn();
  render(
    <>
      <Beside onValueChange={onValueChange} />
      <p>Elsewhere</p>
    </>,
  );
  const file = png();
  const drop = async (target: Element) => {
    const event = new Event("drop", { bubbles: true, cancelable: true });
    const items = [{ kind: "file", type: file.type, getAsFile: () => file }];
    Object.assign(event, { dataTransfer: { items, files: [file], types: ["Files"] } });
    await act(async () => {
      target.dispatchEvent(event);
    });
    return event.defaultPrevented;
  };
  // The browser would open the file in place of the page.
  expect(await drop(screen.getByText("Elsewhere"))).toBe(true);
  expect(onValueChange).not.toHaveBeenCalled();
  expect(await drop(root())).toBe(true);
  expect(onValueChange).toHaveBeenCalledWith(file);
});

it("follows its owner", async () => {
  render(
    <form>
      <Held />
    </form>,
  );
  await choose(png());
  expect(document.querySelector("output")).toHaveTextContent("ada.png");
  await press(button("Saved"));
  expect(document.querySelector("output")).toHaveTextContent("unchanged");
  expect(sent()).toEqual([]);
  await press(button("Remove"));
  expect(document.querySelector("output")).toHaveTextContent("removed");
});

it("belongs to its Field", () => {
  render(
    <Field invalid>
      <FieldLabel>Your picture</FieldLabel>
      <Upload />
      <FieldDescription>Others see it.</FieldDescription>
      <FieldError match>Add one.</FieldError>
    </Field>,
  );
  expect(root()).toHaveAccessibleName("Your picture");
  expect(root()).toHaveAttribute("data-invalid");
  expect(main()).toHaveAccessibleDescription("Others see it. Add one.");
});

it("keeps the crop's own controls out of its Field", async () => {
  const onFormSubmit = vi.fn();
  render(
    <Form onFormSubmit={onFormSubmit}>
      <Field name="picture">
        <FieldLabel>Your picture</FieldLabel>
        <Upload required />
        <FieldError match="valueMissing">Choose one.</FieldError>
      </Field>
      <button type="submit">Join</button>
    </Form>,
  );
  await choose(png());
  fireEvent.load(screen.getByRole("dialog").querySelector("img") as Element);
  // jsdom measures nothing, so the slider keeps its thumb hidden.
  const zoom = document.querySelector("[data-slot=image-cropper-zoom] input") as HTMLInputElement;
  expect(zoom).toHaveAttribute("aria-label", "Zoom");
  expect(zoom).not.toHaveAttribute("name");
  fireEvent.change(zoom, { target: { value: "2" } });
  await press(button("Cancel"));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  // Nothing was chosen, however far it was zoomed.
  await press(button("Join"));
  expect(screen.getByText("Choose one.")).toBeInTheDocument();
  expect(onFormSubmit).not.toHaveBeenCalled();
});

it("can't be changed while it is disabled or only for reading", async () => {
  const onValueChange = vi.fn();
  const { rerender } = render(<Upload crop={false} disabled onValueChange={onValueChange} />);
  expect(main()).toBeDisabled();
  expect(chooser()).toBeDisabled();
  await choose(png());
  rerender(<Upload crop={false} readOnly onValueChange={onValueChange} />);
  expect(screen.queryByRole("button")).toBeNull();
  await choose(png());
  expect(onValueChange).not.toHaveBeenCalled();
});

it("takes other words, a ref and the props of its element", () => {
  const ref = createRef<HTMLElement>();
  render(
    <StrictMode>
      <AvatarUpload
        personName="Ada Lovelace"
        ref={ref}
        id="picture"
        className="mt-4"
        labels={{ add: (name) => `Bild von ${name} hinzufügen` }}
      />
    </StrictMode>,
  );
  expect(ref.current).toBe(root());
  expect(root()).toHaveClass("mt-4");
  expect(root()).toHaveAttribute("id", "picture");
  expect(button("Bild von Ada Lovelace hinzufügen")).toBeInTheDocument();
});

it("renders on a server", () => {
  expect(renderToString(<Upload src="/ada.jpg" />)).toContain("Change picture of Ada Lovelace");
});
