// The parts that show content: display.spec.ts measures them. The page has no classes but ours.
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Avatar,
  AvatarFallback,
  AvatarGroup,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ScrollArea,
  Select,
  SelectTrigger,
  SelectValue,
  Separator,
  Skeleton,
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
      <Tooltip>
        <TooltipTrigger>
          <Avatar>
            <AvatarFallback>BO</AvatarFallback>
          </Avatar>
        </TooltipTrigger>
      </Tooltip>
      <Avatar className="rounded-md">
        <AvatarFallback>GX</AvatarFallback>
      </Avatar>
    </AvatarGroup>
  );
}

/** Avatars that open a popover: while one is open, Base UI puts a hidden element on both sides. */
function People() {
  return (
    <AvatarGroup data-testid="people">
      {["AL", "MK", "JD"].map((initials) => (
        <Popover key={initials}>
          <PopoverTrigger nativeButton={false} render={<Avatar />}>
            <AvatarFallback>{initials}</AvatarFallback>
          </PopoverTrigger>
          <PopoverContent>Profile</PopoverContent>
        </Popover>
      ))}
    </AvatarGroup>
  );
}

/** Small avatars, and two that are followed by words with a margin of their own. */
function Counted() {
  return (
    <>
      <AvatarGroup data-testid="small">
        {["AL", "WM", "+2"].map((initials) => (
          <Avatar key={initials} size="sm">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        ))}
      </AvatarGroup>
      <style>{".others { margin-inline-start: 12px }"}</style>
      <AvatarGroup data-testid="counted">
        <Avatar>
          <AvatarFallback>AL</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarFallback>MK</AvatarFallback>
        </Avatar>
        <span className="others">+5 others</span>
      </AvatarGroup>
    </>
  );
}

const orders = [
  { id: "#1042", mark: undefined },
  { id: "#1041", mark: { "data-selected": true } },
  { id: "#1040", mark: { "data-selected": false } },
  { id: "#1039", mark: { "aria-selected": true } },
  { id: "#1038", mark: { "aria-selected": false } },
  // What shadcn/ui's data table sets, with TanStack Table.
  { id: "#1037", mark: { "data-state": "selected" } },
  { id: "#1036", mark: { "data-state": false } },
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
              <Badge variant="success">Paid</Badge> <Badge variant="secondary">New</Badge>
              <Avatar size="sm">
                <AvatarFallback>AS</AvatarFallback>
              </Avatar>
              <Skeleton style={{ height: 8 }} />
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

const long = "https://glowyx.example/".padEnd(80, "orders");

/** Text that has no place to break, and two buttons that are wider than the card together. */
function LongText() {
  return (
    <div data-testid="long" style={{ width: 288 }}>
      <Card>
        <CardHeader>
          <CardTitle>{long}</CardTitle>
          <CardDescription>{long}</CardDescription>
        </CardHeader>
        <CardContent>{long}</CardContent>
        <CardFooter>
          <Button style={{ minWidth: 140 }}>Save</Button>
          <Button style={{ minWidth: 140 }}>Discard</Button>
        </CardFooter>
      </Card>
      <Alert variant="info">{long}</Alert>
      <Alert>
        <AlertTitle>{long}</AlertTitle>
        <AlertDescription>{long}</AlertDescription>
      </Alert>
    </div>
  );
}

/** Footers that hold more than buttons. */
function Footers() {
  return (
    <Card data-testid="footers">
      <CardFooter>
        <Input aria-label="Message" />
        <Button>Send</Button>
      </CardFooter>
      <CardFooter>
        <Select defaultValue="Weekly">
          <SelectTrigger aria-label="How often">
            <SelectValue />
          </SelectTrigger>
        </Select>
        <Button>Save</Button>
      </CardFooter>
      <CardFooter>
        <p>You can change this at any time in the settings of your team.</p>
        <Button>Save</Button>
      </CardFooter>
    </Card>
  );
}

/** Two buttons that need a line each. While the popover is open, Base UI puts hidden elements beside its button. */
function Buttons() {
  return (
    <Card style={{ width: 240 }}>
      <CardFooter data-testid="buttons">
        <Button variant="outline">Save as a draft</Button>
        <Popover>
          <PopoverTrigger render={<Button />}>Choose a date</PopoverTrigger>
          <PopoverContent aria-label="Date">Monday, 4 May</PopoverContent>
        </Popover>
      </CardFooter>
    </Card>
  );
}

/** Cards and an alert in a grid, whose column grows to the narrowest its children can be. */
function Grid() {
  return (
    <div data-testid="grid" style={{ display: "grid", gap: 16, minWidth: 0 }}>
      <Card>
        <CardContent>{long}</CardContent>
      </Card>
      <Alert variant="info">{long}</Alert>
      <Card>
        <CardContent>
          <Table>
            <TableBody>
              <TableRow>
                {["Order", "Customer", "Placed", "Delivery", "Payment", "Amount"].map((cell) => (
                  <TableCell key={cell}>{cell}</TableCell>
                ))}
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

const badges = ["default", "secondary", "outline", "info", "success", "warning", "error"] as const;
const alerts = ["info", "success", "warning", "error"] as const;

/** What is drawn with a fill alone, or with one colour for each variant. */
function Fills() {
  return (
    <div data-testid="fills" style={{ display: "grid", gap: 8 }}>
      <Separator />
      <div style={{ display: "flex", height: 24 }}>
        <Separator orientation="vertical" />
      </div>
      <Skeleton style={{ height: 24, width: 120 }} />
      <ScrollArea style={{ height: 80, width: 120 }}>
        <div style={{ height: 300, width: 300 }}>Releases</div>
      </ScrollArea>
      <div>
        {badges.map((variant) => (
          <Badge key={variant} variant={variant}>
            {variant}
          </Badge>
        ))}
      </div>
      {alerts.map((variant) => (
        <Alert key={variant} variant={variant}>
          {variant}
        </Alert>
      ))}
    </div>
  );
}

function App() {
  return (
    <main style={{ display: "grid", gap: 16, width: 288 }}>
      <Avatars />
      <People />
      <Counted />
      <Orders />
      <LongText />
      <Footers />
      <Buttons />
      <Grid />
      <Fills />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
