// Tables that scroll, as a page without Tailwind has them, for table.spec.ts.
import {
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  Truncate,
} from "glowyx-ui";

const rows = Array.from({ length: 40 }, (_, i) => i + 1);
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"];

/** Two columns pinned to the start and two to the end, in a box that scrolls both ways. */
function Pinned({ dir, width, id }: { dir: "ltr" | "rtl"; width: number; id: string }) {
  return (
    <div dir={dir} style={{ width }} data-testid={id}>
      <Table aria-label={id} stickyHeader maxHeight={240}>
        <TableHeader>
          <TableRow>
            <TableHead pin="start">
              <Checkbox aria-label={`All of ${id}`} />
            </TableHead>
            <TableHead pin="start">Name</TableHead>
            {months.map((month) => (
              <TableHead key={month} numeric style={{ minWidth: 90 }}>
                {month}
              </TableHead>
            ))}
            <TableHead pin="end">Sum</TableHead>
            <TableHead pin="end">Edit</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row} data-selected={row === 2} tone={row === 2 ? "error" : "default"}>
              <TableCell pin="start">
                <Checkbox aria-label={`Row ${row}`} />
              </TableCell>
              <TableHead scope="row" pin="start">
                Row {row}
              </TableHead>
              {months.map((month) => (
                <TableCell key={month} numeric>
                  <button type="button">
                    {month} {row}
                  </button>
                </TableCell>
              ))}
              <TableCell pin="end">{row * 8}</TableCell>
              <TableCell pin="end">
                <button type="button">Edit {row}</button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function Page() {
  return (
    <main>
      <Pinned id="wide" dir="ltr" width={640} />
      <Pinned id="right-to-left" dir="rtl" width={640} />
      <Pinned id="phone" dir="ltr" width={280} />
      {(["sm", "md", "lg"] as const).map((size) => (
        <Table key={size} aria-label={size} size={size} data-testid={size}>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>Birch</TableCell>
            </TableRow>
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell>One</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      ))}
      <Table aria-label="Cut" data-testid="cut" style={{ width: "auto" }}>
        <TableBody>
          <TableRow>
            <TableCell truncate style={{ maxWidth: 120 }}>
              <Truncate>Friends of the Old Harbour Library and its garden</Truncate>
            </TableCell>
            <TableCell truncate style={{ maxWidth: 120 }}>
              Friends of the Old Harbour Library and its garden
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </main>
  );
}

/** Below a bar of the app's own, which says how high it is. */
export function OnThePage() {
  return (
    <main style={{ ["--glowyx-sticky-top" as string]: "50px" }}>
      <div style={{ position: "sticky", top: 0, height: 50, background: "gray", zIndex: 5 }}>
        Bar
      </div>
      <div data-testid="frame" style={{ width: 400 }}>
        <Table aria-label="On the page" stickyHeader="page">
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Edit</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row}>
                <TableCell>
                  <div className="cell">Row {row}</div>
                </TableCell>
                <TableCell>
                  <button type="button">Edit {row}</button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div style={{ height: 900 }} />
    </main>
  );
}

/** The first and the last name reach down beside the one that two columns share. */
export const TwoRows = () => (
  <div data-testid="two-rows">
    <Table aria-label="Rain" stickyHeader maxHeight={200}>
      <TableHeader>
        <TableRow>
          <TableHead rowSpan={2}>Station</TableHead>
          <TableHead colSpan={2} scope="colgroup">
            Rain
          </TableHead>
          <TableHead rowSpan={2}>Sum</TableHead>
        </TableRow>
        <TableRow>
          <TableHead>May</TableHead>
          <TableHead>June</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row}>
            {["Station", "May", "June", "Sum"].map((name) => (
              <TableCell key={name}>{row}</TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </div>
);
