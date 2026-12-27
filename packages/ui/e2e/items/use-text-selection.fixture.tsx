import { Button, Popover, PopoverContent, useTextSelection } from "glowyx-ui";
import { type ReactNode, useRef, useState } from "react";

const box = { height: 240, overflow: "auto", whiteSpace: "pre-line", lineHeight: "24px" } as const;
const lines = Array.from({ length: 30 }, (_, at) => `Line ${at + 1} of the letter.`);

/** An article that scrolls in a page that scrolls, with the bar of the examples. */
function Article({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const selection = useTextSelection(ref);
  const [quote, setQuote] = useState("");
  return (
    <div style={{ padding: "150px 40px 1200px", fontFamily: "Arial, sans-serif", width: 320 }}>
      <div ref={ref} data-testid="letter" style={box}>
        {children}
      </div>
      {selection && (
        <Popover
          open
          onOpenChange={(_, { reason }) => {
            if (reason === "escape-key") selection.clear();
          }}
        >
          <PopoverContent
            anchor={selection.anchor}
            side="bottom"
            sideOffset={12}
            size="auto"
            className="in-data-anchor-hidden:invisible"
            initialFocus={false}
            aria-label="Selected text"
          >
            <Button
              onClick={() => {
                setQuote(selection.text);
                selection.clear();
              }}
            >
              Quote
            </Button>
          </PopoverContent>
        </Popover>
      )}
      <output>{quote}</output>
    </div>
  );
}

export const Letter = () => (
  <Article>
    {lines.map((line, at) => (
      <p key={line} id={`line-${at + 1}`} style={{ margin: 0 }}>
        {line}
      </p>
    ))}
  </Article>
);

/** Without a paragraph: the box that scrolls has the words itself. */
export const Bare = () => <Article>{lines.join("\n")}</Article>;
