import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import {
  $create,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  $isTextNode,
  $selectAll,
  type LexicalEditor,
  TextNode,
} from "lexical";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  type RichTextAddition,
  RichTextContent,
  RichTextEditor,
  type RichTextEditorProps,
  type UseRichTextReturn,
  useRichText,
} from "./rich-text-editor.js";

let api: UseRichTextReturn;
let editor: LexicalEditor;
function Reach() {
  api = useRichText();
  editor = api.editor;
  return null;
}

const text = () => screen.getByRole("textbox");

function draw(props: RichTextEditorProps = {}) {
  const onValueChange = vi.fn();
  const view = render(
    <RichTextEditor aria-label="Article" onValueChange={onValueChange} {...props}>
      <RichTextContent />
      <Reach />
    </RichTextEditor>,
  );
  return { ...view, onValueChange, last: () => onValueChange.mock.lastCall?.[0] };
}

/** Runs something in the editor and waits for what comes of it. */
const edit = (run: () => void) =>
  act(async () => {
    editor.update(run, { discrete: true });
  });
const does = (run: () => void) => act(async () => run());
const selectAll = () => edit(() => void $selectAll());

function paste(data: Record<string, string>, files: File[] = []) {
  const event = new Event("paste", { bubbles: true, cancelable: true });
  Object.assign(event, {
    clipboardData: { files, types: Object.keys(data), getData: (type: string) => data[type] ?? "" },
  });
  return act(async () => {
    text().dispatchEvent(event);
  });
}

beforeEach(() => {
  // jsdom has no layout, and Lexical asks for it to scroll.
  Range.prototype.getBoundingClientRect ??= () => new DOMRect();
  URL.createObjectURL = () => "blob:http://localhost/preview";
  URL.revokeObjectURL = () => {};
});

function Page() {
  const [value, setValue] = useState("<p>One</p>");
  return (
    <>
      <button type="button" onClick={() => setValue("")}>
        Clear
      </button>
      <RichTextEditor aria-label="Note" value={value} onValueChange={setValue} />
    </>
  );
}

describe("the value", () => {
  const article =
    '<h2>Garden plans</h2><p>First the <strong>roots <em>and</em></strong> the <a href="https://example.com/bench">bench</a>.</p><ul><li>Spade</li><li>Seeds<ul><li>Thyme</li></ul></li></ul><ol start="3"><li>Dig</li></ol><blockquote>Slowly.<br>Very.</blockquote><pre><code class="language-ts">if (a &lt; b) {\n  dig();\n}</code></pre><hr><img src="https://example.com/a.jpg" alt="A bench"><p>x <u>y</u> <s>z</s> <code>w</code><br><br></p><p><br></p><p>End &amp; out</p>';

  it("goes out as it came in", async () => {
    const { last } = draw({ defaultValue: article });
    await edit(() => void $getRoot().getFirstChildOrThrow().selectEnd?.().insertText("!"));
    expect(last()).toBe(article.replace("plans", "plans!"));
  });

  it("is the same by way of JSON", async () => {
    const html = draw({ defaultValue: article });
    const json = JSON.stringify(editor.getEditorState());
    html.unmount();
    const second = draw({ defaultValue: json, format: "json" });
    await edit(() => void $getRoot().getFirstChildOrThrow().selectEnd?.().insertText("!"));
    const out = second.last();
    second.unmount();
    draw({ defaultValue: out, format: "json" });
    expect(text().textContent).toContain("Garden plans!");
    expect(text().querySelector("img")).toHaveAttribute("alt", "A bench");
  });

  it("isn't called for what was there at first", () => {
    const { onValueChange } = draw({ defaultValue: "<div>One</div>two" });
    expect(text()).toHaveTextContent("Onetwo");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("is empty when nothing is left, and says its letters", async () => {
    const { onValueChange, last } = draw({ defaultValue: "<p>One</p><p>Two</p>" });
    await edit(() => void $getRoot().selectEnd().insertText("!"));
    expect(onValueChange).toHaveBeenLastCalledWith("<p>One</p><p>Two!</p>", { text: "One\nTwo!" });
    await selectAll();
    await edit(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) selection.removeText();
    });
    expect(last()).toBe("");
  });

  it("goes back when its owner keeps the old one", async () => {
    const { last } = draw({ value: "<p>One</p>" });
    await edit(() => void $getRoot().selectEnd().insertText("!"));
    expect(last()).toBe("<p>One!</p>");
    expect(text()).toHaveTextContent(/^One$/);
  });

  it("takes a new one from outside", async () => {
    render(
      <StrictMode>
        <Page />
      </StrictMode>,
    );
    expect(text()).toHaveTextContent("One");
    await userEvent.click(screen.getByRole("button"));
    expect(text()).toHaveTextContent(/^$/);
  });
});

describe("what may be in it", () => {
  it("leaves no script, handler, style or unsafe link", () => {
    draw({
      defaultValue:
        '<p onclick="x()" style="color:red">One <a href="java\nscript:alert(1)">two</a><script>alert(1)</script></p><svg><a href="javascript:x"/></svg><iframe src="https://example.com"></iframe><img src="javascript:x" onerror="x()"><p style="display:none">Tracked</p>',
    });
    const html = text().innerHTML;
    expect(html).not.toMatch(/script|onclick|onerror|iframe|svg|color|href|img|Tracked/i);
    expect(text()).toHaveTextContent(/^One two$/);
  });

  it("keeps to the features, also in JSON", async () => {
    draw({ defaultValue: "<h2>A</h2><p><b>b</b> <a href='https://example.com'>c</a></p>" });
    const json = JSON.stringify(editor.getEditorState()).replace(
      "https://example.com",
      "javascript:alert(1)",
    );
    document.body.replaceChildren();
    draw({ defaultValue: json, format: "json", features: ["link", "h3"] });
    expect(text().querySelector("h3")).toHaveTextContent("A");
    expect(text().querySelector("strong,a,h2")).toBeNull();
    expect(text()).toHaveTextContent("Ab c");
  });

  it("turns what isn't allowed into plain text", () => {
    draw({
      features: ["bold"],
      defaultValue:
        "<h1>A</h1><ul><li>b<ul><li>c</li></ul></li></ul><blockquote>d</blockquote><pre>e\nf</pre><hr><p><i>g</i><b>h</b></p>",
    });
    expect([...text().children].map((block) => block.localName)).toEqual(Array(6).fill("p"));
    expect(text().querySelectorAll("strong")).toHaveLength(1);
  });

  it("changes when the features do", async () => {
    const { rerender } = render(
      <RichTextEditor aria-label="Note" defaultValue="<p><b>One</b></p>" />,
    );
    expect(text().querySelector("strong")).not.toBeNull();
    rerender(<RichTextEditor aria-label="Note" defaultValue="" features={["italic"]} />);
    await waitFor(() => expect(text().querySelector("strong")).toBeNull());
    expect(text()).toHaveTextContent("One");
  });
});

describe("pasting", () => {
  it("keeps the features and drops the rest", async () => {
    const { last } = draw({ features: ["bold", "bullets"] });
    await selectAll();
    await paste({
      "text/html":
        '<b style="font-weight:normal"><h1 style="font-family:Arial">Plan</h1><p><span style="font-weight:700;color:red">Dig</span> <span style="font-style:italic">now</span></p><ul><li>Spade</li></ul><img src="https://tracker.example/x.png"></b>',
      "text/plain": "Plan",
    });
    expect(last()).toBe("<p>Plan</p><p><strong>Dig</strong> now</p><ul><li>Spade</li></ul>");
  });

  it("reads the lists of a word processor", async () => {
    const { last } = draw();
    await selectAll();
    const item = (marker: string, words: string) =>
      `<p class=MsoListParagraph style='mso-list:l0 level1 lfo1'><![if !supportLists]><span style='mso-list:Ignore'>${marker}<span>&nbsp;&nbsp;</span></span><![endif]>${words}<o:p></o:p></p>`;
    await paste({
      "text/html": `<p>Buy</p>${item("·", "Spade")}${item("·", "Seeds")}${item("1.", "Dig")}`,
    });
    expect(last()).toBe("<p>Buy</p><ul><li>Spade</li><li>Seeds</li></ul><ol><li>Dig</li></ol>");
  });

  it("puts a few words in between the others", async () => {
    const { last } = draw({ defaultValue: "<p>Dig here</p>" });
    await edit(() => {
      const words = $getRoot().getFirstDescendant();
      if ($isTextNode(words)) words.select(4, 4);
    });
    await paste({ "text/html": "<meta charset='utf-8'><strong>right</strong><span> </span>" });
    expect(last()).toBe(
      "<p>Dig <strong>right</strong> here</p>".replace("</strong> ", "</strong>"),
    );
  });

  it("links what is selected to an address", async () => {
    const { last } = draw({ defaultValue: "<p>bench</p>" });
    await selectAll();
    await paste({ "text/plain": "https://example.com/bench" });
    expect(last()).toBe('<p><a href="https://example.com/bench">bench</a></p>');
  });

  it("makes paragraphs of plain text", async () => {
    const { last } = draw();
    await selectAll();
    await paste({ "text/plain": "One\r\ntwo\r\n\r\nThree\r\n" });
    expect(last()).toBe("<p>One<br>two</p><p>Three</p>");
  });
});

describe("a drop", () => {
  const drop = (data: Record<string, string>) => {
    const event = new Event("drop", { bubbles: true, cancelable: true });
    const dataTransfer = { files: [], getData: (type: string) => data[type] ?? "" };
    Object.assign(event, { clientX: 1, clientY: 1, dataTransfer });
    return act(async () => void text().dispatchEvent(event));
  };
  /** Says which place is under the pointer: in the way of most browsers, or of Safari until version 26. */
  const under = (find: () => Node | null | undefined, offset: number, isOld = false) => {
    const range = document.createRange();
    const node = find();
    if (node) range.setStart(node, offset);
    const at = node ? { offsetNode: node, offset } : null;
    Object.assign(document, {
      caretPositionFromPoint: isOld ? undefined : () => at,
      caretRangeFromPoint: isOld ? () => node && range : undefined,
    });
  };
  const words = { "text/html": "<b>now</b>", "text/plain": "now" };

  afterEach(() => under(() => null, 0));

  it.each([false, true])("lands where the pointer is (in an old Safari: %s)", async (isOld) => {
    const { last } = draw({ defaultValue: "<p>Dig here</p><p>End</p>" });
    under(() => screen.getByText("Dig here").firstChild, 4, isOld);
    await drop(words);
    expect(last()).toBe("<p>Dig <strong>now</strong>here</p><p>End</p>");
  });

  it("lands behind a divider, and at the end where there is no text", async () => {
    const { last } = draw({ defaultValue: "<hr><p>One</p><p>End</p>" });
    under(() => text().querySelector("hr"), 0);
    await drop(words);
    expect(last()).toBe("<hr><p><strong>now</strong>One</p><p>End</p>");
    under(() => null, 0);
    await drop(words);
    expect(last()).toBe("<hr><p><strong>now</strong>One</p><p>End<strong>now</strong></p>");
  });
});

describe("pictures", () => {
  const photo = new File(["x"], "bench.png", { type: "image/png" });

  it("are refused with a word", async () => {
    draw();
    await selectAll();
    await paste({}, [photo]);
    expect(screen.getByText("Pictures can't be added here.")).toBeVisible();
  });

  it("stand there until their address comes, and aren't in the value before", async () => {
    let give: (address: { src: string; alt: string }) => void = () => {};
    const { last } = draw({
      defaultValue: "<p>One</p>",
      onImagePaste: () => new Promise((resolve) => (give = resolve)),
    });
    await selectAll();
    await edit(() => void $getRoot().selectEnd());
    await paste({}, [photo]);
    expect(text().querySelector("[data-pending] img")).toHaveAttribute("src", expect.any(String));
    expect(last()).not.toContain("img");
    await act(async () => give({ src: "https://example.com/bench.png", alt: "A bench" }));
    expect(text().querySelector("[data-pending]")).toBeNull();
    expect(last()).toContain('<img src="https://example.com/bench.png" alt="A bench">');
  });

  it("go when they can't be uploaded", async () => {
    const { last } = draw({ onImagePaste: () => Promise.reject(new Error("offline")) });
    await selectAll();
    await paste({}, [photo]);
    expect(text().querySelector("img")).toBeNull();
    expect(last()).toBeUndefined();
    expect(screen.getByText("That picture couldn't be added. Try again.")).toBeVisible();
  });

  it("go when the address isn't one for a picture", async () => {
    const { last } = draw({ onImagePaste: async () => "javascript:alert(1)" });
    await selectAll();
    await paste({}, [photo]);
    expect(text().querySelector("img")).toBeNull();
    expect(last()).toBeUndefined();
    expect(screen.getByText("That picture couldn't be added. Try again.")).toBeVisible();
  });

  it("say nothing when somebody took them out before they failed", async () => {
    let fail = () => {};
    draw({
      defaultValue: "<p>One</p>",
      onImagePaste: () => new Promise((_, reject) => (fail = () => reject(new Error("offline")))),
    });
    await selectAll();
    await edit(() => void $getRoot().selectEnd());
    await paste({}, [photo]);
    await does(() => api.run("undo"));
    expect(text().querySelector("img")).toBeNull();
    await act(async () => fail());
    expect(document.querySelector("[data-slot=rich-text-notice]")).toBeNull();
  });
});

describe("nodes of its owner", () => {
  class MentionNode extends TextNode {
    $config() {
      return this.config("mention", { extends: TextNode });
    }
  }
  const mention: RichTextAddition<MentionNode> = {
    node: MentionNode,
    $read: (element) =>
      element.hasAttribute("data-mention")
        ? $create(MentionNode)
            .setTextContent(element.textContent ?? "")
            .setMode("token")
        : null,
    $write: (node) => ({
      tag: "span",
      attributes: { "data-mention": "" },
      text: node.getTextContent(),
    }),
  };

  it.each(["html", "json"] as const)("are in the value, as %s", async (format) => {
    const { last, unmount } = draw({ additions: [mention], format });
    await selectAll();
    await edit(() => $getSelection()?.insertNodes([mention.$read(chip()) as MentionNode]));
    const value = last();
    if (format === "html") expect(value).toBe('<p><span data-mention="">@Ines</span></p>');
    unmount();
    draw({ additions: [mention], format, defaultValue: value });
    expect(text()).toHaveTextContent("@Ines");
    expect(editor.read(() => $getRoot().getAllTextNodes()[0])).toBeInstanceOf(MentionNode);
  });

  function chip() {
    const element = document.createElement("span");
    element.dataset.mention = "";
    element.textContent = "@Ines";
    return element;
  }
});

describe("commands", () => {
  it("turn marks on, off and say when a part has them", async () => {
    const { last } = draw({ defaultValue: "<p>One <strong>two</strong></p>" });
    await selectAll();
    expect(api.isActive("bold")).toBe("mixed");
    await does(() => api.run("italic"));
    expect(api.isActive("italic")).toBe(true);
    expect(last()).toBe("<p><em>One </em><strong><em>two</em></strong></p>");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("italic on"));
    await does(() => api.run("italic"));
    expect(last()).toBe("<p>One <strong>two</strong></p>");
  });

  it("change blocks, and back", async () => {
    const { last } = draw({ defaultValue: "<p>One</p><p>Two</p>" });
    await selectAll();
    const steps = [
      ["h2", "<h2>One</h2><h2>Two</h2>"],
      ["bullets", "<ul><li>One</li><li>Two</li></ul>"],
      ["numbers", "<ol><li>One</li><li>Two</li></ol>"],
      ["quote", "<blockquote>One</blockquote><blockquote>Two</blockquote>"],
      ["quote", "<p>One</p><p>Two</p>"],
      ["codeblock", "<pre><code>One\nTwo</code></pre>"],
    ] as const;
    for (const [command, html] of steps) {
      await does(() => api.run(command));
      expect(last(), command).toBe(html);
    }
    expect(api.isActive("codeblock")).toBe(true);
    await does(() => api.run("undo"));
    expect(last()).toBe("<p>One</p><p>Two</p>");
  });

  it("add a divider with a line after it", async () => {
    const { last } = draw({ defaultValue: "<p>One</p>" });
    await does(() => api.run("divider"));
    expect(last()).toBe("<p>One</p><hr><p><br></p>");
  });

  it("make links of safe addresses only", async () => {
    const { last } = draw({ defaultValue: "<p>bench</p>" });
    await selectAll();
    expect(api.run("link", "javascript:alert(1)")).toBe(false);
    await does(() => api.run("link", "example.com"));
    expect(last()).toBe('<p><a href="https://example.com">bench</a></p>');
    expect(api.link).toBe("https://example.com");
    await does(() => api.run("link", null));
    expect(last()).toBe("<p>bench</p>");
  });

  it("take back the new address of a link", async () => {
    const link = '<p><a href="https://example.com/a">bench</a></p>';
    const { last } = draw({ defaultValue: link });
    await selectAll();
    await does(() => api.run("link", "example.com/b"));
    expect(last()).toBe(link.replace("/a", "/b"));
    await does(() => api.run("undo"));
    expect(last()).toBe(link);
  });

  it("ask for an address", async () => {
    const onLinkRequest = vi.fn(async () => "ines@example.com");
    const { last } = draw({ defaultValue: "<p>Ines</p>", onLinkRequest });
    await selectAll();
    await does(() => fireEvent.keyDown(text(), { key: "k", code: "KeyK", ctrlKey: true }));
    expect(onLinkRequest).toHaveBeenCalledWith(null);
    expect(last()).toBe('<p><a href="mailto:ines@example.com">Ines</a></p>');
  });

  it("ask by the place of the key where the letters are others", async () => {
    const onLinkRequest = vi.fn(async () => null);
    draw({ defaultValue: "<p>Инес</p>", onLinkRequest });
    await selectAll();
    await does(() => fireEvent.keyDown(text(), { key: "л", code: "KeyK", ctrlKey: true }));
    expect(onLinkRequest).toHaveBeenCalledOnce();
  });

  it("say so when the answer is no address, and nothing when it comes too late", async () => {
    let answer: (address: string) => void = () => {};
    const onLinkRequest = () => new Promise<string>((resolve) => (answer = resolve));
    const notice = () => document.querySelector("[data-slot=rich-text-notice]");
    const { rerender, onValueChange } = draw({ defaultValue: "<p>Ines</p>", onLinkRequest });
    await selectAll();
    await does(() => api.run("link"));
    rerender(
      <RichTextEditor aria-label="Article" readOnly onValueChange={onValueChange}>
        <RichTextContent />
        <Reach />
      </RichTextEditor>,
    );
    await act(async () => answer("example.com"));
    expect(notice()).toBeNull();
    expect(onValueChange).not.toHaveBeenCalled();
    rerender(
      <RichTextEditor aria-label="Article" onLinkRequest={onLinkRequest}>
        <RichTextContent />
        <Reach />
      </RichTextEditor>,
    );
    await does(() => api.run("link"));
    await act(async () => answer("javascript:alert(1)"));
    expect(notice()).toHaveTextContent("That isn't an address for a link.");
  });

  it("open a link once with Ctrl, also where the text can only be read", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    draw({ defaultValue: '<p><a href="https://example.com/">it</a></p>', readOnly: true });
    // It is false when the browser's own way was prevented.
    expect(fireEvent.click(screen.getByRole("link"), { ctrlKey: true })).toBe(false);
    expect(open.mock.calls).toEqual([["https://example.com/", "_blank", "noopener"]]);
    open.mockRestore();
  });

  it("give the focus back when there is no address", async () => {
    const onLinkRequest = vi.fn(async () => {
      text().blur();
      return null;
    });
    const { onValueChange } = draw({ defaultValue: "<p>Ines</p>", onLinkRequest });
    await does(() => text().focus());
    await selectAll();
    await does(() => api.run("link"));
    expect(onLinkRequest).toHaveBeenCalled();
    expect(text()).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("leave Ctrl+K to the browser when nobody asks for an address", async () => {
    draw({ defaultValue: "<p>Ines</p>" });
    await selectAll();
    // It is false when the browser's own way was prevented.
    expect(fireEvent.keyDown(text(), { key: "k", code: "KeyK", ctrlKey: true })).toBe(true);
    expect(api.run("link")).toBe(false);
  });

  it("do nothing for what is left out, or when it is read-only", async () => {
    const { onValueChange, unmount } = draw({ features: ["bold"], defaultValue: "<p>One</p>" });
    await selectAll();
    expect(api.run("italic")).toBe(false);
    await does(() => fireEvent.keyDown(text(), { key: "i", code: "KeyI", ctrlKey: true }));
    expect(onValueChange).not.toHaveBeenCalled();
    unmount();
    draw({ readOnly: true });
    expect(api.run("bold")).toBe(false);
    expect(api.disabled).toBe(true);
  });
});

describe("as a field", () => {
  it("belongs to its Field, and an empty one isn't enough", async () => {
    const onSubmit = vi.fn();
    render(
      <Form onFormSubmit={(values) => onSubmit(values)}>
        <Field name="comment">
          <FieldLabel>Comment</FieldLabel>
          <RichTextEditor required defaultValue="<p> </p>" />
          <FieldError>Write something.</FieldError>
        </Field>
        <button type="submit">Send</button>
      </Form>,
    );
    const box = screen.getByRole("textbox", { name: "Comment" });
    expect(box).toHaveAttribute("aria-required", "true");
    expect(box).toHaveAccessibleDescription(/Press Escape, then Tab/);
    await userEvent.click(screen.getByRole("button"));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(box).toHaveAccessibleDescription(/^Write something\./);
  });

  it("sends its value, and goes back to the first on a reset", async () => {
    render(
      <form data-testid="form">
        <RichTextEditor aria-label="Note" name="note" defaultValue="<p>One</p>">
          <RichTextContent />
          <Reach />
        </RichTextEditor>
      </form>,
    );
    const form = screen.getByTestId<HTMLFormElement>("form");
    await edit(() => void $getRoot().selectEnd().insertText("!"));
    expect(new FormData(form).get("note")).toBe("<p>One!</p>");
    await act(async () => {
      form.reset();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(new FormData(form).get("note")).toBe("<p>One</p>");
    expect(text()).toHaveTextContent(/^One$/);
  });

  it("can't be changed when it is disabled or read-only", () => {
    const { rerender } = render(<RichTextEditor aria-label="Note" disabled />);
    expect(text()).toHaveAttribute("contenteditable", "false");
    expect(text()).toHaveAttribute("aria-disabled", "true");
    expect(text()).not.toHaveAttribute("tabindex");
    rerender(<RichTextEditor aria-label="Note" readOnly />);
    expect(text()).toHaveAttribute("aria-readonly", "true");
    expect(text()).toHaveAttribute("tabindex", "0");
    expect(text()).not.toHaveAccessibleDescription();
  });
});

it("shows how to leave once Tab has moved something, until somebody writes on", async () => {
  const hint = /Press Escape, then Tab, to leave/;
  const notice = () => document.querySelector("[data-slot=rich-text-notice]");
  draw({ defaultValue: "<ul><li>One</li><li>Two</li></ul>" });
  await edit(() => void $getRoot().selectEnd());
  expect(text()).toHaveAccessibleDescription(hint);
  expect(notice()).toBeNull();
  const press = (key: string) => does(() => fireEvent.keyDown(text(), { key, code: key }));
  await press("Tab");
  expect(notice()).toHaveTextContent(hint);
  await press("Escape");
  expect(notice()).toHaveTextContent("Tab now leaves the text");
  await press("ArrowLeft");
  expect(notice()).toBeNull();
  await press("Tab");
  expect(notice()).toHaveTextContent(hint);
  await does(() => fireEvent.blur(text()));
  expect(notice()).toBeNull();
});

it("renders only letters on a server", () => {
  const html = renderToString(
    <RichTextEditor
      aria-label="Note"
      defaultValue={
        "<h2>One &lt;b&gt;</h2><p>two<script>alert(1)</script><img src=x onerror=alert(1)></p>"
      }
    />,
  );
  expect(html).toContain("One &lt;b&gt;\ntwo");
  expect(html).not.toMatch(/<h2|<script|<img/);
});

it("says who used a part without its editor", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<RichTextContent />)).toThrow("must be used inside a RichTextEditor");
});

it("isn't in the main entry, which would need Lexical then", () => {
  const entry = readFileSync(join(import.meta.dirname, "../../index.ts"), "utf8");
  expect(entry).not.toContain("rich-text");
});
