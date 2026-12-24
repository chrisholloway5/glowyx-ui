// Groups with every kind of part, in a box whose width button-group.spec.ts changes.
import {
  Button,
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  Input,
  NumberField,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const contents = { display: "contents" };

const PopoverButton = ({ name }: { name: string }) => (
  <Popover>
    <PopoverTrigger render={<Button variant="outline" />}>{name}</PopoverTrigger>
    <PopoverContent aria-label={name}>More</PopoverContent>
  </Popover>
);

function App() {
  return (
    <div
      data-testid="box"
      style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 24 }}
    >
      <ButtonGroup aria-label="Plain">
        {null}
        <Button variant="outline">One</Button>
        {false}
        <Button variant="outline">Two</Button>
        <Button variant="outline" disabled>
          Three
        </Button>
        {null}
      </ButtonGroup>
      <ButtonGroup aria-label="Wrapped">
        <span style={contents}>
          <Button variant="outline">One</Button>
          <Button variant="outline">Two</Button>
        </span>
        <span style={contents}>
          <Button variant="outline">Three</Button>
          <Button variant="outline">Four</Button>
        </span>
      </ButtonGroup>
      <ButtonGroup aria-label="Popups">
        <PopoverButton name="One" />
        <PopoverButton name="Two" />
        <PopoverButton name="Three" />
      </ButtonGroup>
      <ButtonGroup aria-label="Single">
        <Button variant="outline">One</Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Filled">
        <Button>One</Button>
        <ButtonGroupSeparator />
        <Button>Two</Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Field">
        <ButtonGroupText>Search</ButtonGroupText>
        <Input aria-label="Words" />
        <Button variant="outline">Go</Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Select">
        <Select name="unit" defaultValue="kg" items={{ kg: "Kilograms", lb: "Pounds" }}>
          <SelectTrigger aria-label="Unit">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="kg">Kilograms</SelectItem>
            <SelectItem value="lb">Pounds</SelectItem>
          </SelectContent>
        </Select>
        <NumberField aria-label="Weight" name="weight" defaultValue={1} />
      </ButtonGroup>
      <ButtonGroup aria-label="Down" orientation="vertical">
        <Button variant="outline">One</Button>
        <Button variant="outline">Number two</Button>
        <Button variant="outline">Three</Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Scrolling" collapse="scroll">
        <Button variant="outline">The first</Button>
        <Button variant="outline">The second</Button>
        <Button variant="outline">The third</Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Apart" attached={false}>
        <ButtonGroup aria-label="Inner">
          <Button variant="outline">One</Button>
          <Button variant="outline">Two</Button>
        </ButtonGroup>
        <Button variant="outline">Three</Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Nested">
        <ButtonGroup aria-label="Nested first">
          <Button variant="outline">One</Button>
          <Button variant="outline">Two</Button>
        </ButtonGroup>
        <ButtonGroup aria-label="Nested down" orientation="vertical">
          <Button variant="outline">Three</Button>
          <Button variant="outline">Four</Button>
        </ButtonGroup>
        <Button variant="outline">Five</Button>
      </ButtonGroup>
      <div style={{ display: "flex" }}>
        <ButtonGroup aria-label="Pulled">
          <Button variant="outline" style={{ marginInlineEnd: -4 }}>
            One
          </Button>
          <Button variant="outline">Two</Button>
        </ButtonGroup>
      </div>
      <ButtonGroup aria-label="Short field">
        <Input aria-label="Pieces" className="flex-none" style={{ width: 64 }} />
        <Button variant="outline">Add</Button>
      </ButtonGroup>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
