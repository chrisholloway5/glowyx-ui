import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  Field,
  FieldLabel,
  Input,
  Link,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  NativeSelect,
  NativeSelectOption,
  NumberField,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  RadioGroup,
  RadioGroupItem,
  SearchField,
  Select,
  SelectContent,
  SelectItem,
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
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
  Toaster,
  Toggle,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  textClasses,
  toast,
} from "glowyx-ui";

const fruits = [
  { value: "apple", label: "Apple" },
  { value: "pear", label: "Pear" },
];

/** One of each kind of control and surface, each under its own test id. */
function Parts() {
  return (
    <div style={{ display: "grid", gap: 12, justifyItems: "start", maxWidth: 420 }}>
      <Button size="sm" data-testid="button-sm">
        Save
      </Button>
      <Button data-testid="button">Save</Button>
      <Button size="lg" data-testid="button-lg">
        Save
      </Button>
      <Button size="icon-xs" variant="ghost" aria-label="Close" data-testid="button-xs">
        ×
      </Button>
      <Button variant="outline" data-testid="button-outline">
        Back
      </Button>
      <Button variant="destructive" data-testid="button-destructive">
        Delete
      </Button>
      <Toggle data-testid="toggle">Bold</Toggle>
      <Link href="#help" data-testid="link">
        Help
      </Link>
      <Field>
        <FieldLabel data-testid="label">Name</FieldLabel>
        <Input data-testid="input" />
      </Field>
      <Input size="sm" aria-label="Small" data-testid="input-sm" />
      <Input size="lg" aria-label="Large" data-testid="input-lg" />
      <Input aria-label="Wrong" aria-invalid="true" data-testid="input-invalid" />
      <Input aria-label="Outline" variant="outline" data-testid="input-outline" />
      <Input aria-label="Soft" variant="soft" data-testid="input-soft" />
      <SearchField aria-label="Search" data-testid="search" />
      <NumberField aria-label="Guests" defaultValue={2} data-testid="number" />
      <NativeSelect aria-label="Fruit" data-testid="native-select">
        <NativeSelectOption value="apple">Apple</NativeSelectOption>
      </NativeSelect>
      <Select items={fruits} defaultValue="apple">
        <SelectTrigger aria-label="Fruit" data-testid="select">
          <SelectValue />
        </SelectTrigger>
        <SelectContent data-testid="select-popup">
          {fruits.map((fruit) => (
            <SelectItem key={fruit.value} value={fruit.value}>
              {fruit.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Combobox items={["Apple", "Pear"]}>
        <ComboboxInput aria-label="Fruit" data-testid="combobox" />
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
      <Textarea aria-label="Note" data-testid="textarea" />
      <Checkbox aria-label="Agree" data-testid="checkbox" />
      <RadioGroup aria-label="Plan" defaultValue="a">
        <RadioGroupItem value="a" aria-label="Plan A" data-testid="radio" />
      </RadioGroup>
      <Switch aria-label="Mail" data-testid="switch" />
      <Slider aria-label="Volume" defaultValue={40} data-testid="slider" />
      <Tabs defaultValue="one">
        <TabsList aria-label="View">
          <TabsTrigger value="one" data-testid="tab">
            One
          </TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
        </TabsList>
      </Tabs>
      <Badge data-testid="badge">New</Badge>
      <Card data-testid="card">
        <CardHeader>
          <CardTitle>Delivery</CardTitle>
        </CardHeader>
        <CardContent>On Thursday.</CardContent>
        <CardFooter>
          <Button size="sm">Change</Button>
        </CardFooter>
      </Card>
      <Alert data-testid="alert">
        <AlertTitle>Late</AlertTitle>
        <AlertDescription>One hour.</AlertDescription>
      </Alert>
      <Accordion>
        <AccordionItem value="one">
          <AccordionTrigger data-testid="accordion">Is it free?</AccordionTrigger>
          <AccordionContent>Yes.</AccordionContent>
        </AccordionItem>
      </Accordion>
      {(["sm", "md", "lg"] as const).map((size) => (
        <Table key={size} size={size} aria-label={`Orders ${size}`}>
          <TableHeader>
            <TableRow>
              <TableHead data-testid={`head-${size}`}>Order</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow data-testid={`row-${size}`}>
              <TableCell data-testid={`cell-${size}`}>1042</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      ))}
      <h2 data-testid="heading" className={`glowyx ${textClasses({ size: "title-md" })}`}>
        A heading
      </h2>
      <p data-testid="text" className={`glowyx ${textClasses({ size: "body-sm" })}`}>
        A paragraph of ordinary length.
      </p>
    </div>
  );
}

/** A part inside a part inside the page, with the same things in each. */
export const Nested = () => (
  <>
    <div data-testid="outer">
      <Parts />
      <div data-testid="inner">
        <Parts />
      </div>
    </div>
  </>
);

/** Whatever opens over the page. */
export const Popups = () => (
  <div style={{ display: "flex", gap: 12, padding: 200 }}>
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>Menu</MenuTrigger>
      <MenuContent data-testid="menu">
        <MenuItem data-testid="menu-item">Rename</MenuItem>
        <MenuItem>Delete</MenuItem>
      </MenuContent>
    </Menu>
    <Popover>
      <PopoverTrigger render={<Button variant="outline" />}>Popover</PopoverTrigger>
      <PopoverContent data-testid="popover">
        <PopoverTitle>Invite people</PopoverTitle>
      </PopoverContent>
    </Popover>
    <Select items={fruits} defaultValue="apple">
      <SelectTrigger aria-label="Fruit">
        <SelectValue />
      </SelectTrigger>
      <SelectContent data-testid="select-popup">
        {fruits.map((fruit) => (
          <SelectItem key={fruit.value} value={fruit.value}>
            {fruit.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
    <Tooltip>
      <TooltipTrigger delay={0} render={<Button variant="outline" />}>
        Tooltip
      </TooltipTrigger>
      <TooltipContent data-testid="tooltip">A hint</TooltipContent>
    </Tooltip>
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>Dialog</DialogTrigger>
      <DialogContent data-testid="dialog">
        <DialogHeader>
          <DialogTitle>Delete it?</DialogTitle>
        </DialogHeader>
      </DialogContent>
    </Dialog>
    <Drawer>
      <DrawerTrigger render={<Button variant="outline" />}>Drawer</DrawerTrigger>
      <DrawerContent data-testid="drawer">
        <DrawerTitle>Filters</DrawerTitle>
      </DrawerContent>
    </Drawer>
    <Button variant="outline" onClick={() => toast("Saved")}>
      Toast
    </Button>
    <Toaster />
  </div>
);
