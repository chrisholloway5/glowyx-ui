// An app without Tailwind: the prebuilt-styles test bundles this against the built package and
// loads it with glowyx-ui/styles.css and nothing else of ours.
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  AlertDescription,
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  AlertTitle,
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarImage,
  Badge,
  BarChart,
  Breadcrumbs,
  BreadcrumbsEllipsis,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsPage,
  BreadcrumbsSeparator,
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  CheckboxGroup,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DonutChart,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
  Field,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  Input,
  Kbd,
  Label,
  LineChart,
  Menu,
  MenuContent,
  MenuItem,
  MenuLinkItem,
  MenuTrigger,
  NumberField,
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
  PreviewCard,
  PreviewCardContent,
  PreviewCardTrigger,
  Progress,
  paginationRange,
  RadioGroup,
  RadioGroupItem,
  ScrollArea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Skeleton,
  Slider,
  Sparkline,
  Spinner,
  Switch,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  Toaster,
  Toggle,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  toast,
} from "glowyx-ui";
import { Fragment, type ReactNode, useState } from "react";
import { createRoot } from "react-dom/client";

const seats = Array.from({ length: 30 }, (_, row) => `Row ${row + 1}`);
const cities = Array.from({ length: 40 }, (_, city) => `City ${city + 1}`);
const sections = ["1", "2", "3", "4", "5", "6", "7", "8"];

// The kind of text an error message holds: its long id has nowhere a line may break.
const longUrl = `https://files.example.com/uploads/${"8f14e45fceea167a5a36dedd4bea2543".repeat(3)}`;

// Thirty weeks of sales, in the tens of thousands of dollars: one series has a week with no figure.
// The labels are long on purpose: at 320px they overflow their slot in any font.
const sales = Array.from({ length: 30 }, (_, week) => ({
  week: `Week ${week + 1} of 30`,
  online: (40 + Math.round(18 * Math.sin(week / 3)) + week) * 1000,
  stores:
    week === 12 ? null : (55 + Math.round(12 * Math.cos(week / 4)) + Math.floor(week / 2)) * 1000,
}));

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// A year of new and lost subscribers: August is the one month with more leaving than joining.
const subscribers = months.map((month, i) => ({
  month: `${month} 2026`,
  net: month === "Aug" ? -40 : 60 + i * 10,
  paid: 30 + i * 5,
}));

// Three series over a year, the most that fit a phone. Refunds are tiny beside sales, and June's aren't in yet.
const takings = months.map((month, i) => ({
  month,
  online: 8200 + i * 300,
  shop: 6100 + i * 150,
  refunds: month === "Jun" ? null : -(20 + i * 5),
}));

// Best sellers, one of them named by a 60-character word with nowhere to break.
const products = [
  { product: "Stoneware teapot", sold: 1840 },
  { product: "Extraordinarily".repeat(4), sold: 1210 },
  { product: "Enamel kettle", sold: 870 },
  { product: "Linen tea towels, pack of three", sold: 460 },
  { product: "Trivet", sold: 95 },
];

// A quarter's thirteen weeks, named in full: on a phone two names don't fit side by side in any font.
const weeks = [5, 12, 19, 26, 2, 9, 16, 23, 2, 9, 16, 23, 30].map((day, i) => ({
  week: `Week from Monday ${day} ${i < 4 ? "January" : i < 8 ? "February" : "March"}`,
  visits: 20 + i * 5,
}));

// A month of days, as a chart of daily figures has: every label is wider than its band.
const days = Array.from({ length: 30 }, (_, i) => ({
  day: `${i + 1} Dec 2026`,
  orders: 40 + ((i * 7) % 25),
}));

// Profit by product, in two years. Trivets' losses are tiny beside what the kettles make.
const profits = [
  { product: "Enamel kettle", profit: 12400, before: 9800 },
  { product: "Trivet", profit: -40, before: -60 },
  { product: "Bamboo tray", profit: -2800, before: 1900 },
];

function GrowingPanel() {
  const [rows, setRows] = useState(0);
  return (
    <div>
      <button type="button" onClick={() => setRows((n) => n + 1)}>
        Show more
      </button>
      {Array.from({ length: rows }, (_, row) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length, never reordered
        <p key={row} style={{ height: 200, margin: 0 }}>
          More {row + 1}
        </p>
      ))}
    </div>
  );
}

// Named, because a control's hidden input is absolute only when it has a name, and the
// scrolling-shell check looks for those. Name a control only inside a part that holds its input,
// such as a Field, a Card or an open panel: on its own, nothing would.
function InvalidField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Field invalid name={label.toLowerCase()}>
      <FieldLabel>{label}</FieldLabel>
      {children}
    </Field>
  );
}

/** Invalid controls, marked by aria-invalid and by an invalid Field, for the focus-ring check. */
function InvalidControls() {
  return (
    <>
      <div style={{ width: 300 }}>
        <Input data-testid="input-aria-invalid" aria-label="Email" aria-invalid />
        <Textarea data-testid="textarea-aria-invalid" aria-label="Bio" aria-invalid />
        <Select>
          <SelectTrigger data-testid="select-trigger-aria-invalid" aria-label="Fruit" aria-invalid>
            <SelectValue placeholder="Pick a fruit" />
          </SelectTrigger>
        </Select>
        <Combobox items={["Apple"]}>
          <ComboboxInput
            data-testid="combobox-input-aria-invalid"
            aria-label="Fruit"
            aria-invalid
          />
        </Combobox>
        <NumberField
          data-testid="number-field-aria-invalid"
          aria-label="Guests"
          defaultValue={2}
          aria-invalid
        />
        <Checkbox data-testid="checkbox-aria-invalid" aria-label="Terms" aria-invalid />
        <RadioGroup aria-label="Plan">
          <RadioGroupItem
            data-testid="radio-aria-invalid"
            aria-label="Pro"
            value="pro"
            aria-invalid
          />
        </RadioGroup>
        <Switch data-testid="switch-aria-invalid" aria-label="Alerts" aria-invalid />
      </div>
      <div style={{ width: 300 }}>
        <InvalidField label="Email">
          <Input data-testid="input-field-invalid" />
        </InvalidField>
        <InvalidField label="Bio">
          <Textarea data-testid="textarea-field-invalid" />
        </InvalidField>
        <InvalidField label="Fruit">
          <Select>
            <SelectTrigger data-testid="select-trigger-field-invalid">
              <SelectValue placeholder="Pick a fruit" />
            </SelectTrigger>
          </Select>
        </InvalidField>
        <InvalidField label="Fruit">
          <Combobox items={["Apple"]}>
            <ComboboxInput data-testid="combobox-input-field-invalid" />
          </Combobox>
        </InvalidField>
        <InvalidField label="Guests">
          <NumberField data-testid="number-field-field-invalid" defaultValue={2} />
        </InvalidField>
        <InvalidField label="Terms">
          <Checkbox data-testid="checkbox-field-invalid" />
        </InvalidField>
        <InvalidField label="Plan">
          <RadioGroup>
            <RadioGroupItem data-testid="radio-field-invalid" aria-label="Pro" value="pro" />
          </RadioGroup>
        </InvalidField>
        <InvalidField label="Alerts">
          <Switch data-testid="switch-field-invalid" />
        </InvalidField>
      </div>
    </>
  );
}

/** Disabled controls inside a label, on their own, and inside their frames, for the dimming check. */
function DisabledControls() {
  return (
    <div style={{ width: 300 }}>
      <Label>
        <Switch data-testid="switch-disabled-in-label" name="wi-fi" disabled /> Wi-Fi
      </Label>
      <Label>
        <Checkbox data-testid="checkbox-disabled-in-label" name="subscribe" disabled /> Subscribe
      </Label>
      <Field disabled>
        <FieldLabel>
          <Switch data-testid="switch-disabled-in-field-label" /> Bluetooth
        </FieldLabel>
      </Field>
      <Switch data-testid="switch-disabled" aria-label="Alerts" disabled />
      <Checkbox data-testid="checkbox-disabled" aria-label="Newsletter" disabled />
      <Combobox items={["Apple"]} defaultValue="Apple" disabled>
        <ComboboxInput data-testid="combobox-input-disabled" aria-label="Fruit" showClear />
      </Combobox>
      <NumberField
        data-testid="number-field-disabled"
        aria-label="Guests"
        defaultValue={2}
        disabled
      />
      {/* Enabled, at its minimum: only the minus button is disabled. */}
      <NumberField data-testid="number-field-at-min" aria-label="Rooms" defaultValue={1} min={1} />
    </div>
  );
}

/** A named control straight inside each part that isn't a form part, for the scrolling-shell check. */
function NamedControls() {
  return (
    <div style={{ width: 300 }}>
      <Card>
        <CardContent>
          {/* A multiple Select has no name on its absolute input: the one beside it tells. */}
          <Select multiple name="card">
            <SelectTrigger aria-label="In a card">
              <SelectValue placeholder="Pick some" />
            </SelectTrigger>
          </Select>
        </CardContent>
      </Card>
      <Alert>
        <AlertDescription>
          <Switch name="alert" aria-label="In an alert" />
        </AlertDescription>
      </Alert>
      <Tabs defaultValue="open">
        <TabsList aria-label="Panels">
          <TabsTrigger value="open">Open</TabsTrigger>
        </TabsList>
        <TabsContent value="open">
          <Switch name="tabs" aria-label="In a tab panel" />
        </TabsContent>
      </Tabs>
      <Accordion defaultValue={["open"]}>
        <AccordionItem value="open">
          <AccordionTrigger>Open</AccordionTrigger>
          <AccordionContent>
            <Switch name="accordion" aria-label="In an accordion panel" />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
      <Collapsible defaultOpen>
        <CollapsibleTrigger>Open</CollapsibleTrigger>
        <CollapsibleContent>
          <Switch name="collapsible" aria-label="In a collapsible" />
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

function App() {
  return (
    <>
      <Button data-testid="button-default">Save</Button>
      <Button data-testid="button-ghost" variant="ghost">
        Skip
      </Button>
      <Button data-testid="button-link" variant="link">
        Learn more
      </Button>
      <Button data-testid="button-outline" variant="outline">
        Cancel
      </Button>
      <Button data-testid="button-lg" size="lg">
        Read the docs
      </Button>
      <a data-testid="link-button" href="#docs" className={buttonVariants({ size: "lg" })}>
        Read the docs
      </a>
      {/* A parent colour that is not the browser's link blue, so inheriting it can be told apart. */}
      <p data-testid="preview-card-parent" style={{ color: "rgb(0, 128, 0)" }}>
        Glowyx UI is built on{" "}
        <PreviewCard>
          <PreviewCardTrigger data-testid="preview-card-link" href="https://base-ui.com">
            Base UI
          </PreviewCardTrigger>
          <PreviewCardContent>Unstyled, accessible components.</PreviewCardContent>
        </PreviewCard>
        .
      </p>
      <div style={{ width: 300 }}>
        <Input data-testid="input" aria-label="Name" />
      </div>
      <div style={{ width: 300 }}>
        <Textarea data-testid="textarea" aria-label="Message" />
      </div>
      <div style={{ width: 300 }}>
        <Fieldset data-testid="fieldset">
          <FieldsetLegend>Shipping address</FieldsetLegend>
          <Field>
            <FieldLabel>Street</FieldLabel>
            <Input />
          </Field>
          <Checkbox name="gift" aria-label="This is a gift" />
        </Fieldset>
      </div>
      <Checkbox data-testid="checkbox" aria-label="Subscribe" />
      <CheckboxGroup aria-label="Toppings">
        <Checkbox name="toppings" value="ham" aria-label="Ham" />
      </CheckboxGroup>
      <RadioGroup aria-label="Plan" name="plan" defaultValue="pro">
        <RadioGroupItem data-testid="radio" aria-label="Pro" value="pro" />
      </RadioGroup>
      <div style={{ width: 300 }}>
        <Slider data-testid="slider" defaultValue={50} thumbLabels={["Volume"]} />
      </div>
      <div style={{ width: 300 }}>
        <Select items={[{ value: "apple", label: "Apple" }]}>
          <SelectTrigger data-testid="select-trigger" aria-label="Fruit">
            <SelectValue placeholder="Pick a fruit" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="apple">Apple</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div style={{ width: 300 }}>
        {/* Longer than a short screen is tall, so the list scrolls and shows its scroll arrows. */}
        <Select>
          <SelectTrigger data-testid="select-long-trigger" aria-label="Seat">
            <SelectValue placeholder="Pick a seat" />
          </SelectTrigger>
          <SelectContent>
            {seats.map((seat) => (
              <SelectItem key={seat} value={seat}>
                {seat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div style={{ width: 300 }}>
        <Combobox items={["Apple"]}>
          <ComboboxInput
            data-testid="combobox-input"
            aria-label="Fruit"
            placeholder="Pick a fruit"
          />
          <ComboboxContent>
            <ComboboxList>
              {(item: string) => (
                <ComboboxItem key={item} value={item}>
                  {item}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>
      <div style={{ width: 300 }}>
        {/* 40 options, taller than a short screen, so the popup has to cap its own height. */}
        <Combobox items={cities}>
          <ComboboxInput
            data-testid="combobox-long-input"
            aria-label="City"
            placeholder="Pick a city"
          />
          <ComboboxContent>
            <ComboboxList>
              {(item: string) => (
                <ComboboxItem key={item} value={item}>
                  {item}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>
      <div style={{ width: 300 }}>
        <NumberField data-testid="number-field" aria-label="Guests" defaultValue={2} />
      </div>
      <Switch data-testid="switch" aria-label="Wi-Fi" />
      {/* Eight tabs in 240px, wider than the box in any font: the list has to scroll inside it. */}
      <div data-testid="accordion" style={{ width: 300 }}>
        <Accordion>
          <AccordionItem value="returns">
            <AccordionTrigger>Returns</AccordionTrigger>
            <AccordionContent>Returns are free for 30 days.</AccordionContent>
          </AccordionItem>
          <AccordionItem value="details">
            <AccordionTrigger>Details</AccordionTrigger>
            <AccordionContent>
              <GrowingPanel />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
      {/* One unbroken word as a trigger's text and as a panel's text, in a 280px column. */}
      <div data-testid="accordion-long" style={{ width: 280 }}>
        <Accordion defaultValue={["url"]}>
          <AccordionItem value="url">
            <AccordionTrigger>{longUrl}</AccordionTrigger>
            <AccordionContent>{longUrl}</AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
      <div data-testid="collapsible" style={{ width: 300 }}>
        <Collapsible>
          <CollapsibleTrigger>Show items</CollapsibleTrigger>
          <CollapsibleContent>
            <p style={{ margin: 0 }}>Notebook</p>
            <p style={{ margin: 0 }}>Pen set</p>
            <p style={{ margin: 0 }}>Desk lamp</p>
          </CollapsibleContent>
        </Collapsible>
      </div>
      {/* One unbroken word as the content's text, in a 280px column. */}
      <div data-testid="collapsible-long" style={{ width: 280 }}>
        <Collapsible defaultOpen>
          <CollapsibleTrigger>Link</CollapsibleTrigger>
          <CollapsibleContent>{longUrl}</CollapsibleContent>
        </Collapsible>
      </div>
      {/* No width of its own: the trail takes the page's. longUrl is one unbroken crumb. */}
      <div data-testid="breadcrumbs-long">
        <Breadcrumbs>
          <BreadcrumbsList>
            {[
              "Workspace settings",
              "Billing and invoices",
              longUrl,
              "Payment methods",
              "Corporate cards",
            ].map((name) => (
              <Fragment key={name}>
                <BreadcrumbsItem>
                  <BreadcrumbsLink href="#">{name}</BreadcrumbsLink>
                </BreadcrumbsItem>
                <BreadcrumbsSeparator />
              </Fragment>
            ))}
            <BreadcrumbsItem>
              <BreadcrumbsPage>Add a new card</BreadcrumbsPage>
            </BreadcrumbsItem>
          </BreadcrumbsList>
        </Breadcrumbs>
      </div>
      <BreadcrumbsEllipsis />
      {/* No width of its own: ten pages, with Previous and Next, take the page's. */}
      <div data-testid="pagination">
        <Pagination>
          <PaginationList>
            <PaginationItem>
              <PaginationPrevious href="#" />
            </PaginationItem>
            {paginationRange({ page: 5, pageCount: 10 }).map((item, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the range never reorders
              <PaginationItem key={index}>
                {item === "ellipsis" ? (
                  <PaginationEllipsis />
                ) : (
                  <PaginationLink href="#" current={item === 5}>
                    {item}
                  </PaginationLink>
                )}
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext href="#" />
            </PaginationItem>
          </PaginationList>
        </Pagination>
      </div>
      <div data-testid="tabs-narrow" style={{ width: 240 }}>
        <Tabs defaultValue="1">
          <TabsList aria-label="Sections">
            {sections.map((n) => (
              <TabsTrigger key={n} value={n}>
                Section {n}
              </TabsTrigger>
            ))}
          </TabsList>
          {sections.map((n) => (
            <TabsContent key={n} value={n}>
              Panel {n}
            </TabsContent>
          ))}
        </Tabs>
      </div>
      {/* One unbroken word as a panel's text, in a 280px column. */}
      <div data-testid="tabs-long" style={{ width: 280 }}>
        <Tabs defaultValue="url">
          <TabsList aria-label="Links">
            <TabsTrigger value="url">Link</TabsTrigger>
          </TabsList>
          <TabsContent value="url">{longUrl}</TabsContent>
        </Tabs>
      </div>
      <ScrollArea data-testid="scroll-area" style={{ height: 120, width: 240 }}>
        {seats.map((seat) => (
          <p key={seat} style={{ margin: 0 }}>
            {seat}
          </p>
        ))}
        <Checkbox name="seats" aria-label="All seats" />
      </ScrollArea>
      {/* No width of its own: the box takes the page's, and the table inside asks for 576px. */}
      <div data-testid="table-wide">
        <Table style={{ minWidth: 576 }}>
          <TableCaption>Orders</TableCaption>
          <TableHeader>
            <TableRow>
              {["Order", "Customer", "Status", "Date", "Amount"].map((name) => (
                <TableHead key={name}>{name}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {["#1042", "#1041", "#1040"].map((order) => (
              <TableRow key={order}>
                <TableCell>{order}</TableCell>
                <TableCell>Ana Silva</TableCell>
                <TableCell>Paid</TableCell>
                <TableCell>12 Dec</TableCell>
                <TableCell>$120.00</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Toggle data-testid="toggle">Bold</Toggle>
      <Toggle data-testid="toggle-pressed" defaultPressed>
        Italic
      </Toggle>
      <Label data-testid="label-disabled">
        <input type="checkbox" disabled /> Subscribe
      </Label>
      <InvalidControls />
      <DisabledControls />
      <NamedControls />
      {/* No name, so there is no input to hold, and these parts need no position. */}
      <Field data-testid="field-unnamed">
        <FieldLabel>
          <Checkbox /> Weekly summary
        </FieldLabel>
      </Field>
      <Label data-testid="label-unnamed">
        <Checkbox /> Product news
      </Label>
      {/* Parts the caller hides. The box is relative because hidden text needs that in a scrolling shell. */}
      <div
        data-testid="hidden-parts"
        style={{ position: "relative", display: "flex", flexDirection: "column", gap: 16 }}
      >
        <Label className="sr-only" htmlFor="search">
          Search
        </Label>
        <Field className="sr-only" name="website">
          <Switch aria-label="Leave this off" />
        </Field>
        <Spinner className="sr-only" />
        <Input id="search" />
      </div>
      <Card>
        <CardHeader>
          {/* biome-ignore lint/a11y/useHeadingContent: CardTitle puts its children in the heading */}
          <CardTitle data-testid="card-title" render={<h2 />}>
            Plan
          </CardTitle>
          <CardDescription data-testid="card-description" render={<p />}>
            For small teams.
          </CardDescription>
        </CardHeader>
      </Card>
      <div style={{ width: 300 }}>
        <Alert data-testid="alert" variant="success">
          <AlertTitle>Payment received</AlertTitle>
          <AlertDescription>We emailed you a receipt.</AlertDescription>
        </Alert>
      </div>
      <Badge data-testid="badge">New</Badge>
      <Badge variant="outline" data-testid="badge-outline">
        Archived
      </Badge>
      {/* An inline image and a broken data URI: the fixture makes no network request. */}
      <AvatarGroup data-testid="avatar-group">
        <Avatar>
          <AvatarImage
            src={`data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#4338ca"/></svg>')}`}
            alt="Image"
          />
          <AvatarFallback>IM</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarImage src="data:image/png;base64,broken" alt="Broken" />
          <AvatarFallback>BK</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarFallback>FB</AvatarFallback>
        </Avatar>
      </AvatarGroup>
      <Kbd data-testid="kbd">Ctrl</Kbd>
      {/* Narrower than "Arrow Right" in any monospace font at 12px (79px or more before padding). */}
      <div style={{ width: 64 }}>
        <Kbd data-testid="kbd-narrow">Arrow Right</Kbd>
      </div>
      <div style={{ width: 300 }}>
        <Separator data-testid="separator" />
      </div>
      <div style={{ display: "flex", height: 40 }}>
        <Separator orientation="vertical" data-testid="separator-vertical" />
      </div>
      <div style={{ width: 300 }}>
        <Progress value={60} data-testid="progress" aria-label="Upload" />
        <Progress value={null} data-testid="progress-indeterminate" aria-label="Download" />
      </div>
      <div dir="rtl" style={{ width: 300 }}>
        <Progress value={null} data-testid="progress-indeterminate-rtl" aria-label="Download" />
      </div>
      <Spinner data-testid="spinner" />
      <Skeleton data-testid="skeleton" style={{ width: 120, height: 16 }} />
      {/* As wide as the page, so on a phone the URL has to wrap inside it. */}
      <Alert data-testid="alert-long-url" variant="error">
        <AlertTitle>Upload failed</AlertTitle>
        <AlertDescription>{longUrl}</AlertDescription>
      </Alert>
      <Button
        data-testid="toast-long-url"
        onClick={() => toast("Upload failed", { description: longUrl, timeout: 0 })}
      >
        Show a long toast
      </Button>
      {/* Wider than a phone in any font: the dialog must keep to the screen and wrap the URL. */}
      <Dialog>
        <DialogTrigger data-testid="dialog-long-url-trigger">Share upload</DialogTrigger>
        <DialogContent data-testid="dialog-long-url">
          <DialogHeader>
            <DialogTitle>Share this upload</DialogTitle>
            <DialogDescription data-testid="dialog-long-url-description">
              {longUrl}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
      <Menu>
        <MenuTrigger data-testid="menu-trigger">Menu</MenuTrigger>
        <MenuContent>
          <MenuItem data-testid="menu-item">Edit</MenuItem>
          <MenuLinkItem data-testid="menu-link-item" href="#settings">
            Settings
          </MenuLinkItem>
        </MenuContent>
      </Menu>
      <Menu>
        {/* 40 items, taller than a phone screen, so the menu has to scroll. */}
        <MenuTrigger data-testid="menu-long-trigger">Long menu</MenuTrigger>
        <MenuContent>
          {cities.map((city) => (
            <MenuItem key={city}>{city}</MenuItem>
          ))}
        </MenuContent>
      </Menu>
      <Drawer>
        <DrawerTrigger data-testid="drawer-trigger">Open drawer</DrawerTrigger>
        <DrawerContent>
          <DrawerTitle>Terms</DrawerTitle>
          <DrawerDescription>Scroll to read them all.</DrawerDescription>
          {/* 40 paragraphs, taller than a phone screen, so the drawer has to scroll its own content. */}
          {Array.from({ length: 40 }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a fixed, static list
            <p key={i}>Paragraph {i + 1} of the terms.</p>
          ))}
        </DrawerContent>
      </Drawer>
      <div data-testid="line-chart" style={{ width: "100%" }}>
        <LineChart
          data={sales}
          index="week"
          series={[
            { key: "online", label: "Online", area: true },
            { key: "stores", label: "Stores" },
          ]}
          label="Sales by week"
          format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
          locale="en-US"
        />
      </div>
      <div data-testid="bar-chart" style={{ width: "100%" }}>
        <BarChart
          data={subscribers}
          index="month"
          series={[
            { key: "net", label: "Net" },
            { key: "paid", label: "Paid" },
          ]}
          label="Subscribers by month"
          locale="en-US"
        />
      </div>
      <div data-testid="bar-chart-three-series" style={{ width: "100%" }}>
        <BarChart
          data={takings}
          index="month"
          series={[
            { key: "online", label: "Online" },
            { key: "shop", label: "Shop" },
            { key: "refunds", label: "Refunds" },
          ]}
          label="Takings by month"
          locale="en-US"
        />
      </div>
      <div data-testid="bar-chart-long-labels" style={{ width: "100%" }}>
        <BarChart
          data={weeks}
          index="week"
          series={[{ key: "visits", label: "Visits" }]}
          label="Visits by week"
          locale="en-US"
        />
      </div>
      <div data-testid="bar-chart-days" style={{ width: "100%" }}>
        <BarChart
          data={days}
          index="day"
          series={[{ key: "orders", label: "Orders" }]}
          label="Orders by day"
          locale="en-US"
        />
      </div>
      <div data-testid="bar-chart-horizontal" style={{ width: "100%" }}>
        <BarChart
          data={products}
          index="product"
          series={[{ key: "sold", label: "Sold" }]}
          orientation="horizontal"
          label="Best sellers"
          locale="en-US"
        />
      </div>
      <div data-testid="donut-chart" style={{ width: "100%" }}>
        <DonutChart
          data={[
            { source: "Search", visits: 4200 },
            { source: "Direct", visits: 2600 },
            { source: "Social", visits: 1500 },
            { source: "Email", visits: 700 },
          ]}
          index="source"
          series={{ key: "visits", label: "Visits" }}
          label="Traffic sources"
          locale="en-US"
        />
      </div>
      {/* In any font, the first name is wider than a phone, the second fits beside the ring, and the total and its label are wider than the ring's hole. */}
      <div data-testid="donut-chart-long" style={{ width: "100%" }}>
        <DonutChart
          data={[
            { file: longUrl, bytes: 8245678901 },
            { file: "Spreadsheets", bytes: 4100200300 },
          ]}
          index="file"
          series={{ key: "bytes", label: "Bytes" }}
          label="Storage"
          totalLabel="Bytes stored for every project this year"
          locale="en-US"
        />
      </div>
      {/* German, for its long words and the space before its signs. In any font, the missing value's text is much wider than a name, and one of its words is wider than 5.5rem. */}
      <div data-testid="donut-chart-missing" style={{ width: "100%" }}>
        <DonutChart
          data={[
            { product: "Downloads", sales: 4200 },
            { product: "Lizenzen", sales: null },
            { product: "Retouren", sales: -700 },
          ]}
          index="product"
          series={{ key: "sales", label: "Umsatz" }}
          label="Umsatz nach Produkt"
          noValueLabel="Im Erhebungszeitraum nicht gemessen"
          format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
          locale="de-DE"
        />
      </div>
      <div data-testid="donut-chart-empty" style={{ width: "100%" }}>
        <DonutChart
          data={[] as { product: string; sales: number }[]}
          index="product"
          series={{ key: "sales", label: "Sales" }}
          label="Sales by product"
          emptyLabel={`No sales yet. Import the first ones from ${longUrl}`}
        />
      </div>
      {/* The first value stands alone, so it is a point; the last is the highest, so its dot is in the corner. */}
      <p>
        Revenue <Sparkline data-testid="sparkline" data={[12, null, 14, 18, 16, 21, 26]} /> $48,920
      </p>
      <div data-testid="bar-chart-horizontal-losses" style={{ width: "100%" }}>
        <BarChart
          data={profits}
          index="product"
          series={[
            { key: "profit", label: "This year" },
            { key: "before", label: "Last year" },
          ]}
          orientation="horizontal"
          label="Profit by product"
          locale="en-US"
        />
      </div>
      {/* A pointer press on a toast's action must leave this open, with focus where it was. */}
      <Dialog modal={false}>
        <DialogTrigger data-testid="non-modal-dialog-trigger">Share link</DialogTrigger>
        <DialogContent data-testid="non-modal-dialog">
          <DialogTitle>Share this page</DialogTitle>
          <Button
            data-testid="non-modal-dialog-toast"
            onClick={() =>
              toast("Link copied", { timeout: 0, action: { label: "Undo", onClick() {} } })
            }
          >
            Copy link
          </Button>
        </DialogContent>
      </Dialog>
      <Toaster />
      <Dialog defaultOpen>
        <DialogContent data-testid="dialog">
          <DialogHeader>
            <DialogTitle data-testid="dialog-title">Edit profile</DialogTitle>
            <DialogDescription data-testid="dialog-description">
              Changes are saved when you close this.
            </DialogDescription>
          </DialogHeader>
          {/* Popups opened from inside the dialog: the prebuilt check pins that they paint above it. */}
          <Select items={[{ value: "apple", label: "Apple" }]}>
            <SelectTrigger data-testid="dialog-select" aria-label="Dialog fruit">
              <SelectValue placeholder="Pick a fruit" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="apple">Apple</SelectItem>
            </SelectContent>
          </Select>
          <Combobox items={["Apple"]}>
            <ComboboxInput
              data-testid="dialog-combobox"
              aria-label="Dialog fruit search"
              placeholder="Search fruit"
            />
            <ComboboxContent>
              <ComboboxList>
                {(item: string) => (
                  <ComboboxItem key={item} value={item}>
                    {item}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
          <Popover>
            <PopoverTrigger data-testid="dialog-popover">Invite</PopoverTrigger>
            <PopoverContent>
              <PopoverTitle>Invite people</PopoverTitle>
              <PopoverDescription>They get an email.</PopoverDescription>
            </PopoverContent>
          </Popover>
          <Menu>
            <MenuTrigger data-testid="dialog-menu">Actions</MenuTrigger>
            <MenuContent>
              <MenuItem>Rename</MenuItem>
            </MenuContent>
          </Menu>
          <Button data-testid="dialog-toast" onClick={() => toast("Saved")}>
            Show toast
          </Button>
          <Tooltip>
            <TooltipTrigger data-testid="dialog-tooltip" delay={0}>
              Tip
            </TooltipTrigger>
            <TooltipContent>A short tip</TooltipContent>
          </Tooltip>
          <AlertDialog>
            <AlertDialogTrigger data-testid="dialog-alert-dialog">
              Discard changes
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Discard changes?</AlertDialogTitle>
                <AlertDialogDescription>Your edits are lost.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogClose>Keep editing</AlertDialogClose>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </DialogContent>
      </Dialog>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
