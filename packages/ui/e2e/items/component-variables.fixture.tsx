// Every piece that has variables of its own, for component-variables.spec.ts. Each stands in a box of a
// fixed size, so that one that grows moves no other. What opens over the page is shown one at a time.
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  AlertDescription,
  AlertTitle,
  AreaChart,
  Aurora,
  Avatar,
  AvatarFallback,
  AvatarGroup,
  Badge,
  BarChart,
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsPage,
  BreadcrumbsSeparator,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  Container,
  Dialog,
  DialogContent,
  DialogTitle,
  Drawer,
  DrawerContent,
  DrawerTitle,
  Field,
  FieldLabel,
  FieldTrigger,
  FieldTriggerValue,
  Form,
  GradientText,
  ImagePlaceholder,
  Input,
  Kbd,
  Label,
  LineChart,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  NumberField,
  Pagination,
  PaginationItem,
  PaginationLink,
  PaginationList,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  PreviewCard,
  PreviewCardContent,
  PreviewCardTrigger,
  Progress,
  RadioGroup,
  RadioGroupItem,
  ScrollArea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Sidenote,
  SidenoteArea,
  Skeleton,
  Slider,
  Spinner,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
  Toaster,
  Toggle,
  ToggleGroup,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  toast,
} from "glowyx-ui";
import { type ReactNode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

const fruits = ["Apple", "Pear", "Plum", "Cherry"];
const sizes = ["sm", "md", "lg"] as const;
const sales = [
  { month: "May", sold: 4 },
  { month: "June", sold: 7 },
  { month: "July", sold: null },
  { month: "August", sold: 5 },
];
const chart = { data: sales, index: "month", series: [{ key: "sold", label: "Sold" }] };

const onPage: Record<string, ReactNode> = {
  button: (
    <>
      {sizes.map((size) => (
        <Button key={size} size={size}>
          <svg aria-hidden="true" /> Save
        </Button>
      ))}
      <Button size="icon-xs" aria-label="Add">
        <svg aria-hidden="true" />
      </Button>
      <Button variant="outline">Cancel</Button>
      <Button variant="destructive">Delete</Button>
    </>
  ),
  input: sizes.map((size) => <Input key={size} size={size} aria-label={size} />),
  textarea: <Textarea aria-label="Notes" />,
  label: <Label htmlFor="name">Name</Label>,
  field: (
    <Field>
      <FieldLabel>Name</FieldLabel>
      <p>Below it</p>
    </Field>
  ),
  "field-trigger": (
    <FieldTrigger aria-label="Diet">
      <FieldTriggerValue chips={["Vegan", "Halal"]} />
    </FieldTrigger>
  ),
  form: (
    <Form>
      <p>One</p>
      <p>Two</p>
    </Form>
  ),
  checkbox: <Checkbox defaultChecked aria-label="Send" />,
  "radio-group": (
    <RadioGroup defaultValue="a" aria-label="Size">
      <RadioGroupItem value="a" aria-label="Small" />
      <RadioGroupItem value="b" aria-label="Large" />
    </RadioGroup>
  ),
  switch: <Switch defaultChecked aria-label="On" />,
  slider: <Slider defaultValue={40} aria-label="Volume" />,
  toggle: sizes.map((size) => (
    <Toggle key={size} size={size}>
      Bold
    </Toggle>
  )),
  "toggle-group": (
    <ToggleGroup aria-label="Style">
      <Toggle value="a">A</Toggle>
      <Toggle value="b">B</Toggle>
    </ToggleGroup>
  ),
  "number-field": <NumberField defaultValue={2} aria-label="Guests" />,
  avatar: (
    <>
      {sizes.map((size) => (
        <Avatar key={size} size={size}>
          <AvatarFallback>A</AvatarFallback>
        </Avatar>
      ))}
      <AvatarGroup>
        <Avatar>
          <AvatarFallback>B</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarFallback>C</AvatarFallback>
        </Avatar>
      </AvatarGroup>
    </>
  ),
  badge: <Badge variant="outline">New</Badge>,
  card: (
    <Card>
      <CardHeader>
        <CardTitle>Plan</CardTitle>
      </CardHeader>
      <CardContent>Ten people</CardContent>
    </Card>
  ),
  table: (
    <Table stripes aria-label="Orders">
      <TableHeader>
        <TableRow>
          <TableHead>Order</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {fruits.map((fruit) => (
          <TableRow key={fruit}>
            <TableCell>{fruit}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
  kbd: <Kbd>K</Kbd>,
  separator: <Separator />,
  skeleton: <Skeleton className="h-6 w-20" />,
  progress: <Progress value={40} aria-label="Upload" />,
  spinner: <Spinner />,
  alert: (
    <Alert>
      <AlertTitle>Saved</AlertTitle>
      <AlertDescription>All is well.</AlertDescription>
    </Alert>
  ),
  tabs: (
    <Tabs defaultValue="a">
      <TabsList variant="line" aria-label="Views">
        <TabsTrigger value="a">A</TabsTrigger>
        <TabsTrigger value="b">B</TabsTrigger>
      </TabsList>
      <TabsList aria-label="Views as pills">
        <TabsTrigger value="a">A</TabsTrigger>
      </TabsList>
      <TabsList variant="enclosed" size="lg" aria-label="Views as folders">
        <TabsTrigger value="a">A</TabsTrigger>
      </TabsList>
    </Tabs>
  ),
  accordion: (
    <Accordion defaultValue={["a"]}>
      <AccordionItem value="a">
        <AccordionTrigger>One</AccordionTrigger>
        <AccordionContent>First</AccordionContent>
      </AccordionItem>
      <AccordionItem value="b">
        <AccordionTrigger>Two</AccordionTrigger>
        <AccordionContent>Second</AccordionContent>
      </AccordionItem>
    </Accordion>
  ),
  breadcrumbs: (
    <Breadcrumbs>
      <BreadcrumbsList>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="#home">Home</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsSeparator />
        <BreadcrumbsItem>
          <BreadcrumbsPage>Here</BreadcrumbsPage>
        </BreadcrumbsItem>
      </BreadcrumbsList>
    </Breadcrumbs>
  ),
  pagination: (
    <Pagination>
      <PaginationList>
        <PaginationItem>
          <PaginationLink href="#1">1</PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationLink href="#2" current>
            2
          </PaginationLink>
        </PaginationItem>
      </PaginationList>
    </Pagination>
  ),
  "scroll-area": (
    <ScrollArea type="always" aria-label="Long" style={{ height: 80 }}>
      <div style={{ height: 400 }}>Long</div>
    </ScrollArea>
  ),
  "gradient-text": <GradientText>Glow</GradientText>,
  aurora: <Aurora style={{ height: 60 }} />,
  container: <Container>Page</Container>,
  // In the margin, which there is from 42rem on.
  sidenote: (
    <div style={{ width: 720 }}>
      <SidenoteArea>
        Oak<Sidenote>From the canal.</Sidenote>
      </SidenoteArea>
    </div>
  ),
  image: <ImagePlaceholder />,
  "line-chart": <LineChart {...chart} label="Sold" />,
  "area-chart": (
    <>
      <AreaChart {...chart} label="Sold" layout="overlaid" />
      <AreaChart {...chart} label="Sold, softly" fill="soft" />
    </>
  ),
  "bar-chart": <BarChart {...chart} label="Sold" />,
};

const overIt: Record<string, ReactNode> = {
  select: (
    <Select items={fruits.map((value) => ({ value, label: value }))} defaultOpen modal={false}>
      <SelectTrigger aria-label="Fruit">
        <SelectValue placeholder="Fruit" />
      </SelectTrigger>
      <SelectContent>
        {fruits.map((fruit) => (
          <SelectItem key={fruit} value={fruit}>
            {fruit}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
  combobox: (
    <Combobox items={fruits} multiple defaultValue={["Apple"]} defaultOpen>
      <ComboboxInput aria-label="Fruits" />
      <ComboboxContent>
        <ComboboxList>
          {(fruit: string) => (
            <ComboboxItem key={fruit} value={fruit}>
              {fruit}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  ),
  toast: <Toaster />,
  dialog: (
    <Dialog defaultOpen>
      <DialogContent>
        <DialogTitle>Edit</DialogTitle>
        <p>Your name</p>
      </DialogContent>
    </Dialog>
  ),
  drawer: (
    <Drawer defaultOpen>
      <DrawerContent resizable>
        <DrawerTitle>Filters</DrawerTitle>
        <p>Open orders</p>
      </DrawerContent>
    </Drawer>
  ),
  popover: (
    <Popover defaultOpen>
      <PopoverTrigger>Invite</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>Invite people</PopoverTitle>
        <p>By mail</p>
      </PopoverContent>
    </Popover>
  ),
  "preview-card": (
    <PreviewCard defaultOpen>
      <PreviewCardTrigger href="#ada">Ada</PreviewCardTrigger>
      <PreviewCardContent>Writes programs</PreviewCardContent>
    </PreviewCard>
  ),
  tooltip: (
    <Tooltip defaultOpen>
      <TooltipTrigger>B</TooltipTrigger>
      <TooltipContent>Bold</TooltipContent>
    </Tooltip>
  ),
  menu: (
    <Menu defaultOpen modal={false}>
      <MenuTrigger>Options</MenuTrigger>
      <MenuContent>
        <MenuItem>Edit</MenuItem>
        <MenuSeparator />
        <MenuItem>Archive</MenuItem>
      </MenuContent>
    </Menu>
  ),
};

const box = { contain: "strict", width: 360, height: 320, padding: 8 } as const;

function App() {
  const [open, setOpen] = useState<string>();
  useEffect(() => {
    Object.assign(globalThis, { show: setOpen });
  }, []);
  useEffect(() => {
    if (open !== "toast") return;
    toast("Saved", { duration: Number.POSITIVE_INFINITY });
    toast("Sent", { duration: Number.POSITIVE_INFINITY });
  }, [open]);
  return (
    <main style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {open
        ? overIt[open]
        : Object.entries(onPage).map(([id, piece]) => (
            <section key={id} data-piece={id} style={box}>
              {piece}
            </section>
          ))}
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
