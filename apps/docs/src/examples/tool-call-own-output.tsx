import {
  CodeBlock,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ToolCall,
  ToolCallContent,
  ToolCallInput,
  ToolCallOutput,
  ToolCallTrigger,
} from "glowyx-ui";
import { DatabaseIcon } from "lucide-react";

const query = `select route, sum(riders) as riders
from journeys
where month = '2026-11'
group by route
order by riders desc
limit 3;`;

const rows = [
  { route: "12, harbour to hospital", riders: "48,210" },
  { route: "4, ring road", riders: "39,875" },
  { route: "7, university", riders: "31,040" },
];

export default function ToolCallOwnOutput() {
  return (
    <ToolCall name="run_query" status="done" defaultOpen className="w-full max-w-xl">
      <ToolCallTrigger icon={<DatabaseIcon />} title="Asked the database" summary="3 rows" />
      <ToolCallContent>
        <ToolCallInput label="Query">
          <CodeBlock code={query} language="sql" surface="muted" size="sm" />
        </ToolCallInput>
        <ToolCallOutput label="Result">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Route</TableHead>
                <TableHead numeric>Riders</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ route, riders }) => (
                <TableRow key={route}>
                  <TableCell>{route}</TableCell>
                  <TableCell numeric>{riders}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </ToolCallOutput>
      </ToolCallContent>
    </ToolCall>
  );
}
