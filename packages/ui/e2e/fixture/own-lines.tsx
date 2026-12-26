// Lines that an app gives our parts with a class, and parts of an app's own inside ours, for
// both-stylesheets.spec.ts.
import {
  HoverCard,
  HoverCardContent,
  HoverCardHeader,
  HoverCardMedia,
  HoverCardTrigger,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  TimePicker,
  TimePickerColumns,
  TimePickerContent,
  TimePickerTrigger,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

interface RowsProps {
  row?: string;
  cell?: string;
}

function Rows({ row, cell }: RowsProps) {
  return ["Ada", "Ben"].map((name) => (
    <TableRow key={name} className={row}>
      <TableCell className={cell}>{name}</TableCell>
      <TableCell className={cell}>12</TableCell>
    </TableRow>
  ));
}

/** The second row has no pinned cell, so its line comes from the table. */
function Pinned({ children = "Paid" }: { children?: ReactNode }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead pin="start">Name</TableHead>
          <TableHead>Sum</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell pin="start">Ada</TableCell>
          <TableCell>12</TableCell>
        </TableRow>
        <TableRow>
          <TableCell colSpan={2}>{children}</TableCell>
        </TableRow>
        <TableRow>
          <TableCell pin="start">Ben</TableCell>
          <TableCell>12</TableCell>
        </TableRow>
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={2}>24</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}

const Case = ({ name, children }: { name: string; children: ReactNode }) => (
  <section data-testid={name} style={{ width: 400 }}>
    {children}
  </section>
);

function App() {
  return (
    <main>
      <Case name="divided-row">
        <Table>
          <TableBody>
            <Rows row="divide-x divide-red-500" />
          </TableBody>
        </Table>
      </Case>
      <Case name="framed-cells">
        <Table>
          <TableBody>
            <Rows cell="border" />
          </TableBody>
        </Table>
      </Case>
      <Case name="pinned">
        <Pinned />
      </Case>
      <Case name="without-lines">
        <Pinned>
          <Table lines="none">
            <TableBody>
              <Rows />
            </TableBody>
          </Table>
        </Pinned>
      </Case>
      <Case name="of-the-app">
        <Pinned>
          <table data-slot="table">
            <tbody data-slot="table-body">
              {["Ada", "Ben"].map((name) => (
                <tr key={name} data-slot="table-row">
                  <td data-slot="table-cell">{name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Pinned>
      </Case>
      <Case name="words">
        <Stack direction="row" className="divide-x divide-border">
          <span>One</span>
          <span>Two</span>
        </Stack>
      </Case>
      <Case name="parts">
        <Stack direction="row" className="divide-x divide-border">
          <Stack>One</Stack>
          <Stack>Two</Stack>
        </Stack>
      </Case>
      {["columns", "columns-without-lines"].map((name) => (
        <TimePicker key={name} aria-label={name} defaultOpen>
          <TimePickerTrigger />
          <TimePickerContent data-testid={name}>
            <TimePickerColumns className={name === "columns" ? "" : "divide-x-0"} />
          </TimePickerContent>
        </TimePicker>
      ))}
      <HoverCard defaultOpen>
        <HoverCardTrigger href="#ada">Ada</HoverCardTrigger>
        <HoverCardContent>
          <HoverCardMedia />
          <HoverCardHeader
            name="Ada"
            avatar={
              <span data-slot="avatar" data-testid="avatar" className="rounded-full">
                AL
              </span>
            }
          />
        </HoverCardContent>
      </HoverCard>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
