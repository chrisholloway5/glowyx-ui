// Rows in lists of several widths, as a page without Tailwind has them, for item-list.spec.ts.
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemListGroup,
  ItemMedia,
  ItemMeta,
  ItemTitle,
} from "glowyx-ui";
import { useState } from "react";

const long = "Minutes-of-the-meeting-about-the-new-roof-and-everything-that-it-costs";

function Row({ name, id }: { name: string; id: string }) {
  return (
    <Item href={`#${id}`} data-testid={id}>
      <ItemMedia>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
        </svg>
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{name}</ItemTitle>
        <ItemDescription>Two pages from Monday</ItemDescription>
      </ItemContent>
      <ItemMeta>09:40</ItemMeta>
      <ItemActions visibility="hover">
        <button type="button" aria-label={`Remove ${name}`}>
          Remove
        </button>
      </ItemActions>
    </Item>
  );
}

export function Page() {
  const [pressed, setPressed] = useState("");
  return (
    <div>
      <div style={{ width: 480 }}>
        <ItemList aria-label="Wide">
          <Row id="first" name="First" />
          <Row id="second" name="Second" />
        </ItemList>
      </div>
      <div style={{ width: 288 }} data-testid="narrow">
        <ItemList variant="card" size="lg" aria-label="Narrow">
          <Row id="long" name={long} />
          <Item href="#alone" data-testid="alone">
            <ItemMedia>
              <svg viewBox="0 0 24 24" aria-hidden="true" />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>Alone</ItemTitle>
            </ItemContent>
          </Item>
        </ItemList>
      </div>
      <ItemList variant="card" aria-label="Empty" data-testid="empty">
        <ItemListGroup label="Nobody" />
      </ItemList>
      <div style={{ width: 640 }}>
        <ItemList columns="auto" size="sm" aria-label="Columns">
          {["a", "b", "c", "d"].map((id) => (
            <Item key={id} data-testid={`column-${id}`} onClick={() => setPressed(id)}>
              <ItemContent>
                <ItemTitle>Room {id}</ItemTitle>
              </ItemContent>
            </Item>
          ))}
        </ItemList>
      </div>
      <div style={{ width: 640 }}>
        <ItemList columns="auto" variant="card" aria-label="Card with columns">
          <Row id="card-first" name="One" />
          <Row id="card-second" name="Two" />
          <Row id="card-last" name="Three" />
        </ItemList>
      </div>
      <p data-testid="pressed">{pressed}</p>
      <div
        data-testid="scroller"
        style={{ height: 200, overflowY: "auto", ["--glowyx-sticky-top" as string]: "0px" }}
      >
        <ItemList aria-label="Letters">
          {["A", "B", "C"].map((letter) => (
            <ItemListGroup key={letter} label={letter} sticky>
              {[1, 2, 3, 4, 5].map((n) => (
                <Row key={n} id={`${letter}${n}`} name={`${letter}${n}`} />
              ))}
            </ItemListGroup>
          ))}
        </ItemList>
      </div>
    </div>
  );
}
