import {
  DataTableSearch,
  DataTableToolbar,
  InputGroup,
  InputGroupInput,
  InputGroupText,
  Navbar,
  SearchField,
  StickyBar,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

/** Fields in two bars that stick, on a page that is long enough to be scrolled. */
createRoot(document.getElementById("root") as HTMLElement).render(
  <>
    <Navbar>
      <SearchField aria-label="Site" shortcut="/" defaultValue="mug" />
      <InputGroup>
        <InputGroupText>$</InputGroupText>
        <InputGroupInput aria-label="Price" />
      </InputGroup>
    </Navbar>
    <main style={{ height: 3000, paddingTop: 1200 }}>
      <SearchField aria-label="Far down" shortcut="mod+k" />
    </main>
    <StickyBar edge="bottom">
      <DataTableToolbar aria-label="Orders">
        <DataTableSearch label="Orders" collapsible />
      </DataTableToolbar>
    </StickyBar>
  </>,
);
