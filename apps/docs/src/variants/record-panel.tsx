import {
  Button,
  type DataColumn,
  RecordPanel,
  RecordPanelBody,
  RecordPanelFooter,
  useDataTable,
  useRecordPanel,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type recordPanel from "../content/items/record-panel.ts";

interface Room {
  id: string;
  name: string;
  seats: number;
}

const rooms: Room[] = [
  { id: "1", name: "Attic", seats: 6 },
  { id: "2", name: "Garden room", seats: 24 },
  { id: "3", name: "Workshop", seats: 12 },
];
const columns: DataColumn<Room>[] = [{ id: "name", header: "Room" }];

/** Never there, so that the table of variants shows the time before. */
const wait = () => new Promise<Room>(() => {});
const fail = () => Promise.reject<Room>(new Error("There is no connection."));

export default function RecordPanelVariant({
  side,
  size,
  state,
}: CombinationOf<typeof recordPanel>) {
  const table = useDataTable({
    rows: rooms,
    columns,
    getRowId: ({ id }) => id,
    // Nothing has this in its name, so the open row is no longer in the list.
    defaultState: { search: state === "not-in-list" ? "cellar" : "" },
  });
  const panel = useRecordPanel({
    table,
    defaultValue: state === "not-found" ? "9" : "2",
    load: state === "loading" ? wait : state === "error" ? fail : undefined,
  });
  return (
    <div
      // What fails starts by loading, so the server draws the two alike.
      data-state={state}
      className="flex min-h-60 w-160 max-w-full overflow-hidden rounded-lg border border-border"
    >
      <div className="min-w-0 flex-1" />
      <RecordPanel panel={panel} mode="beside" side={side} size={size} title={({ name }) => name}>
        {({ seats }) => (
          <>
            <RecordPanelBody className="text-sm">Seats {seats} people.</RecordPanelBody>
            <RecordPanelFooter>
              <Button size="sm">Book</Button>
            </RecordPanelFooter>
          </>
        )}
      </RecordPanel>
    </div>
  );
}
