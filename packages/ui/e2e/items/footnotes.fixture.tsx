import { FootnoteList, FootnoteRef, Footnotes, type FootnotesProps, Link, Prose } from "glowyx-ui";

const filler = "The keeper wrote down the weather, the ships and the oil, every day of the year. ";

const Lamp = (props: Partial<FootnotesProps>) => (
  <Footnotes idPrefix="lamp" {...props}>
    <main data-glowyx-footnotes="" style={{ padding: 40, maxWidth: 600 }}>
      <p id="first">
        The first lamp burned whale oil
        <FootnoteRef id="oil">
          Nine litres in a night, see <Link href="#almanac">the almanac</Link>.
        </FootnoteRef>{" "}
        and was seen from afar.
        <FootnoteRef id="far">Twelve miles.</FootnoteRef>
      </p>
      <p id="plain">The first lamp burned whale oil and was seen from afar.</p>
      <div style={{ height: 1500 }} />
      <p id="later">
        The oil
        <FootnoteRef id="oil" /> came by boat. {filler}
      </p>
      <input aria-label="Search" />
      <div style={{ height: 1500 }} />
      <FootnoteList />
      <div style={{ height: 1500 }} />
    </main>
  </Footnotes>
);

export const Plain = () => <Lamp />;
export const Symbols = () => <Lamp marks="symbols" />;
export const Jumps = () => <Lamp preview="none" />;
export const BelowABar = () => (
  <div style={{ "--glowyx-sticky-top": "80px" } as object}>
    <header style={{ position: "sticky", top: 0, height: 80, background: "silver", zIndex: 1 }}>
      A bar
    </header>
    <Lamp preview="none" />
  </div>
);

/** Marks at every place of a line, so that some stand where it ends. */
export const Lines = () => (
  <Footnotes>
    <Prose data-glowyx-footnotes="" measure="none">
      <p>
        {Array.from({ length: 60 }, (_, i) => `n${i}`).map((id, i) => (
          <span key={id}>
            {"lighthouse".slice(0, 3 + (i % 8))}
            {i % 3 === 0 ? "." : ""}
            <FootnoteRef id={id}>A note.</FootnoteRef>{" "}
          </span>
        ))}
      </p>
    </Prose>
  </Footnotes>
);
