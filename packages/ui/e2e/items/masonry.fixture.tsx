import { Fragment, type ReactNode, useState } from "react";
import { Masonry, type MasonryOwnProps } from "../../src/components/ui/masonry.js";

const heights = [120, 200, 90, 160, 240, 80, 140, 100, 180, 60, 220, 130, 150, 110];

interface Card {
  id: string;
  height: number;
}
const cardsOf = (count: number): Card[] =>
  Array.from({ length: count }, (_, at) => ({
    id: `c${at + 1}`,
    height: heights[at % heights.length] ?? 0,
  }));

const draw = ({ id, height }: Card) => (
  <div id={id} style={{ height, background: "#ddd" }}>
    <input aria-label={`Note ${id}`} style={{ width: "50%" }} />
  </div>
);
const keyOf = ({ id }: Card) => id;

const Frame = ({ children, width }: { children: ReactNode; width?: number }) => (
  <div style={{ boxSizing: "border-box", padding: 16, width }} data-testid="frame">
    {children}
  </div>
);

/** Fourteen of them, with buttons for what may happen to them. */
function Board({ count = 14, ...props }: Partial<MasonryOwnProps<Card>> & { count?: number }) {
  const [cards, setCards] = useState(() => cardsOf(count));
  const [width, setWidth] = useState<number>();
  const [isShown, setShown] = useState(true);
  const [isDealt, setDealt] = useState(false);
  const change = (id: string, height: number) =>
    setCards(cards.map((card) => (card.id === id ? { ...card, height } : card)));
  return (
    <Frame {...(width !== undefined && { width })}>
      <div style={{ height: 32 }}>
        <button type="button" onClick={() => change("c2", 260)}>
          Grow
        </button>
        <button type="button" onClick={() => setCards([...cards, { id: "new", height: 70 }])}>
          Add
        </button>
        <button type="button" onClick={() => setCards(cards.filter(({ id }) => id !== "c3"))}>
          Remove
        </button>
        <button type="button" onClick={() => setCards([{ id: "first", height: 50 }, ...cards])}>
          Put first
        </button>
        <button type="button" onClick={() => setWidth(784)}>
          Wide
        </button>
        <button type="button" onClick={() => setWidth(520)}>
          Narrow
        </button>
        <button type="button" onClick={() => setShown(!isShown)}>
          Hide or show
        </button>
        <button type="button" onClick={() => setDealt(true)}>
          Deal out
        </button>
      </div>
      <div style={{ display: isShown ? "block" : "none" }}>
        <Masonry items={cards} getKey={keyOf} order={isDealt ? "rows" : undefined} {...props}>
          {draw}
        </Masonry>
      </div>
      <p data-testid="after">Below it</p>
    </Frame>
  );
}

export const Three = () => <Board columns={3} />;
export const ByWidth = () => <Board minItemWidth={60} />;
export const Turns = () => <Board columns={3} order="rows" />;
export const Glides = () => <Board columns={3} animate />;
export const Steps = () => <Board columns={{ base: 1, sm: 2, lg: 3 }} />;
/** Long enough for much of it to be below the window. */
export const Long = () => <Board columns={3} count={60} />;
/** The guesses are right. */
export const Guessed = () => (
  <Board columns={{ base: 1, sm: 2, lg: 3 }} estimate={({ height }) => height} />
);
/** All a fifth too low, and some more than that. */
export const Misjudged = () => (
  <Board columns={3} estimate={({ height, id }) => height * (id.endsWith("2") ? 0.6 : 0.8)} />
);
export const Few = () => <Board columns={4} count={2} />;

/** Cards as children: links in a list, one that draws nothing, and two in a fragment. */
export const Plain = () => (
  <Frame>
    <Masonry columns={2} render={<ul />} gap={4}>
      <a href="#one" style={{ height: 100 }}>
        One
      </a>
      <Nothing />
      <Fragment key="rest">
        <a href="#two" style={{ height: 40 }}>
          Two
        </a>
        <a href="#three" style={{ height: 60 }}>
          Three
        </a>
      </Fragment>
    </Masonry>
  </Frame>
);
const Nothing = () => null;

/** Hidden by the app's own classes, and in a row where it has only the room that is left. */
export const Hidden = () => (
  <Frame>
    <style>{".hidden{display:none}"}</style>
    <Masonry columns={2} className="hidden">
      <p>Nobody sees it</p>
    </Masonry>
    <div style={{ display: "flex", gap: 16 }}>
      <p style={{ width: 200, flex: "none" }}>A column beside it</p>
      <Masonry columns={2} width="fill" data-testid="beside">
        {cardsOf(5).map((card) => (
          <div key={card.id} style={{ height: card.height }}>
            {card.id}
          </div>
        ))}
      </Masonry>
    </div>
  </Frame>
);
