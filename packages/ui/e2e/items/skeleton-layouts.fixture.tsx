import {
  Avatar,
  AvatarFallback,
  Button,
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  SkeletonCards,
  SkeletonFit,
  SkeletonRows,
  SkeletonText,
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";
import { createRoot } from "react-dom/client";

const sizes = [
  { size: "sm", css: { fontSize: "0.875rem", lineHeight: 1.25 / 0.875 } },
  { size: "md", css: { fontSize: "1rem", lineHeight: 1.5 } },
  { size: "lg", css: { fontSize: "1.125rem", lineHeight: 1.75 / 1.125 } },
] as const;

/** Four red pixels, stretched by the page. */
const picture =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='2' height='2'%3E%3Crect width='2' height='2' fill='red'/%3E%3C/svg%3E";

const Red = ({ id }: { id: string }) => (
  <img
    data-testid={id}
    src={picture}
    alt="A sample"
    style={{ display: "block", width: 80, height: 40, marginBlock: 8 }}
  />
);

const Member = () => (
  <Card>
    <CardHeader>
      <Avatar>
        <AvatarFallback>SN</AvatarFallback>
      </Avatar>
      <CardTitle>Sample Name</CardTitle>
      <CardDescription>
        Words that need more than one line in a box of this width, with{" "}
        <a href="#more">how this works</a> and <strong>strong words</strong> in between.
      </CardDescription>
    </CardHeader>
    <CardFooter>
      <Button size="sm">Reply</Button>
      <Button size="sm" variant="ghost">
        Later
      </Button>
      <Input aria-label="Note" placeholder="Note" />
    </CardFooter>
  </Card>
);

function Fit({ animation }: { animation: "pulse" | "shimmer" | "none" }) {
  const [loading, setLoading] = useState(true);
  return (
    <section style={{ width: 320, marginBlock: 24 }}>
      <button type="button" onClick={() => setLoading(!loading)}>
        Turn {animation}
      </button>
      <SkeletonFit loading={loading} animation={animation} data-testid={animation}>
        <Member />
      </SkeletonFit>
      <button type="button">After {animation}</button>
    </section>
  );
}

const Row = ({ children }: { children: ReactNode }) => (
  <Table aria-label="Orders">
    <TableBody>
      {children}
      <TableRow>
        <TableCell>1040</TableCell>
        <TableCell>Alan</TableCell>
      </TableRow>
    </TableBody>
  </Table>
);

createRoot(document.getElementById("root") as HTMLElement).render(
  <main style={{ width: 600 }}>
    {sizes.map(({ size, css }) => (
      <section key={size}>
        <SkeletonText size={size} data-testid={`${size} skeleton`} />
        <div data-testid={`${size} text`} style={css}>
          One
          <br />
          Two
          <br />
          Three
        </div>
      </section>
    ))}

    <Row>
      <SkeletonRows inTable rows={2} columns={2} animation="shimmer" data-testid="skeleton row" />
      <TableRow data-testid="row">
        <TableCell>1041</TableCell>
        <TableCell>Grace</TableCell>
      </TableRow>
    </Row>

    <SkeletonCards count={2} minWidth="250px" data-testid="skeleton cards" />
    <Card data-testid="card" style={{ width: 288 }}>
      <CardHeader>
        <CardTitle>Title</CardTitle>
        <CardDescription>
          One
          <br />
          Two
        </CardDescription>
      </CardHeader>
    </Card>
    <div style={{ width: 200 }}>
      <SkeletonCards count={2} minWidth="250px" data-testid="narrow cards" />
    </div>

    <Fit animation="pulse" />
    <Fit animation="shimmer" />
    <Fit animation="none" />

    <SkeletonFit loading animation="shimmer" data-testid="marks">
      <section>
        <h2 data-testid="kept" data-skeleton="keep">
          Sales this week
        </h2>
        <Red id="covered picture" />
        <p data-testid="figure">
          <span data-testid="unit">£</span>12,480
        </p>
        <button type="button" data-testid="swatch" style={{ backgroundColor: "rgb(255 0 0)" }}>
          Red
        </button>
        <div data-testid="chart" data-skeleton="block">
          <i data-testid="part">A chart</i>
        </div>
      </section>
    </SkeletonFit>
    <Red id="shown picture" />
  </main>,
);
