// Editors for rich-text-editor.spec.ts.
import {
  Button,
  Dialog,
  DialogContent,
  DialogHost,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldLabel,
  promptText,
} from "glowyx-ui";
import {
  type RichTextAddition,
  RichTextContent,
  RichTextEditor,
  type RichTextEditorProps,
  useRichText,
} from "glowyx-ui/rich-text-editor";
import { $create, DecoratorNode, TextNode } from "lexical";
import { useEffect, useState } from "react";

function Bold() {
  const { isActive, run } = useRichText();
  return (
    <button type="button" aria-pressed={isActive("bold")} onClick={() => run("bold")}>
      Bold
    </button>
  );
}

/**
 * `rewrite` is what its owner makes of each change. A "value" event brings one from elsewhere, and a
 * "locked" event says whether it can only be read.
 */
function Editor({
  rewrite = (value) => value,
  label = "Article",
  ...props
}: RichTextEditorProps & { rewrite?: (value: string) => string; label?: string }) {
  const [value, setValue] = useState(String(props.defaultValue ?? ""));
  const [locked, setLocked] = useState(props.readOnly);
  useEffect(() => {
    const take = (event: Event) => setValue((event as CustomEvent<string>).detail);
    const lock = (event: Event) => setLocked((event as CustomEvent<boolean>).detail);
    window.addEventListener("value", take);
    window.addEventListener("locked", lock);
    return () => {
      window.removeEventListener("value", take);
      window.removeEventListener("locked", lock);
    };
  }, []);
  return (
    <main style={{ width: 360, padding: 20 }}>
      <input aria-label="Before" />
      <Field>
        <FieldLabel>{label}</FieldLabel>
        <RichTextEditor
          {...props}
          readOnly={locked}
          value={value}
          onValueChange={(next) => setValue(rewrite(next))}
        >
          <Bold />
          <RichTextContent />
        </RichTextEditor>
      </Field>
      <input aria-label="After" />
      <output>{value}</output>
    </main>
  );
}

const dot = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
export const Empty = () => <Editor placeholder="Write the article" />;
export const Words = () => <Editor defaultValue="<p>Dig out the roots</p>" />;
export const List = () => <Editor defaultValue="<ul><li>Spade</li><li>Seeds</li></ul><p>End</p>" />;
export const Code = () => <Editor defaultValue="<pre><code>  dig();</code></pre><p>End</p>" />;
export const Objects = () => <Editor defaultValue="<p>One</p><hr><p>Two</p>" />;
export const Fixed = () => (
  <Editor defaultValue={'<p>See <a href="https://example.com/">it</a></p>'} readOnly />
);
export const Pictures = () => (
  <Editor
    // After a moment, as from a server.
    onImagePaste={() =>
      new Promise((resolve) => setTimeout(resolve, 100, { src: dot, alt: "A rose" }))
    }
  />
);

export const Lines = () => (
  <Editor defaultValue="<p>First line</p><p>Second line</p><p>Third line</p>" />
);
export const Misspelt = () => <Editor defaultValue="<p>Dig <strong>teh</strong> roots</p>" />;
export const Rose = () => (
  <Editor defaultValue={`<p>a</p><img src="${dot}" alt="A rose"><p>b</p>`} />
);
export const Rule = () => <Editor defaultValue="<hr>" />;
/** Its owner writes the same text in other words. */
export const Tidied = () => (
  <Editor defaultValue="<p>ab</p>" rewrite={(value) => value.replaceAll("</p>", "</p>\n")} />
);
/** Its owner changes the letters. */
export const Upper = () => (
  <Editor
    defaultValue="<p>AB CD</p><p>EF</p>"
    rewrite={(value) => value.replace(/[a-z]+(?![^<]*>)/g, (letters) => letters.toUpperCase())}
  />
);
/** Pictures arrive when a "picture" event says so. */
export const SlowPicture = () => (
  <Editor
    defaultValue="<p>AB</p>"
    rewrite={(value) => value.replace(/[a-z]+(?![^<]*>)/g, (letters) => letters.toUpperCase())}
    onImagePaste={() =>
      new Promise((resolve) => {
        window.addEventListener("picture", () => resolve({ src: dot, alt: "A rose" }), {
          once: true,
        });
      })
    }
  />
);

export const Asks = () => (
  <>
    <Editor
      defaultValue="<p>Dig out the roots</p><p>End</p>"
      onLinkRequest={(address) =>
        promptText({ title: "Link", label: "Address", defaultValue: address ?? "" })
      }
    />
    <DialogHost />
  </>
);

export const Two = () => (
  <>
    <Editor defaultValue="<ul><li>Spade<ul><li>Small<ol><li>Red</li></ol></li></ul></li><li>Seeds</li></ul><h2>Plan</h2><p>a <strong>b</strong><br>c</p>" />
    <Editor label="Copy" />
  </>
);

class MentionNode extends TextNode {
  __person = "";
  $config() {
    return this.config("mention", { extends: TextNode });
  }
  afterCloneFrom(from: this) {
    super.afterCloneFrom(from);
    this.__person = from.__person;
  }
}
/** Has a field of its own. */
class PlaceNode extends DecoratorNode<null> {
  $config() {
    return this.config("place", { extends: DecoratorNode });
  }
  isInline() {
    return true;
  }
  createDOM() {
    const input = document.createElement("input");
    input.size = 6;
    input.setAttribute("aria-label", "Place");
    const box = document.createElement("span");
    box.append(input);
    return box;
  }
  updateDOM() {
    return false;
  }
}
const mention: RichTextAddition<MentionNode> = {
  node: MentionNode,
  $read: (element) => {
    const { person } = element.dataset;
    if (!person) return null;
    const node = $create(MentionNode)
      .setTextContent(element.textContent ?? "")
      .setMode("token");
    node.__person = person;
    return node;
  },
  $write: (node) => ({
    tag: "span",
    attributes: { "data-person": node.__person },
    text: node.getTextContent(),
  }),
};
const place: RichTextAddition<PlaceNode> = {
  node: PlaceNode,
  $read: (element) => ("place" in element.dataset ? $create(PlaceNode) : null),
  $write: () => ({ tag: "span", attributes: { "data-place": "" } }),
};
export const Additions = () => (
  <Editor
    additions={[mention, place]}
    defaultValue={
      '<p>Ask <span data-person="7">@Ines</span> now</p><p>At: <span data-place=""></span> end</p>'
    }
  />
);

/** Words to drag into an editor, from the page and from another one. */
export const Drags = () => (
  <>
    <p>
      Outside <b>words</b>
    </p>
    <Editor defaultValue="<p>First line here</p><p>Second line</p>" />
    <Editor label="Copy" defaultValue="<p>Here</p><hr><p>Below</p><p>End</p><hr>" />
  </>
);

export const InDialog = () => (
  <Dialog>
    <DialogTrigger render={<Button />}>Open</DialogTrigger>
    <DialogContent>
      <DialogTitle>Note</DialogTitle>
      <RichTextEditor aria-label="Article" defaultValue="<ul><li>Spade</li></ul>" />
    </DialogContent>
  </Dialog>
);
