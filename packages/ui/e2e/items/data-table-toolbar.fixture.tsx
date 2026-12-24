import {
  Button,
  DataTableActions,
  DataTableRefresh,
  DataTableSearch,
  DataTableToolbar,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [pressed, setPressed] = useState("");
  const [search, setSearch] = useState("");
  return (
    <>
      <div style={{ position: "sticky", top: 0, height: 60, background: "white", zIndex: 40 }}>
        <textarea aria-label="Notes" />
        <output>{pressed}</output>
      </div>
      <div>
        <DataTableToolbar sticky>
          <DataTableSearch label="Search rooms" shortcut="/" onValueChange={setSearch} />
          <Button variant="outline">Filter</Button>
          <DataTableActions>
            <DataTableRefresh onRefresh={() => {}} />
            <Button variant="outline" onClick={() => setPressed("Import")}>
              Import
            </Button>
            <Button variant="outline" onClick={() => setPressed("Export")}>
              Export
            </Button>
            <Button variant="outline" disabled>
              Archive
            </Button>
            <Button onClick={() => setPressed("New")}>New room</Button>
          </DataTableActions>
        </DataTableToolbar>
        <Table stickyHeader="page" aria-label="Rooms">
          <TableHeader>
            <TableRow>
              <TableHead>Room</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 60 }, (_, index) => `Room ${index + 1}`)
              .filter((room) => room.includes(search))
              .map((room) => (
                <TableRow key={room}>
                  <TableCell>{room}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>
      <DataTableToolbar data-testid="folding">
        <DataTableSearch label="Search guests" collapsible />
        <Button onClick={() => setPressed("Beside")}>Beside</Button>
      </DataTableToolbar>
      <DataTableToolbar data-testid="single">
        <DataTableSearch label="Search keys" />
        <DataTableActions>
          <Button onClick={() => setPressed("Key")}>New key</Button>
        </DataTableActions>
      </DataTableToolbar>
      <div style={{ height: 1500 }} />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
