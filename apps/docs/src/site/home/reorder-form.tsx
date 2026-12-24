"use client";

import {
  Badge,
  BorderBeam,
  Button,
  Card,
  ClickBurst,
  CountUp,
  Form,
  Label,
  LineChart,
  NumberField,
  Progress,
  RadioGroup,
  RadioGroupItem,
  Separator,
  Switch,
  toast,
} from "glowyx-ui";
import { useEffect, useId, useRef, useState } from "react";
import { useStill } from "../motion";

/** In dollars. */
const EACH = 6.5;
const EXPRESS = 18;
/** Mugs. */
const ON_SHELF = 9;
const ROOM = 120;
const FIRST = 48;
/** Milliseconds that placing an order takes, and that the way back stays in the toast. */
const PLACING = 900;
const UNDO = 8000;

const sold = [31, 28, 34, 33, 41, 38, 46, 43, 52, 49, 58, 63].map((mugs, at) => ({
  week: at + 1,
  mugs,
}));

const deliveries = [
  { value: "standard", name: "Standard, 5 working days", price: "Free" },
  { value: "express", name: "Express, 2 working days", price: "$18.00" },
] as const;
type Delivery = (typeof deliveries)[number]["value"];

const dollars: Intl.NumberFormatOptions = { style: "currency", currency: "USD" };

/**
 * A reorder form for a small shop: sixteen components at full size, doing a job together. Its titles
 * are no headings, because the page's own list of headings has no use for mugs.
 */
export function ReorderForm() {
  const id = useId();
  const still = useStill();
  const [quantity, setQuantity] = useState<number | null>(FIRST);
  const [delivery, setDelivery] = useState<Delivery>("standard");
  const [monthly, setMonthly] = useState(false);
  const [state, setState] = useState<"open" | "placing" | "ordered">("open");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const told = useRef<string>(undefined);
  // Whoever goes on to another page has no use for a message about mugs there.
  useEffect(() => () => clearTimeout(timer.current), []);

  // Nothing typed, or no number, is one mug until the field is left and says so itself.
  const mugs = quantity ?? 1;
  const total = mugs * EACH + (delivery === "express" ? EXPRESS : 0);
  const shelf = mugs + ON_SHELF;
  const ordered = state === "ordered";
  const locked = state !== "open";

  function cancel() {
    if (told.current) toast.dismiss(told.current);
    setState("open");
    toast("Order cancelled");
  }

  function submit() {
    if (state === "placing") return;
    if (ordered) {
      cancel();
      return;
    }
    setState("placing");
    timer.current = setTimeout(() => {
      setState("ordered");
      told.current = toast.success(`Ordered ${mugs} mugs${monthly ? ", every month" : ""}`, {
        timeout: UNDO,
        action: { label: "Undo", onClick: cancel },
      });
    }, PLACING);
  }

  return (
    <div className="@container">
      <div className="grid gap-4 @[30rem]:grid-cols-[7fr_6fr]">
        <Card className="relative justify-center">
          <Form
            aria-labelledby={`${id}-title`}
            onFormSubmit={submit}
            className="flex flex-col gap-4 px-6 @max-[30rem]:px-4 @max-[12rem]:px-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <div id={`${id}-title`} className="font-semibold text-lg leading-snug">
                Reorder stoneware mugs
              </div>
              <Badge variant={ordered ? "success" : "warning"}>
                {ordered ? "Ordered" : "Low stock"}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <Label htmlFor={`${id}-quantity`}>Quantity</Label>
              <NumberField
                id={`${id}-quantity`}
                className="w-36 max-w-full"
                min={1}
                max={ROOM - ON_SHELF}
                step={12}
                smallStep={1}
                disabled={locked}
                value={quantity}
                onValueChange={setQuantity}
                onValueCommitted={(value) => setQuantity(value ?? 1)}
                decrementLabel="Order fewer"
                incrementLabel="Order more"
              />
            </div>
            <Separator />
            <div className="flex flex-col gap-3 text-sm">
              <span id={`${id}-delivery`} className="font-medium leading-none">
                Delivery
              </span>
              <RadioGroup<Delivery>
                aria-labelledby={`${id}-delivery`}
                value={delivery}
                onValueChange={setDelivery}
                disabled={locked}
              >
                {deliveries.map(({ value, name, price }) => (
                  <div key={value} className="flex flex-wrap items-center gap-x-2.5">
                    {/* The price comes with the choice, for whoever moves through them by ear. */}
                    <RadioGroupItem
                      id={`${id}-${value}`}
                      value={value}
                      aria-describedby={`${id}-${value}-price`}
                    />
                    <Label
                      htmlFor={`${id}-${value}`}
                      className="grow basis-[min(8rem,100%-2.5rem)] font-normal leading-normal"
                    >
                      {name}
                    </Label>
                    <span id={`${id}-${value}-price`} className="ms-auto text-muted-foreground">
                      {price}
                    </span>
                  </div>
                ))}
              </RadioGroup>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <Label htmlFor={`${id}-monthly`}>Reorder every month</Label>
              <Switch
                id={`${id}-monthly`}
                checked={monthly}
                onCheckedChange={setMonthly}
                disabled={locked}
              />
            </div>
            <Separator />
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <div>
                <div className="text-muted-foreground text-sm">Total</div>
                <div className="font-semibold text-2xl tabular-nums leading-tight">
                  {still ? (
                    total.toLocaleString("en-US", dollars)
                  ) : (
                    <CountUp
                      value={total}
                      from={FIRST * EACH}
                      duration={0.6}
                      locale="en-US"
                      format={dollars}
                    />
                  )}
                </div>
              </div>
              {/* The light belongs to placing an order, not to taking it back. */}
              <ClickBurst enabled={!still && state === "open"}>
                <Button
                  type="submit"
                  variant={ordered ? "outline" : "default"}
                  className="@max-[12rem]:px-4"
                  loading={state === "placing"}
                >
                  {ordered ? "Cancel order" : state === "placing" ? "Placing" : "Place order"}
                </Button>
              </ClickBurst>
            </div>
          </Form>
          {ordered ? null : <BorderBeam paused={still} />}
        </Card>
        <div className="flex min-w-0 flex-col gap-4">
          <Card className="flex-1 gap-3 px-6 @max-[30rem]:px-4 @max-[12rem]:px-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <div className="font-semibold text-lg leading-snug">Mugs sold</div>
              <span className="text-muted-foreground text-sm">12 weeks</span>
            </div>
            <LineChart
              data={sold}
              index="week"
              indexLabel="Week"
              series={[{ key: "mugs", label: "Mugs sold", area: true }]}
              label="Mugs sold each week, up from 31 to 63 over 12 weeks"
              locale="en-US"
              className="h-40 @[30rem]:h-auto @[30rem]:min-h-40 @[30rem]:flex-1"
            />
          </Card>
          <Card className="gap-3 px-6 @max-[30rem]:px-4 @max-[12rem]:px-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <div id={`${id}-shelf`} className="font-semibold text-lg leading-snug">
                Shelf after delivery
              </div>
              <span className="whitespace-nowrap text-muted-foreground text-sm tabular-nums">
                {shelf} of {ROOM}
              </span>
            </div>
            <Progress aria-labelledby={`${id}-shelf`} value={shelf} max={ROOM} />
          </Card>
        </div>
      </div>
    </div>
  );
}
