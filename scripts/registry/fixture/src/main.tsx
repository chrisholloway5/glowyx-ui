// Imports every installed item so the production build compiles all of them.
import { forwardRef, StrictMode, useRef } from "react";
import { createRoot } from "react-dom/client";
import { AnalyticsDashboard } from "@/components/analytics-dashboard/analytics-dashboard";
import { useAttach } from "@/hooks/use-attach";
import { useFormReset } from "@/hooks/use-form-reset";
import { useFormatLocale } from "@/hooks/use-format-locale";
import { useFrame } from "@/hooks/use-frame";
import { useInView } from "@/hooks/use-in-view";
import { usePageVisible } from "@/hooks/use-page-visible";
import { type PartProps, usePart } from "@/hooks/use-part";
import { type PointerFrame, usePointerFollow } from "@/hooks/use-pointer-follow";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { useReveal } from "@/hooks/use-reveal";
import { useRevealInvalid } from "@/hooks/use-reveal-invalid";
import { pausedValue, useRunning, useSpeed } from "@/hooks/use-running";
import { paginationRange } from "@/lib/pagination-range";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/ui/alert";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/ui/alert-dialog";
import { Aurora } from "@/ui/aurora";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "@/ui/avatar";
import { Badge } from "@/ui/badge";
import { BarChart } from "@/ui/bar-chart";
import {
  Breadcrumbs,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsPage,
  BreadcrumbsSeparator,
} from "@/ui/breadcrumbs";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { ChartSwatch } from "@/ui/chart-parts";
import { Checkbox, CheckboxGroup } from "@/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/ui/collapsible";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/ui/combobox";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "@/ui/context-menu";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/ui/dialog";
import { DonutChart } from "@/ui/donut-chart";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerTitle,
  DrawerTrigger,
} from "@/ui/drawer";
import { Field, FieldDescription, FieldLabel } from "@/ui/field";
import { Form } from "@/ui/form";
import { GradientText } from "@/ui/gradient-text";
import { Input } from "@/ui/input";
import { Kbd } from "@/ui/kbd";
import { Label } from "@/ui/label";
import { LineChart } from "@/ui/line-chart";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuLinkItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubTrigger,
  MenuTrigger,
} from "@/ui/menu";
import { NumberField } from "@/ui/number-field";
import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "@/ui/pagination";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@/ui/popover";
import { PreviewCard, PreviewCardContent, PreviewCardTrigger } from "@/ui/preview-card";
import { Progress, ProgressLabel, ProgressValue } from "@/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/ui/radio-group";
import { ScrollArea } from "@/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectFieldLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/ui/select";
import { Separator } from "@/ui/separator";
import { Skeleton } from "@/ui/skeleton";
import { Slider, SliderLabel, SliderValue } from "@/ui/slider";
import { Sparkline } from "@/ui/sparkline";
import { Spinner } from "@/ui/spinner";
import { Switch } from "@/ui/switch";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
} from "@/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { Textarea } from "@/ui/textarea";
import { Toaster, toast } from "@/ui/toast";
import { Toggle } from "@/ui/toggle";
import { ToggleGroup } from "@/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/ui/tooltip";
import "./index.css";

const Note = forwardRef<HTMLElement, PartProps<"p">>(function Note(props, ref) {
  return usePart("p", "note", "text-muted-foreground text-sm", props, ref);
});

function Followed() {
  const ref = useRef<HTMLElement>(null);
  usePointerFollow(ref, ({ x, y, presence }: PointerFrame) => {
    ref.current?.style.setProperty("--light", `${x}px ${y}px / ${presence}`);
  });
  return (
    <Note ref={ref} className="relative">
      Near
    </Note>
  );
}

function ChartLocale() {
  return (
    <Note>
      {String(useFormatLocale(undefined))}
      <ChartSwatch swatch="line" index={0} color="var(--chart-1)" />
    </Note>
  );
}

/** Marks an element while it is watched. */
function mark(element: HTMLElement) {
  element.setAttribute("data-watched", "");
  return () => element.removeAttribute("data-watched");
}

function showDelta(delta: number) {
  document.documentElement.style.setProperty("--delta", `${delta}s`);
}

function Moving() {
  const ref = useRef<HTMLElement>(null);
  const { rate, stopped } = useSpeed(2);
  const running = useRunning(ref, stopped);
  useAttach(ref, mark);
  useFrame(showDelta, running);
  return (
    <Note ref={ref} data-paused={pausedValue(stopped, running)}>
      {rate}
    </Note>
  );
}

function Revealed() {
  const ref = useRef<HTMLElement>(null);
  const [state, settle] = useReveal(ref);
  return (
    <Note ref={ref} data-reveal={state === "auto" ? undefined : state} onAnimationEnd={settle}>
      Light
    </Note>
  );
}

function App() {
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const inView = useInView({ current: null });
  const { key, ref } = useFormReset<HTMLDivElement>();
  const body = useRevealInvalid<HTMLDivElement>();
  return (
    <main className="relative isolate p-8">
      <div key={key} ref={ref} />
      <div ref={body} />
      <Aurora />
      <Card>
        <CardHeader>
          <CardTitle render={<h1 />}>
            <GradientText>Glowyx</GradientText>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Input aria-label="Name" />
          <Label htmlFor="nickname">Nickname</Label>
          <Input id="nickname" />
          <Field>
            <FieldLabel>Email</FieldLabel>
            <Input type="email" />
            <FieldDescription>We send receipts here.</FieldDescription>
          </Field>
          <Form aria-label="Message">
            <Field name="message">
              <FieldLabel>Message</FieldLabel>
              <Textarea />
            </Field>
          </Form>
          <Label>
            <Checkbox /> Subscribe
          </Label>
          <CheckboxGroup aria-label="Toppings" allValues={["ham"]}>
            <Checkbox aria-label="All toppings" parent />
            <Checkbox aria-label="Ham" value="ham" />
          </CheckboxGroup>
          <RadioGroup aria-label="Plan" defaultValue="pro">
            <Label>
              <RadioGroupItem value="starter" /> Starter
            </Label>
            <Label>
              <RadioGroupItem value="pro" /> Pro
            </Label>
          </RadioGroup>
          <Label>
            <Switch /> Airplane mode
          </Label>
          <Slider defaultValue={40}>
            <SliderLabel>Volume</SliderLabel>
            <SliderValue />
          </Slider>
          <Select items={[{ value: "apple", label: "Apple" }]}>
            <SelectFieldLabel>Fruit</SelectFieldLabel>
            <SelectTrigger size="sm">
              <SelectValue placeholder="Pick a fruit" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="apple">Apple</SelectItem>
            </SelectContent>
          </Select>
          <Combobox items={["Apple"]}>
            <ComboboxInput aria-label="Fruit" showClear />
            <ComboboxContent>
              <ComboboxEmpty>No fruit found.</ComboboxEmpty>
              <ComboboxList>
                {(item: string) => (
                  <ComboboxItem key={item} value={item}>
                    {item}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
          <NumberField aria-label="Guests" defaultValue={2} />
          <Toggle size="icon" aria-label="Bold">
            B
          </Toggle>
          <ToggleGroup aria-label="Align" variant="outline">
            <Toggle value="left">Left</Toggle>
            <Toggle value="right">Right</Toggle>
          </ToggleGroup>
          <Alert variant="success">
            <AlertTitle>Saved</AlertTitle>
            <AlertDescription>Your changes are live.</AlertDescription>
          </Alert>
          <AvatarGroup>
            <Avatar>
              <AvatarImage alt="Ada Lovelace" />
              <AvatarFallback>AL</AvatarFallback>
            </Avatar>
          </AvatarGroup>
          <Badge variant="success">Paid</Badge>
          <Kbd>Ctrl</Kbd>
          <Separator />
          <Progress value={60}>
            <ProgressLabel>Uploading</ProgressLabel>
            <ProgressValue />
          </Progress>
          <Progress value={null} aria-label="Preparing" />
          <Spinner />
          <Skeleton className="h-4 w-32" />
          <Table>
            <TableCaption>Orders</TableCaption>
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
          <Dialog>
            <DialogTrigger render={<Button />}>Open</DialogTrigger>
            <DialogContent>
              <DialogTitle>Hello</DialogTitle>
            </DialogContent>
          </Dialog>
          <AlertDialog>
            <AlertDialogTrigger render={<Button />}>Delete</AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogTitle>Delete this?</AlertDialogTitle>
              <AlertDialogDescription>It can't be undone.</AlertDialogDescription>
              <AlertDialogFooter>
                <AlertDialogClose render={<Button />}>Cancel</AlertDialogClose>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Drawer side="left">
            <DrawerTrigger render={<Button />}>Filters</DrawerTrigger>
            <DrawerContent>
              <DrawerTitle>Filters</DrawerTitle>
              <DrawerDescription>Narrow the list.</DrawerDescription>
              <DrawerFooter>
                <DrawerClose render={<Button />}>Apply</DrawerClose>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>
          <Popover>
            <PopoverTrigger render={<Button />}>Invite</PopoverTrigger>
            <PopoverContent>
              <PopoverTitle>Invite people</PopoverTitle>
              <PopoverDescription>They get an email.</PopoverDescription>
              <PopoverClose render={<Button />}>Send invite</PopoverClose>
            </PopoverContent>
          </Popover>
          <Tooltip>
            <TooltipTrigger render={<Button />}>Hint</TooltipTrigger>
            <TooltipContent>A short hint</TooltipContent>
          </Tooltip>
          <PreviewCard>
            <PreviewCardTrigger href="https://base-ui.com">Base UI</PreviewCardTrigger>
            <PreviewCardContent>Unstyled, accessible components.</PreviewCardContent>
          </PreviewCard>
          <Menu>
            <MenuTrigger render={<Button />}>Options</MenuTrigger>
            <MenuContent>
              <MenuItem>
                Edit <MenuShortcut>⌘E</MenuShortcut>
              </MenuItem>
              <MenuLinkItem href="/settings">Settings</MenuLinkItem>
              <MenuSeparator />
              <MenuGroup>
                <MenuGroupLabel>Show</MenuGroupLabel>
                <MenuCheckboxItem>Grid</MenuCheckboxItem>
              </MenuGroup>
              <MenuRadioGroup defaultValue="name">
                <MenuRadioItem value="name">Name</MenuRadioItem>
              </MenuRadioGroup>
              <MenuSub>
                <MenuSubTrigger>Send to</MenuSubTrigger>
                <MenuContent>
                  <MenuItem>Email</MenuItem>
                </MenuContent>
              </MenuSub>
              <MenuItem variant="destructive">Delete</MenuItem>
            </MenuContent>
          </Menu>
          <ContextMenu>
            <ContextMenuTrigger>Right-click here</ContextMenuTrigger>
            <ContextMenuContent>
              <MenuItem>Rename</MenuItem>
            </ContextMenuContent>
          </ContextMenu>
          <Tabs defaultValue="one">
            <TabsList aria-label="Sections">
              <TabsTrigger value="one">One</TabsTrigger>
              <TabsTrigger value="two">Two</TabsTrigger>
            </TabsList>
            <TabsContent value="one">First panel</TabsContent>
            <TabsContent value="two">Second panel</TabsContent>
          </Tabs>
          <Accordion>
            <AccordionItem value="returns">
              <AccordionTrigger>Returns</AccordionTrigger>
              <AccordionContent>Returns are free for 30 days.</AccordionContent>
            </AccordionItem>
          </Accordion>
          <Collapsible>
            <CollapsibleTrigger render={<Button variant="ghost" size="sm" />}>
              Show items
            </CollapsibleTrigger>
            <CollapsibleContent>Notebook, pen set and desk lamp.</CollapsibleContent>
          </Collapsible>
          <Breadcrumbs>
            <BreadcrumbsList>
              <BreadcrumbsItem>
                <BreadcrumbsLink href="/">Home</BreadcrumbsLink>
              </BreadcrumbsItem>
              <BreadcrumbsSeparator />
              <BreadcrumbsItem>
                <BreadcrumbsPage>Settings</BreadcrumbsPage>
              </BreadcrumbsItem>
            </BreadcrumbsList>
          </Breadcrumbs>
          <Pagination>
            <PaginationList>
              <PaginationItem>
                <PaginationPrevious href="?page=4" />
              </PaginationItem>
              {paginationRange({ page: 5, pageCount: 10 }).map((item, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: the range never reorders
                <PaginationItem key={index}>
                  {item === "ellipsis" ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink href={`?page=${item}`} current={item === 5}>
                      {item}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext href="?page=6" />
              </PaginationItem>
            </PaginationList>
          </Pagination>
          <ScrollArea className="h-16">
            <p>Release 1</p>
            <p>Release 2</p>
            <p>Release 3</p>
          </ScrollArea>
          <Button onClick={() => toast.success("Saved")}>Save</Button>
          <Note>{String(reduced && visible && inView)}</Note>
          <Followed />
          <ChartLocale />
          <Moving />
          <Revealed />
          <LineChart
            data={[
              { day: "Mon", visits: 12 },
              { day: "Tue", visits: 18 },
            ]}
            index="day"
            series={[{ key: "visits", label: "Visits" }]}
            label="Visits"
            locale="en-US"
          />
          <BarChart
            data={[
              { day: "Mon", orders: 3 },
              { day: "Tue", orders: 5 },
            ]}
            index="day"
            series={[{ key: "orders", label: "Orders" }]}
            label="Orders"
            locale="en-US"
          />
          <DonutChart
            data={[
              { source: "Search", visits: 18 },
              { source: "Direct", visits: 12 },
            ]}
            index="source"
            series={{ key: "visits", label: "Visits" }}
            label="Visits by source"
            locale="en-US"
          />
          <Sparkline data={[12, 18, 15, 21]} label="Visits, rising over four days" />
        </CardContent>
      </Card>
      <AnalyticsDashboard />
    </main>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <App />
      <Toaster />
    </StrictMode>,
  );
