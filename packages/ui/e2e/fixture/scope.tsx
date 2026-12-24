// One of everything, in the states that draw the most: scope.spec.ts looks for an element with a
// class of ours that nothing marks as ours, and contrast.spec.ts for text that can't be read. The
// page's own elements have no classes.
import * as ui from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const picture =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'/%3E";

function Core() {
  return (
    <>
      <ui.Accordion defaultValue={["returns"]}>
        <ui.AccordionItem value="returns">
          <ui.AccordionTrigger>Returns</ui.AccordionTrigger>
          <ui.AccordionContent>Within 30 days.</ui.AccordionContent>
        </ui.AccordionItem>
      </ui.Accordion>
      <ui.Alert variant="success">
        <ui.AlertTitle>Payment received</ui.AlertTitle>
        <ui.AlertDescription>We emailed you a receipt.</ui.AlertDescription>
      </ui.Alert>
      <ui.AvatarGroup>
        <ui.Avatar>
          <ui.AvatarImage src={picture} alt="Ana Silva" />
        </ui.Avatar>
        <ui.Avatar>
          <ui.AvatarFallback>AS</ui.AvatarFallback>
        </ui.Avatar>
      </ui.AvatarGroup>
      <ui.Badge>New</ui.Badge>
      <ui.Breadcrumbs>
        <ui.BreadcrumbsList>
          <ui.BreadcrumbsItem>
            <ui.BreadcrumbsLink href="#home">Home</ui.BreadcrumbsLink>
          </ui.BreadcrumbsItem>
          <ui.BreadcrumbsSeparator />
          <ui.BreadcrumbsItem>
            <ui.BreadcrumbsEllipsis />
          </ui.BreadcrumbsItem>
          <ui.BreadcrumbsSeparator />
          <ui.BreadcrumbsItem>
            <ui.BreadcrumbsPage>Invoices</ui.BreadcrumbsPage>
          </ui.BreadcrumbsItem>
        </ui.BreadcrumbsList>
      </ui.Breadcrumbs>
      <ui.Button>Save</ui.Button>
      <ui.Button loading>Saving</ui.Button>
      <a href="#docs" className={ui.buttonVariants({ variant: "outline" })}>
        Docs
      </a>
      <button type="button" className={ui.toggleVariants({ variant: "outline" })}>
        Italic
      </button>
      <ui.Card>
        <ui.CardHeader>
          <ui.CardTitle>Plan</ui.CardTitle>
          <ui.CardDescription>For small teams.</ui.CardDescription>
          <ui.CardAction>Edit</ui.CardAction>
        </ui.CardHeader>
        <ui.CardContent>Five seats</ui.CardContent>
        <ui.CardFooter>Renews in May</ui.CardFooter>
      </ui.Card>
      <ui.Collapsible defaultOpen>
        <ui.CollapsibleTrigger>Show items</ui.CollapsibleTrigger>
        <ui.CollapsibleContent>Two shirts</ui.CollapsibleContent>
      </ui.Collapsible>
      <ui.Kbd>Ctrl</ui.Kbd>
      <ui.Pagination>
        <ui.PaginationList>
          <ui.PaginationItem>
            <ui.PaginationPrevious href="#1" />
          </ui.PaginationItem>
          <ui.PaginationItem>
            <ui.PaginationLink href="#2" current>
              2
            </ui.PaginationLink>
          </ui.PaginationItem>
          <ui.PaginationItem>
            <ui.PaginationEllipsis />
          </ui.PaginationItem>
          <ui.PaginationItem>
            <ui.PaginationNext href="#3" />
          </ui.PaginationItem>
        </ui.PaginationList>
      </ui.Pagination>
      <ui.Progress value={60}>
        <ui.ProgressLabel>Upload</ui.ProgressLabel>
        <ui.ProgressValue />
      </ui.Progress>
      <ui.ScrollArea style={{ width: 100, height: 40 }}>
        <div style={{ width: 200, height: 200 }}>Terms</div>
      </ui.ScrollArea>
      <ui.Separator />
      <ui.Skeleton style={{ height: 16 }} />
      <ui.Spinner />
      <ui.Table>
        <ui.TableCaption>Orders</ui.TableCaption>
        <ui.TableHeader>
          <ui.TableRow>
            <ui.TableHead sort="ascending">
              <ui.TableSortButton>Order</ui.TableSortButton>
            </ui.TableHead>
          </ui.TableRow>
        </ui.TableHeader>
        <ui.TableBody>
          <ui.TableRow>
            <ui.TableCell>#1042</ui.TableCell>
          </ui.TableRow>
        </ui.TableBody>
        <ui.TableFooter>
          <ui.TableRow>
            <ui.TableCell>One order</ui.TableCell>
          </ui.TableRow>
        </ui.TableFooter>
      </ui.Table>
      <ui.DirectionProvider direction="ltr">
        <ui.Tabs defaultValue="account">
          <ui.TabsList aria-label="Settings">
            <ui.TabsTrigger value="account">Account</ui.TabsTrigger>
            <ui.TabsTrigger value="billing">Billing</ui.TabsTrigger>
          </ui.TabsList>
          <ui.TabsContent value="account">Your account.</ui.TabsContent>
        </ui.Tabs>
      </ui.DirectionProvider>
    </>
  );
}

function Controls() {
  return (
    <>
      <ui.Fieldset>
        <ui.FieldsetLegend>Contact</ui.FieldsetLegend>
        <ui.Field invalid>
          <ui.FieldLabel>Email</ui.FieldLabel>
          <ui.Input />
          <ui.FieldDescription>For receipts.</ui.FieldDescription>
          <ui.FieldError>Enter an email address.</ui.FieldError>
        </ui.Field>
        <ui.Field>
          <ui.FieldItem>
            <ui.FieldLabel>
              <ui.Checkbox defaultChecked /> Weekly summary
            </ui.FieldLabel>
          </ui.FieldItem>
        </ui.Field>
      </ui.Fieldset>
      <ui.Form>
        <ui.Button type="submit">Send</ui.Button>
      </ui.Form>
      <ui.Label htmlFor="message">Message</ui.Label>
      <ui.Textarea id="message" autoGrow />
      <ui.CheckboxGroup aria-label="Files">
        <ui.Checkbox aria-label="All files" indeterminate />
      </ui.CheckboxGroup>
      <ui.RadioGroup aria-label="Plan" defaultValue="pro">
        <ui.RadioGroupItem aria-label="Pro" value="pro" />
      </ui.RadioGroup>
      <ui.Switch aria-label="Wi-Fi" defaultChecked />
      <ui.Slider defaultValue={[20, 80]} thumbLabels={["From", "To"]}>
        <ui.SliderLabel>Price</ui.SliderLabel>
        <ui.SliderValue />
      </ui.Slider>
      <ui.NumberField aria-label="Guests" defaultValue={2} />
      <ui.ToggleGroup aria-label="Align" defaultValue={["start"]}>
        <ui.Toggle value="start">Start</ui.Toggle>
        <ui.Toggle value="end">End</ui.Toggle>
      </ui.ToggleGroup>
    </>
  );
}

/** Every colour that text of ours comes in. */
function Colours() {
  return (
    <>
      {(["secondary", "outline", "ghost", "destructive", "link"] as const).map((variant) => (
        <ui.Button key={variant} variant={variant}>
          {variant}
        </ui.Button>
      ))}
      {(["secondary", "outline", "info", "success", "warning", "error"] as const).map((variant) => (
        <ui.Badge key={variant} variant={variant}>
          {variant}
        </ui.Badge>
      ))}
      <ui.Input aria-label="Name" placeholder="Ana Silva" />
      <ui.Select>
        <ui.SelectTrigger aria-label="Size">
          <ui.SelectValue placeholder="Pick a size" />
        </ui.SelectTrigger>
      </ui.Select>
    </>
  );
}

const missing = [
  { day: "Mon", sold: 40, returned: -4 },
  { day: "Tue", sold: null, returned: -6 },
  { day: "Wed", sold: 55, returned: null },
];
const series = [
  { key: "sold", label: "Sold" },
  { key: "returned", label: "Returned" },
] as const;

function Charts() {
  return (
    <>
      <ui.LineChart
        data={missing}
        index="day"
        series={[{ ...series[0], area: true }, series[1]]}
        label="Line"
        description="Sales fell on Tuesday."
      />
      <ui.LineChart data={[]} index="day" series={series} label="Empty line" />
      <ui.BarChart
        data={missing}
        index="day"
        series={series}
        label="Bar"
        description="Sales fell on Tuesday."
      />
      <ui.BarChart
        data={missing}
        index="day"
        series={series}
        label="Rows"
        description="Sales fell on Tuesday."
        orientation="horizontal"
      />
      <ui.DonutChart
        data={[...missing, { day: "Thu", sold: 12 }]}
        index="day"
        series={series[0]}
        label="Donut"
        description="Wednesday sold the most."
        maxSegments={2}
      />
      <ui.DonutChart data={[]} index="day" series={series[0]} label="Empty donut" />
      <ui.Sparkline data={[12, null, 14, 18]} area />
    </>
  );
}

/** Every popup, held open: with no handler, none can close as the next one takes the focus. */
function Popups() {
  return (
    <>
      <ui.AlertDialog open>
        <ui.AlertDialogTrigger>Delete</ui.AlertDialogTrigger>
        <ui.AlertDialogContent>
          <ui.AlertDialogHeader>
            <ui.AlertDialogTitle>Delete the file?</ui.AlertDialogTitle>
            <ui.AlertDialogDescription>You can't undo this.</ui.AlertDialogDescription>
          </ui.AlertDialogHeader>
          <ui.AlertDialogFooter>
            <ui.AlertDialogClose>Keep it</ui.AlertDialogClose>
          </ui.AlertDialogFooter>
        </ui.AlertDialogContent>
      </ui.AlertDialog>
      <ui.Dialog open>
        <ui.DialogTrigger>Edit</ui.DialogTrigger>
        <ui.DialogContent>
          <ui.DialogHeader>
            <ui.DialogTitle>Edit profile</ui.DialogTitle>
            <ui.DialogDescription>Everyone can see it.</ui.DialogDescription>
          </ui.DialogHeader>
          <ui.DialogFooter>
            <ui.DialogClose>Done</ui.DialogClose>
          </ui.DialogFooter>
        </ui.DialogContent>
      </ui.Dialog>
      <ui.Drawer open>
        <ui.DrawerTrigger>Filters</ui.DrawerTrigger>
        <ui.DrawerContent>
          <ui.DrawerHeader>
            <ui.DrawerTitle>Filters</ui.DrawerTitle>
            <ui.DrawerDescription>They apply at once.</ui.DrawerDescription>
          </ui.DrawerHeader>
          <ui.DrawerFooter>
            <ui.DrawerClose>Done</ui.DrawerClose>
          </ui.DrawerFooter>
        </ui.DrawerContent>
      </ui.Drawer>
      <ui.Menu open>
        <ui.MenuTrigger>Options</ui.MenuTrigger>
        <ui.MenuContent>
          <ui.MenuItem>
            Edit <ui.MenuShortcut>⌘E</ui.MenuShortcut>
          </ui.MenuItem>
          <ui.MenuLinkItem href="#settings">Settings</ui.MenuLinkItem>
          <ui.MenuItem variant="destructive">Delete</ui.MenuItem>
          <ui.MenuSeparator />
          <ui.MenuGroup>
            <ui.MenuGroupLabel>Show</ui.MenuGroupLabel>
            <ui.MenuCheckboxItem defaultChecked>Grid</ui.MenuCheckboxItem>
          </ui.MenuGroup>
          <ui.MenuRadioGroup defaultValue="name">
            <ui.MenuRadioItem value="name">Name</ui.MenuRadioItem>
          </ui.MenuRadioGroup>
          <ui.MenuSub open>
            <ui.MenuSubTrigger>Send to</ui.MenuSubTrigger>
            <ui.MenuContent>
              <ui.MenuItem>Email</ui.MenuItem>
            </ui.MenuContent>
          </ui.MenuSub>
        </ui.MenuContent>
      </ui.Menu>
      <ui.ContextMenu open>
        <ui.ContextMenuTrigger>Report.pdf</ui.ContextMenuTrigger>
        <ui.ContextMenuContent>
          <ui.MenuItem>Rename</ui.MenuItem>
        </ui.ContextMenuContent>
      </ui.ContextMenu>
      <ui.Popover open>
        <ui.PopoverTrigger>Invite</ui.PopoverTrigger>
        <ui.PopoverContent>
          <ui.PopoverTitle>Invite people</ui.PopoverTitle>
          <ui.PopoverDescription>They get an email.</ui.PopoverDescription>
          <ui.PopoverClose>Done</ui.PopoverClose>
        </ui.PopoverContent>
      </ui.Popover>
      <ui.PreviewCard open>
        <ui.PreviewCardTrigger href="#ana">Ana Silva</ui.PreviewCardTrigger>
        <ui.PreviewCardContent>Designer in Lisbon</ui.PreviewCardContent>
      </ui.PreviewCard>
      <ui.Select open defaultValue="apple" items={[{ value: "apple", label: "Apple" }]}>
        <ui.SelectFieldLabel>Fruit</ui.SelectFieldLabel>
        <ui.SelectTrigger>
          <ui.SelectValue />
        </ui.SelectTrigger>
        <ui.SelectContent>
          <ui.SelectGroup>
            <ui.SelectGroupLabel>Fruits</ui.SelectGroupLabel>
            <ui.SelectItem value="apple">Apple</ui.SelectItem>
          </ui.SelectGroup>
          <ui.SelectSeparator />
        </ui.SelectContent>
      </ui.Select>
      <ui.Combobox open defaultValue="Lisbon" items={["Lisbon"]}>
        <ui.ComboboxInput aria-label="City" showClear />
        <ui.ComboboxContent>
          <ui.ComboboxEmpty>No city found.</ui.ComboboxEmpty>
          <ui.ComboboxList>
            <ui.ComboboxGroup>
              <ui.ComboboxGroupLabel>Portugal</ui.ComboboxGroupLabel>
              <ui.ComboboxItem value="Lisbon">Lisbon</ui.ComboboxItem>
            </ui.ComboboxGroup>
            <ui.ComboboxSeparator />
          </ui.ComboboxList>
        </ui.ComboboxContent>
      </ui.Combobox>
      <ui.TooltipProvider>
        <ui.Tooltip open>
          <ui.TooltipTrigger>Bold</ui.TooltipTrigger>
          <ui.TooltipContent>Ctrl B</ui.TooltipContent>
        </ui.Tooltip>
      </ui.TooltipProvider>
    </>
  );
}

function openPopups() {
  ui.toast.success("Saved", { timeout: 0, action: { label: "Undo", onClick() {} } });
  ui.toast("Two files left", { timeout: 0, description: "They upload next." });
  ui.toast.promise(new Promise(() => {}), { loading: "Uploading", success: "", error: "" });
}

function App() {
  const [popups, setPopups] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setPopups(true);
          openPopups();
        }}
      >
        Open every popup
      </button>
      <section style={{ position: "relative", isolation: "isolate" }}>
        <ui.Aurora />
        <ui.GradientText>Ship it</ui.GradientText>
      </section>
      <Core />
      <Controls />
      <Colours />
      <Charts />
      <ui.Toaster />
      {popups ? <Popups /> : null}
    </>
  );
}

// For the spec: every component there is, so that a new one can't be left out of this page.
Object.assign(window, { components: Object.keys(ui).filter((name) => /^[A-Z]/.test(name)) });

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
