"use client";

import { cn } from "cn";
import {
  Button,
  Checkbox,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  ConfirmDialog,
  CurrencyInput,
  DatePicker,
  DatePickerContent,
  DatePickerField,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  FieldMark,
  FileUpload,
  Form,
  FormGrid,
  formatMoney,
  InlineMessage,
  Input,
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  type UploadFile,
  useToday,
} from "glowyx-ui";
import { ChevronDownIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Heard } from "./form-drawer-answer";
import type { ExpenseValues, labels as ourLabels } from "./form-drawer-data";

export interface QuickFormProps {
  as: "drawer" | "dialog";
  open: boolean;
  /**
   * Runs with `false` when the form may go: nothing would be lost, or somebody has agreed to it. With
   * `true` when it is to stay after all, though `open` is false already, as after the browser's Back.
   */
  onOpenChange: (open: boolean) => void;
  /** Adds it, and answers with `null` or with what is to be said about it. */
  onAdd: (
    values: ExpenseValues,
    receipt: File | null,
  ) => Promise<Extract<Heard<unknown>, { ok: false }> | null>;
  /** What was added last, and what can be done about it. It is said when it comes. */
  last: ReactNode;
  projects: readonly string[];
  people: readonly string[];
  receiptFrom: number | null;
  labels: typeof ourLabels;
  locale: string;
  currency: string;
}

const none: ExpenseValues = {
  what: "",
  amount: null,
  day: null,
  project: null,
  paidBy: null,
  note: "",
};
const noErrors: Record<string, string> = {};
const needs = (words: string) => (value: unknown) => (String(value ?? "").trim() ? null : words);

/** The short form, in a drawer or a dialog. It keeps what was typed until that is added or given up. */
export function QuickForm(props: QuickFormProps) {
  const { as, open, onOpenChange, onAdd, last, projects, people, receiptFrom } = props;
  const { labels, locale, currency } = props;
  const today = useToday();
  const [values, setValues] = useState(none);
  /** What the form began with: the day and the project of the one before are nobody's typing. */
  const [start, setStart] = useState(none);
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [another, setAnother] = useState(false);
  const [more, setMore] = useState(false);
  const [errors, setErrors] = useState(noErrors);
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [asking, setAsking] = useState(false);
  const [round, setRound] = useState(0);
  const first = useRef<HTMLInputElement>(null);
  const isBusy = useRef(false);
  const isNext = useRef(false);

  // For the one after this: its fields are new, and the focus was on the button.
  // biome-ignore lint/correctness/useExhaustiveDependencies: each round has fields of its own
  useEffect(() => {
    if (isNext.current) first.current?.focus();
    isNext.current = false;
  }, [round]);

  const isTyped = JSON.stringify(values) !== JSON.stringify(start) || files.length > 0;
  /** Back was pressed with something in the form. */
  const isLeft = !open && isTyped;
  const limit =
    receiptFrom === null ? null : formatMoney(receiptFrom, { currency, locale, trimZeros: true });

  function set(change: Partial<ExpenseValues>) {
    // It would be gone with the form once this one is added.
    if (saving) return;
    setValues((now) => ({ ...now, ...change }));
    setFailure(null);
    // With another amount it may need none.
    if ("amount" in change) forgetReceipt();
  }

  function forgetReceipt() {
    setErrors((now) => {
      const { receipt, ...others } = now;
      return receipt === undefined ? now : others;
    });
  }

  function begin(from: ExpenseValues) {
    setValues(from);
    setStart(from);
    setFiles([]);
    setErrors(noErrors);
    setFailure(null);
    setMore(false);
    // New fields, which know nothing of what was wrong in the last ones.
    setRound((now) => now + 1);
  }

  function close() {
    setAsking(false);
    begin(none);
    onOpenChange(false);
  }

  function change(next: boolean, details: { cancel: () => void }) {
    if (next) return onOpenChange(true);
    // While it is sent nobody would know whether it was added.
    if (saving || isTyped) details.cancel();
    if (saving) return;
    if (isTyped) setAsking(true);
    else close();
  }

  async function add() {
    if (isBusy.current) return;
    const receipt = files[0]?.file ?? null;
    if (limit && receiptFrom !== null && Number(values.amount) >= receiptFrom && !receipt) {
      setErrors({ receipt: labels.needsReceipt(limit) });
      setMore(true);
      return;
    }
    isBusy.current = true;
    setErrors(noErrors);
    setFailure(null);
    setSaving(true);
    const typed = { ...values, what: values.what.trim(), note: values.note.trim() };
    const refused = await onAdd(typed, receipt);
    isBusy.current = false;
    setSaving(false);
    if (refused) {
      const said = Object.entries(refused.fields ?? noErrors);
      setErrors(refused.fields ?? noErrors);
      if (refused.fields?.receipt || refused.fields?.note) setMore(true);
      // What is wrong with something that isn't asked for here has no field to stand at.
      const others = said.filter(([name]) => !(name === "receipt" || name in none));
      setFailure(
        said.length === 0 ? refused.note : others.map(([, words]) => words).join(" ") || null,
      );
    } else if (another) {
      isNext.current = true;
      begin({ ...none, day: values.day, project: values.project, paidBy: values.paidBy });
    } else close();
  }

  const isOpen = open || isLeft || saving;
  const parts =
    as === "drawer"
      ? { Header: DrawerHeader, Title: DrawerTitle, Body: DrawerBody, Footer: DrawerFooter }
      : {
          Header: ResponsiveDialogHeader,
          Title: ResponsiveDialogTitle,
          Body: ResponsiveDialogBody,
          Footer: ResponsiveDialogFooter,
        };
  const { Header, Title, Body, Footer } = parts;

  const choice = (name: "project" | "paidBy", options: readonly string[], missing: string) => (
    <Field name={name} validate={needs(missing)}>
      <FieldLabel>{labels[name]}</FieldLabel>
      <Select
        value={values[name]}
        onValueChange={(value) => set({ [name]: value as string | null })}
      >
        <SelectTrigger aria-required>
          <SelectValue placeholder={labels.choose} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldError />
    </Field>
  );

  const form = (
    <Form
      className="contents"
      errors={errors}
      // What was said of the last try stays until this one, and mustn't hold it back: something else may have
      // been mended. At once, or the form would be looked through with it.
      onSubmitCapture={() => errors !== noErrors && flushSync(() => setErrors(noErrors))}
      onFormSubmit={() => void add()}
    >
      <Header>
        <Title>{labels.formTitle}</Title>
      </Header>
      <Body className="flex flex-col gap-5">
        <div role="status" className="-mb-5 not-empty:mb-0">
          {last}
        </div>
        <div key={round} className="flex min-w-0 flex-col gap-5">
          <Field name="what" validate={needs(labels.needsWhat)}>
            <FieldLabel>{labels.what}</FieldLabel>
            <Input
              ref={first}
              aria-required
              autoComplete="off"
              maxLength={80}
              value={values.what}
              onValueChange={(what) => set({ what })}
            />
            <FieldDescription>{labels.whatHint}</FieldDescription>
            <FieldError />
          </Field>
          <FormGrid>
            <Field name="amount" validate={needs(labels.needsAmount)}>
              <FieldLabel>{labels.amount}</FieldLabel>
              <CurrencyInput
                aria-required
                currency={currency}
                locale={locale}
                value={values.amount}
                onValueChange={(amount) => set({ amount })}
              />
              <FieldError />
            </Field>
            <Field
              name="day"
              validate={(day) =>
                !day ? labels.needsDay : today && String(day) > today ? labels.isLater : null
              }
            >
              <FieldLabel>{labels.day}</FieldLabel>
              <DatePicker
                locale={locale}
                max={today}
                value={values.day}
                onValueChange={(day) => set({ day })}
                labels={{ ...labels.date, outOfRange: labels.isLater }}
              >
                <DatePickerField />
                <DatePickerContent />
              </DatePicker>
              <FieldError />
            </Field>
            {choice("project", projects, labels.needsProject)}
            {choice("paidBy", people, labels.needsPerson)}
          </FormGrid>
          <Collapsible open={more} onOpenChange={setMore}>
            <CollapsibleTrigger
              render={<Button variant="ghost" size="sm" className="-ms-3 self-start" />}
            >
              <ChevronDownIcon
                aria-hidden="true"
                className={cn(
                  "transition-transform motion-reduce:transition-none",
                  more && "rotate-180",
                )}
              />
              {labels.more}
            </CollapsibleTrigger>
            <CollapsibleContent keepMounted>
              <div className="flex flex-col gap-5 pt-3">
                <Field name="receipt">
                  <FieldLabel>{labels.receipt}</FieldLabel>
                  {/* Above, where they are in sight when the focus is on the button. */}
                  {limit && <FieldDescription>{labels.receiptHint(limit)}</FieldDescription>}
                  <FieldError />
                  <FileUpload
                    accept="image/*,.pdf"
                    maxSize={10_000_000}
                    locale={locale}
                    labels={labels.file}
                    value={files}
                    onValueChange={(next) => {
                      if (saving) return;
                      setFiles(next);
                      forgetReceipt();
                    }}
                  />
                </Field>
                <Field name="note">
                  <FieldLabel>
                    {labels.note} <FieldMark label={labels.optional} />
                  </FieldLabel>
                  <Textarea
                    rows={3}
                    maxLength={400}
                    value={values.note}
                    onValueChange={(note) => set({ note })}
                  />
                  <FieldError />
                </Field>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>
      </Body>
      <Footer className="flex-row flex-wrap items-center">
        {failure && (
          <InlineMessage tone="error" live="assertive" className="w-full">
            {failure}
          </InlineMessage>
        )}
        <Field name="another" className="me-auto w-auto justify-center">
          <FieldItem>
            <FieldLabel className="font-normal">
              <Checkbox checked={another} onCheckedChange={setAnother} />
              {labels.another}
            </FieldLabel>
          </FieldItem>
        </Field>
        <Button
          variant="outline"
          disabled={saving}
          onClick={() => (isTyped ? setAsking(true) : close())}
        >
          {labels.cancel}
        </Button>
        <Button type="submit" loading={saving}>
          {labels.submit}
        </Button>
      </Footer>
    </Form>
  );

  return (
    <>
      {as === "drawer" ? (
        <Drawer open={isOpen} onOpenChange={change}>
          <DrawerContent
            scroll="body"
            closeLabel={labels.close}
            initialFocus={first}
            // On a phone the strip of the list beside it would only take room away.
            className="max-sm:w-screen! max-sm:rounded-none! [--glowyx-drawer-size:28rem]"
          >
            {form}
          </DrawerContent>
        </Drawer>
      ) : (
        <ResponsiveDialog open={isOpen} onOpenChange={change}>
          <ResponsiveDialogContent closeLabel={labels.close} scroll="body" initialFocus={first}>
            {form}
          </ResponsiveDialogContent>
        </ResponsiveDialog>
      )}
      <ConfirmDialog
        open={isOpen && (asking || isLeft)}
        onOpenChange={(next) => {
          setAsking(next);
          if (!next && isLeft) onOpenChange(true);
        }}
        title={labels.leave}
        description={labels.leaveText}
        action={labels.leaveAction}
        cancel={labels.stay}
        onConfirm={close}
      />
    </>
  );
}
