// The pieces that give what is in them a margin, padding or line, for both-stylesheets.spec.ts. The page
// has no classes but ours.
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  Button,
  ButtonGroup,
  Callout,
  DescriptionList,
  Figure,
  FigureCaption,
  Item,
  ItemList,
  Result,
  SiteFooter,
  SiteFooterBar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TimePicker,
  TimePickerColumns,
  TimePickerContent,
  TimePickerTrigger,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const items = [
  { term: "Name", value: "Ada" },
  { term: "Order", value: "42" },
];

function App() {
  return (
    <main>
      {(["stacked", "side", "between", "table", "inline"] as const).map((layout) =>
        (["sm", "md", "lg"] as const).map((size) => (
          <DescriptionList
            key={`${layout} ${size}`}
            layout={layout}
            size={size}
            lines
            columns={2}
            items={items}
          />
        )),
      )}
      {(["line", "enclosed"] as const).map((variant) => (
        <Tabs key={variant} defaultValue="one">
          <TabsList variant={variant}>
            <TabsTrigger value="one">One</TabsTrigger>
          </TabsList>
          <TabsContent value="one">Words</TabsContent>
        </Tabs>
      ))}
      <TimePicker aria-label="Time" defaultOpen>
        <TimePickerTrigger />
        <TimePickerContent>
          <TimePickerColumns />
        </TimePickerContent>
      </TimePicker>
      <SiteFooter>
        <SiteFooterBar>
          <Button>Language</Button>
          <Button>Theme</Button>
        </SiteFooterBar>
      </SiteFooter>
      <Callout title="Note">
        <p>Words</p>
        <DescriptionList items={items} />
        <ItemList>
          <Item>One</Item>
        </ItemList>
      </Callout>
      <Result title="Sent">
        <DescriptionList items={items} />
      </Result>
      {(["start", "center", "end"] as const).map((align) => (
        <Figure key={align} align={align}>
          <Button>One</Button>
          <FigureCaption>Words</FigureCaption>
        </Figure>
      ))}
      <AvatarGroup>
        <Avatar>
          <AvatarFallback>AL</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarFallback>MK</AvatarFallback>
        </Avatar>
      </AvatarGroup>
      <Stack overlap={2} direction="row">
        <Button>One</Button>
        <Button>Two</Button>
      </Stack>
      <ButtonGroup aria-label="Span">
        <Button variant="outline">Day</Button>
        <Button variant="outline">Week</Button>
      </ButtonGroup>
      <Table stripes>
        <TableHeader>
          <TableRow>
            <TableHead pin="start">Name</TableHead>
            <TableHead>Paid</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell pin="start">Ada</TableCell>
            <TableCell>12</TableCell>
          </TableRow>
          <TableRow>
            <TableCell colSpan={2}>No more</TableCell>
          </TableRow>
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2}>12</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
