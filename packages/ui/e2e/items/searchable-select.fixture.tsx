import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxFooter,
  ComboboxItem,
  ComboboxList,
  ComboboxSearch,
  ComboboxTrigger,
  Select,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const rooms = Array.from({ length: 60 }, (_, at) =>
  at === 40 ? "The long room below the roof" : `Room ${at + 1}`,
);

const list = (
  <>
    <ComboboxEmpty>No room found.</ComboboxEmpty>
    <ComboboxList>
      {(room: string) => (
        <ComboboxItem key={room} value={room}>
          {room}
        </ComboboxItem>
      )}
    </ComboboxList>
  </>
);

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ display: "flex", flexDirection: "column", gap: 8, width: 200, height: "95vh" }}>
    <Combobox items={rooms} defaultValue="Room 38">
      <ComboboxTrigger aria-label="Room" showClear />
      <ComboboxContent>
        <ComboboxSearch placeholder="Find a room" />
        {list}
        <ComboboxFooter>
          <button type="button">New room</button>
        </ComboboxFooter>
      </ComboboxContent>
    </Combobox>
    <Select defaultValue="Room 1">
      <SelectTrigger aria-label="Twin">
        <SelectValue />
      </SelectTrigger>
    </Select>
    <div style={{ marginTop: "auto" }}>
      <Combobox items={rooms}>
        <ComboboxTrigger aria-label="Low" placeholder="Choose" />
        <ComboboxContent>
          <ComboboxSearch placeholder="Find below" />
          {list}
        </ComboboxContent>
      </Combobox>
    </div>
  </div>,
);
