// The popups that open beside a trigger, in the places where they have least room: floating.spec.ts
// opens each one.
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldLabel,
  Input,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
  PreviewCard,
  PreviewCardContent,
  PreviewCardTrigger,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

/** Longer than a small screen is wide, in any font. */
const longWord = "Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft";
const filters = ["Name", "Email", "City", "Country", "Phone"];

function FilterPopover({ name }: { name: string }) {
  return (
    <Popover>
      <PopoverTrigger render={<Button />}>{name}</PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>Filter customers</PopoverTitle>
        <PopoverDescription>Only the customers that match every field.</PopoverDescription>
        {filters.map((label) => (
          <Field key={label}>
            <FieldLabel>{label}</FieldLabel>
            <Input />
          </Field>
        ))}
        <PopoverClose render={<Button />}>Apply</PopoverClose>
      </PopoverContent>
    </Popover>
  );
}

function App() {
  return (
    <>
      <header style={{ position: "sticky", top: 0, display: "flex", gap: 8 }}>
        <FilterPopover name="Filter in header" />
        <PreviewCard>
          <PreviewCardTrigger href="#terms" delay={0}>
            Terms
          </PreviewCardTrigger>
          <PreviewCardContent>
            {filters.map((name) => (
              <p key={name} style={{ height: 150, margin: 0 }}>
                {name}
              </p>
            ))}
          </PreviewCardContent>
        </PreviewCard>
      </header>
      <main style={{ height: 3000, paddingTop: 16 }}>
        <Dialog>
          <DialogTrigger render={<Button />}>Open dialog</DialogTrigger>
          <DialogContent>
            <DialogTitle>Customers</DialogTitle>
            <FilterPopover name="Filter in dialog" />
          </DialogContent>
        </Dialog>
        <p>
          <Popover>
            <PopoverTrigger render={<Button />}>Note</PopoverTrigger>
            <PopoverContent>
              <PopoverTitle>Note</PopoverTitle>
              <Textarea aria-label="Note" rows={8} />
              <Textarea aria-label="Reason" rows={8} />
              <PopoverClose render={<Button />}>Save note</PopoverClose>
            </PopoverContent>
          </Popover>
        </p>
        <p>
          <Popover>
            <PopoverTrigger render={<Button />}>Long popover</PopoverTrigger>
            <PopoverContent>
              <PopoverTitle>Company</PopoverTitle>
              <PopoverDescription>{longWord}</PopoverDescription>
            </PopoverContent>
          </Popover>
        </p>
        <p>
          <PreviewCard>
            <PreviewCardTrigger href="#company" delay={0}>
              Long preview
            </PreviewCardTrigger>
            <PreviewCardContent>{longWord}</PreviewCardContent>
          </PreviewCard>
        </p>
        <p>
          <Tooltip>
            <TooltipTrigger delay={0} render={<Button />}>
              Long tooltip
            </TooltipTrigger>
            <TooltipContent>{longWord}</TooltipContent>
          </Tooltip>
        </p>
        <p>
          <Tooltip>
            <TooltipTrigger delay={0} render={<Button disabled focusableWhenDisabled />}>
              Publish
            </TooltipTrigger>
            <TooltipContent>Add a title first</TooltipContent>
          </Tooltip>
        </p>
      </main>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
