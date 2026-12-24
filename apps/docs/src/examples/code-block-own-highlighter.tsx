import { CodeBlock, type CodeToken } from "glowyx-ui";

const recipe = `# Flat bread
flour 500 g
water 325 ml
salt 10 g
-> rest 30 min`;

/** A language of our own: a comment, an arrow, or a name with an amount. */
function highlightRecipe(code: string): CodeToken[][] {
  return code.split("\n").map((line) => {
    if (line.startsWith("#")) return [{ text: line, kind: "comment" }];
    return line.split(/(\d+|->)/).map((text) => ({
      text,
      kind: text === "->" ? "keyword" : /\d/.test(text) ? "number" : "plain",
    }));
  });
}

export default function CodeBlockOwnHighlighter() {
  return (
    <CodeBlock
      code={recipe}
      title="bread.recipe"
      highlight={highlightRecipe}
      className="w-full max-w-md"
    />
  );
}
