// One of each control that takes focus, in the order Tab reaches them: forced-colors.spec.ts lists
// the same order. What can be chosen is chosen: its fill replaces the browser's own colours, and the
// colour of its outline with them.
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  Badge,
  BarChart,
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  Button,
  buttonVariants,
  Checkbox,
  Collapsible,
  CollapsibleTrigger,
  Combobox,
  ComboboxInput,
  Input,
  LineChart,
  NumberField,
  Pagination,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PreviewCard,
  PreviewCardTrigger,
  RadioGroup,
  RadioGroupItem,
  ScrollArea,
  Select,
  SelectTrigger,
  SelectValue,
  Slider,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const visits = [
  { day: "Mon", visits: 40 },
  { day: "Tue", visits: 55 },
];
const series = [{ key: "visits", label: "Visits" }] as const;

function App() {
  return (
    <main style={{ display: "grid", gap: 16, width: 320 }}>
      <Button>Save</Button>
      <a href="#docs" className={buttonVariants({ variant: "outline" })}>
        Docs
      </a>
      <Badge render={<a href="#inbox" />}>3 new</Badge>
      <Breadcrumbs>
        <BreadcrumbsList>
          <BreadcrumbsItem>
            <BreadcrumbsLink href="#home">Home</BreadcrumbsLink>
          </BreadcrumbsItem>
        </BreadcrumbsList>
      </Breadcrumbs>
      <Pagination>
        <PaginationList>
          <PaginationItem>
            <PaginationLink href="#1" current>
              1
            </PaginationLink>
          </PaginationItem>
        </PaginationList>
      </Pagination>
      <PreviewCard>
        <PreviewCardTrigger href="#base-ui">Base UI</PreviewCardTrigger>
      </PreviewCard>
      <Input aria-label="Name" />
      <Textarea aria-label="Message" />
      <Checkbox aria-label="Subscribe" defaultChecked />
      <RadioGroup aria-label="Plan" defaultValue="pro">
        <RadioGroupItem aria-label="Pro" value="pro" />
        <RadioGroupItem aria-label="Team" value="team" />
      </RadioGroup>
      <Switch aria-label="Wi-Fi" defaultChecked />
      <Slider defaultValue={50} thumbLabels={["Volume"]} />
      <Select>
        <SelectTrigger aria-label="Fruit">
          <SelectValue placeholder="Pick a fruit" />
        </SelectTrigger>
      </Select>
      <Combobox items={["Lisbon"]} defaultValue="Lisbon">
        <ComboboxInput aria-label="City" showClear />
      </Combobox>
      <NumberField aria-label="Guests" defaultValue={2} />
      <Toggle defaultPressed>Bold</Toggle>
      <ToggleGroup aria-label="Align" defaultValue={["start"]}>
        <Toggle value="start">Start</Toggle>
        <Toggle value="end">End</Toggle>
      </ToggleGroup>
      <Tabs defaultValue="account">
        <TabsList aria-label="Settings">
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
        </TabsList>
        <TabsContent value="account">Your account.</TabsContent>
        <TabsContent value="billing">Your invoices.</TabsContent>
      </Tabs>
      <Accordion>
        <AccordionItem value="returns">
          <AccordionTrigger>Returns</AccordionTrigger>
        </AccordionItem>
      </Accordion>
      <Collapsible>
        <CollapsibleTrigger>Show items</CollapsibleTrigger>
      </Collapsible>
      {/* Taller and wider than their boxes in any font, so both boxes scroll and join the Tab order. */}
      <ScrollArea style={{ height: 40 }}>
        <div style={{ height: 200 }}>Terms</div>
      </ScrollArea>
      <Table style={{ minWidth: 600 }}>
        <TableHeader>
          <TableRow>
            <TableHead sort="ascending">
              <TableSortButton>Order</TableSortButton>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>#1042</TableCell>
          </TableRow>
        </TableBody>
      </Table>
      <LineChart data={visits} index="day" series={series} label="Visits by day" />
      <BarChart data={visits} index="day" series={series} label="Visits by weekday" />
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
