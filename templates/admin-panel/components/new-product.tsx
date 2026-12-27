"use client";

import {
  Alert,
  AlertActions,
  AlertDescription,
  AlertTitle,
  Button,
  ConfirmDialog,
  CurrencyInput,
  ErrorSummary,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  FormActions,
  FormGrid,
  FormGridItem,
  FormSection,
  FormSectionContent,
  FormSectionDescription,
  FormSectionHeader,
  FormSectionTitle,
  Input,
  NumberField,
  RelativeTime,
  Repeater,
  RepeaterItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  useDebouncedValue,
  useDraft,
  useLeaveGuard,
} from "glowyx-ui";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { pages, site } from "@/content/site";
import { act } from "@/lib/act";
import { productGroups } from "@/lib/products";
import { createProduct, isFree } from "@/lib/server";
import type { ProductGroup } from "@/lib/types";
import { useAnswer } from "@/lib/use-answer";
import { useGo } from "@/lib/use-go";
import { useMe } from "@/lib/use-me";
import { useSettings } from "@/lib/use-settings";
import { NotOpen } from "./failure";
import { LinkButton } from "./link-button";
import { gutter, PageTop } from "./page-top";

/** Sums are texts here, "12.90", as people type them. */
interface Values {
  name: string;
  sku: string;
  group: ProductGroup | null;
  price: string | null;
  steps: { from: number | null; price: string | null }[];
  shelf: string;
  stock: number | null;
  /** `null` until somebody changes what the settings say. */
  low: number | null;
}

const empty: Values = {
  name: "",
  sku: "",
  group: null,
  price: null,
  steps: [],
  shelf: "",
  stock: 0,
  low: null,
};

const NUMBER = /^[A-Z]{2}-\d{3}$/;
const cents = (sum: string | null) => Math.round(Number(sum ?? 0) * 100);
const groups = productGroups.map((value) => ({ value, label: value }));

export function NewProduct() {
  const me = useMe();
  return (
    <>
      <PageTop
        title={pages.newProduct.title}
        about="It can be ordered as soon as it is added, and taken back again."
      />
      {me.may("products:change") ? (
        <>
          {/* Without JavaScript nothing that is written here would arrive anywhere. */}
          <p className={`${gutter} hidden py-6 text-sm noscript:block`}>
            A product can only be added with JavaScript switched on.
          </p>
          <ProductForm />
        </>
      ) : (
        <NotOpen />
      )}
    </>
  );
}

function ProductForm() {
  const go = useGo();
  const router = useRouter();
  const { low: usualLow } = useSettings();
  const [values, setValues] = useState(empty);
  const [saving, setSaving] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const set = (change: Partial<Values>) => setValues((last) => ({ ...last, ...change }));
  const isEmpty = JSON.stringify(values) === JSON.stringify(empty);

  const draft = useDraft({ key: "new-product", values, version: 1 });
  const { blocked, proceed, stay } = useLeaveGuard(!isEmpty && !saving, { router });

  const sku = values.sku.trim().toUpperCase();
  const asked = useDebouncedValue(sku, 250);
  const free = useAnswer(NUMBER.test(asked) ? `free:${asked}` : null, (signal) =>
    isFree(asked, signal),
  );
  const isTaken = asked === sku && free.data === false;
  const errors: Record<string, string> = isTaken
    ? { sku: `${sku} is the number of another product.` }
    : {};

  /** What is wrong with a price for more pieces, beside the one above it. */
  function problemOf(at: number, name: "from" | "price") {
    const [step, last] = [values.steps[at], values.steps[at - 1]];
    if (!step) return null;
    if (name === "from") {
      const least = last?.from ?? 1;
      return step.from !== null && step.from <= least ? `More than ${least}` : null;
    }
    const most = last ? last.price : values.price;
    return step.price !== null && most !== null && cents(step.price) >= cents(most)
      ? "Lower than the price before"
      : null;
  }

  async function add() {
    if (isTaken || !values.group) return;
    setSaving(true);
    const done = await act(() =>
      createProduct({
        sku,
        name: values.name.trim(),
        group: values.group as ProductGroup,
        price: cents(values.price),
        quantityPrices: values.steps.map(({ from, price }) => ({
          from: from ?? 0,
          price: cents(price),
        })),
        stock: values.stock ?? 0,
        low: values.low ?? usualLow,
        shelf: values.shelf.trim(),
      }),
    );
    if (!done) {
      setSaving(false);
      return;
    }
    draft.clear();
    go(`${pages.products.href}?q=${encodeURIComponent(sku)}`);
  }

  return (
    <Form
      ref={form}
      errors={errors}
      onFormSubmit={() => void add()}
      className={`${gutter} flex max-w-4xl flex-col gap-0! py-2 noscript:hidden`}
    >
      {draft.found && (
        <Alert variant="info" className="my-3">
          <AlertTitle>You have begun one before</AlertTitle>
          <AlertDescription>
            {draft.found.values.name ? `“${draft.found.values.name}”, left ` : "Left "}
            <RelativeTime value={draft.found.savedAt} />, on this device.
          </AlertDescription>
          <AlertActions>
            <Button size="sm" type="button" onClick={() => setValues(draft.restore())}>
              Go on with it
            </Button>
            <Button size="sm" type="button" variant="outline" onClick={draft.discard}>
              Begin anew
            </Button>
          </AlertActions>
        </Alert>
      )}
      <ErrorSummary className="my-3" />
      <Section title="What it is" about="As it stands on every order.">
        <FormGrid>
          <FormGridItem span="full">
            <Field name="name">
              <FieldLabel>Name</FieldLabel>
              <Input
                required
                maxLength={80}
                value={values.name}
                onValueChange={(name) => set({ name })}
              />
              <FieldDescription>With its size: “Inner tube, 26 in”.</FieldDescription>
              <FieldError>Give it a name.</FieldError>
            </Field>
          </FormGridItem>
          <Field name="group">
            <FieldLabel>Group</FieldLabel>
            <Select
              items={groups}
              required
              value={values.group}
              onValueChange={(group) => set({ group })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose a group" />
              </SelectTrigger>
              <SelectContent>
                {groups.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError>Choose a group.</FieldError>
          </Field>
          <Field
            name="sku"
            validate={(text) =>
              NUMBER.test(String(text).trim().toUpperCase())
                ? null
                : "Two letters, a dash and three digits."
            }
          >
            <FieldLabel>Number</FieldLabel>
            <Input
              autoComplete="off"
              spellCheck={false}
              className="font-mono"
              value={values.sku}
              onValueChange={(text) => set({ sku: text })}
            />
            <FieldDescription>
              {asked === sku && free.data ? `${sku} is free.` : "Such as BR-132."}
            </FieldDescription>
            <FieldError />
          </Field>
        </FormGrid>
      </Section>
      <Section title="What it costs" about="Without tax. Who takes more can pay less for each.">
        <FormGrid>
          <Field name="price">
            <FieldLabel>One piece</FieldLabel>
            <CurrencyInput
              required
              currency={site.currency}
              locale={site.locale}
              min="0.01"
              value={values.price}
              onValueChange={(price) => set({ price })}
            />
            <Problem missing="Say what one costs." />
          </Field>
        </FormGrid>
        <Repeater
          name="steps"
          layout="row"
          columns={["8rem", "10rem"]}
          max={4}
          itemLabel="Price"
          addLabel="A price for more pieces"
          createItem={(): Values["steps"][number] => ({ from: null, price: null })}
          value={values.steps}
          onValueChange={(steps) => set({ steps })}
          className="mt-4"
        >
          {(step, { index, name, update }) => (
            <RepeaterItem>
              <Field name={name("from")} validate={() => problemOf(index, "from")}>
                <FieldLabel>From pieces</FieldLabel>
                <NumberField
                  required
                  min={2}
                  max={9999}
                  value={step.from}
                  onValueChange={(from) => update({ from })}
                />
                <Problem missing="From how many?" />
              </Field>
              <Field name={name("price")} validate={() => problemOf(index, "price")}>
                <FieldLabel>For each</FieldLabel>
                <CurrencyInput
                  required
                  currency={site.currency}
                  locale={site.locale}
                  min="0.01"
                  value={step.price}
                  onValueChange={(price) => update({ price })}
                />
                <Problem missing="At what price?" />
              </Field>
            </RepeaterItem>
          )}
        </Repeater>
      </Section>
      <Section
        title="On the shelf"
        about="So that whoever packs finds it, and it is ordered in time."
      >
        <FormGrid columns={3} minField="8rem">
          <Field name="shelf">
            <FieldLabel>Shelf</FieldLabel>
            <Input
              required
              maxLength={8}
              className="font-mono"
              value={values.shelf}
              onValueChange={(shelf) => set({ shelf })}
            />
            <FieldError>Say where it lies.</FieldError>
          </Field>
          <Field name="stock">
            <FieldLabel>Pieces there now</FieldLabel>
            <NumberField
              required
              min={0}
              max={99999}
              value={values.stock}
              onValueChange={(stock) => set({ stock })}
            />
            <Problem missing="How many are there?" />
          </Field>
          <Field name="low">
            <FieldLabel>Order again from</FieldLabel>
            <NumberField
              required
              min={0}
              max={9999}
              value={values.low ?? usualLow}
              onValueChange={(low) => set({ low })}
            />
            <Problem missing="From how many?" />
          </Field>
        </FormGrid>
      </Section>
      <FormActions className="py-5">
        <Button type="submit" loading={saving}>
          Add the product
        </Button>
        <LinkButton variant="outline" href={pages.products.href}>
          Cancel
        </LinkButton>
      </FormActions>
      <ConfirmDialog
        open={blocked !== null}
        onOpenChange={(open) => !open && stay()}
        title="Leave before it is added?"
        description="What you have filled in stays on this device, and is offered when you come back."
        action="Leave"
        cancel="Go on filling in"
        onConfirm={proceed}
      />
    </Form>
  );
}

/** What is wrong with a number, in our words where nothing was written, and not in the browser's. */
function Problem({ missing }: { missing: string }) {
  return (
    <>
      <FieldError match="valueMissing">{missing}</FieldError>
      <FieldError match="customError" />
    </>
  );
}

function Section({
  title,
  about,
  children,
}: {
  title: string;
  about: string;
  children: React.ReactNode;
}) {
  return (
    <FormSection layout="aside">
      <FormSectionHeader>
        <FormSectionTitle render={<h2>{title}</h2>} />
        <FormSectionDescription>{about}</FormSectionDescription>
      </FormSectionHeader>
      <FormSectionContent>{children}</FormSectionContent>
    </FormSection>
  );
}
