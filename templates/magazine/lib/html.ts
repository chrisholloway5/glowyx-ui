import { addressOf } from "@/content/paper";
import type { Block, Extras, Inline } from "./markdown";

const escapes: Readonly<Record<string, string>> = { "&": "&amp;", "<": "&lt;", '"': "&quot;" };
const text = (words: string) => words.replace(/[&<"]/g, (sign) => escapes[sign] ?? sign);

/**
 * An article as plain HTML, for feed readers, which know nothing of our components. Its notes stand at its end,
 * and those of the margin in brackets where they belong.
 */
export function htmlOf(blocks: readonly Block[], notes: Extras["notes"]): string {
  const used: string[] = [];
  const line = (inside: readonly Inline[]): string =>
    inside
      .map((each) => {
        if (each.kind === "text") return text(each.text);
        if (each.kind === "code") return `<code>${text(each.text)}</code>`;
        if (each.kind === "strong") return `<strong>${line(each.inside)}</strong>`;
        if (each.kind === "em") return `<em>${line(each.inside)}</em>`;
        if (each.kind === "link") return `<a href="${text(each.href)}">${line(each.inside)}</a>`;
        const words = notes.get(each.id) ?? [];
        if (each.id.startsWith("side-")) return ` <small>(${line(words)})</small>`;
        if (!used.includes(each.id)) used.push(each.id);
        return `<sup>${used.indexOf(each.id) + 1}</sup>`;
      })
      .join("");
  const all = (inside: readonly Block[]): string =>
    inside
      .map((block) => {
        switch (block.kind) {
          case "heading":
            return `<h${block.level}>${line(block.inside)}</h${block.level}>`;
          case "paragraph":
            return `<p>${line(block.inside)}</p>`;
          case "list": {
            const items = block.items.map((item) => `<li>${all(item)}</li>`).join("");
            return block.ordered ? `<ol start="${block.start}">${items}</ol>` : `<ul>${items}</ul>`;
          }
          case "code":
            return `<pre><code>${text(block.text)}</code></pre>`;
          case "note":
            return `<blockquote>${block.title.length > 0 ? `<p><strong>${line(block.title)}</strong></p>` : ""}${all(block.inside)}</blockquote>`;
          case "quote":
            return `<blockquote>${all(block.inside)}${block.source.length > 0 ? `<p>${line(block.source)}</p>` : ""}</blockquote>`;
          case "picture":
            return `<figure><img src="${text(addressOf(`/pictures/${block.src}`))}" alt="${text(block.alt)}"/><figcaption>${line(block.caption)}</figcaption></figure>`;
          case "table": {
            const row = (cells: readonly Inline[][], tag: "td" | "th") =>
              `<tr>${cells.map((cell) => `<${tag}>${line(cell)}</${tag}>`).join("")}</tr>`;
            return `<table>${row(block.head, "th")}${block.rows.map((cells) => row(cells, "td")).join("")}</table>`;
          }
        }
        return "";
      })
      .join("");
  const body = all(blocks);
  // A note may lead to another one, so the list grows while it is written.
  let list = "";
  for (let i = 0; i < used.length; i++) list += `<li>${line(notes.get(used[i] ?? "") ?? [])}</li>`;
  return list ? `${body}<hr/><ol>${list}</ol>` : body;
}
