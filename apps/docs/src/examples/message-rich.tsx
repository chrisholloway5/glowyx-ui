import {
  Message,
  MessageContent,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "glowyx-ui";

/** Stands for a photo: `<img src="…" alt="…" className="aspect-video w-56 max-w-full rounded-lg" />`. */
function Photo() {
  return (
    <svg
      viewBox="0 0 16 9"
      role="img"
      aria-label="Hills above a lake"
      className="w-56 max-w-full rounded-lg bg-primary/15"
    >
      <circle cx="12" cy="2.5" r="1" className="fill-warning" />
      <path d="M0 6 4 2.5 8 6 11 4l5 3v2H0Z" className="fill-primary/40" />
      <path d="M0 7c4-1 8 1 16 0v2H0Z" className="fill-primary/60" />
    </svg>
  );
}

const walks = [
  { name: "Lake path", length: "4.2 km", climb: "60 m" },
  { name: "Ridge and back", length: "9.8 km", climb: "540 m" },
  { name: "Old railway", length: "7.1 km", climb: "110 m" },
];

export default function MessageRich() {
  return (
    <div className="w-full max-w-xl">
      <Message from="user">
        <Photo />
        <MessageContent>Which walk from here is the easiest with a pushchair?</MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent className="space-y-3">
          <p>The lake path. It is paved all the way round, and the shortest of the three:</p>
          <Table aria-label="Walks from the lake">
            <TableHeader>
              <TableRow>
                <TableHead>Walk</TableHead>
                <TableHead className="text-end">Length</TableHead>
                <TableHead className="text-end">Climb</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {walks.map(({ name, length, climb }) => (
                <TableRow key={name}>
                  <TableCell>{name}</TableCell>
                  <TableCell className="whitespace-nowrap text-end tabular-nums">
                    {length}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-end tabular-nums">{climb}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p>The café at the far end has a changing table and opens at ten.</p>
        </MessageContent>
      </Message>
    </div>
  );
}
