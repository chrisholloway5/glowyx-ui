// The parts that show content: display.spec.ts measures them. The page has no classes but ours.
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  Badge,
  Checkbox,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tooltip,
  TooltipTrigger,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

function Avatars() {
  return (
    <AvatarGroup data-testid="avatars">
      <Avatar>
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>MK</AvatarFallback>
      </Avatar>
      <Tooltip>
        <TooltipTrigger render={<Avatar />}>
          <AvatarFallback>JD</AvatarFallback>
        </TooltipTrigger>
      </Tooltip>
      <a href="#ana">
        <Avatar>
          <AvatarFallback>AS</AvatarFallback>
        </Avatar>
      </a>
      <Avatar className="rounded-md">
        <AvatarFallback>GX</AvatarFallback>
      </Avatar>
    </AvatarGroup>
  );
}

const orders = [
  { id: "#1042", mark: undefined },
  { id: "#1041", mark: { "data-selected": true } },
  { id: "#1040", mark: { "data-selected": false } },
  { id: "#1039", mark: { "aria-selected": true } },
  { id: "#1038", mark: { "aria-selected": false } },
];

function Orders() {
  return (
    <Table data-testid="orders">
      <TableCaption>Orders</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>
            <Checkbox aria-label="Select all orders" />
          </TableHead>
          <TableHead>Order</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {orders.map(({ id, mark }) => (
          <TableRow key={id} {...mark}>
            <TableCell>
              <Checkbox
                aria-label={`Select ${id}`}
                checked={mark ? Object.values(mark)[0] : false}
              />
            </TableCell>
            <TableCell>
              {id} <a href="#ana">Ana</a> <span style={{ color: "gray" }}>Silva</span>
            </TableCell>
            <TableCell>
              <Badge variant="success">Paid</Badge>
            </TableCell>
          </TableRow>
        ))}
        <TableRow>
          <TableCell colSpan={2}>
            <Checkbox aria-label="Gift" /> Gift
          </TableCell>
          <TableCell style={{ textAlign: "center" }}>
            <Checkbox aria-label="Paid" />
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

function App() {
  return (
    <main style={{ display: "grid", gap: 16, width: 288 }}>
      <Avatars />
      <Orders />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
