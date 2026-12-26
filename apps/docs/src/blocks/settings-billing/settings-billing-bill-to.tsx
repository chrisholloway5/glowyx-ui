"use client";

import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  InlineMessage,
  Input,
  SettingsForm,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelTitle,
  Textarea,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import type { BillingActions } from "./settings-billing";
import type { BillTo, labels as ourLabels } from "./settings-billing-data";

const breaks = "wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal";

/** A test of a field that can't stay empty. */
const given = (words: string) => (value: unknown) => (String(value).trim() ? null : words);

interface BillToPanelProps {
  billTo: BillTo;
  onSave: BillingActions["saveBillTo"];
  onSaved: (billTo: BillTo) => void;
  isSample: boolean;
  labels: typeof ourLabels;
  Heading: "h2";
}

/** Who gets the bill, to read. A button makes a form of it. */
export function BillToPanel({
  billTo,
  onSave,
  onSaved,
  isSample,
  labels,
  Heading,
}: BillToPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [said, setSaid] = useState("");
  const change = useRef<HTMLButtonElement>(null);
  const form = useRef<HTMLElement>(null);
  const isOnItsWay = useRef(false);
  const hasMoved = useRef(false);
  useEffect(() => {
    if (!hasMoved.current) return;
    if (isOpen) {
      form.current?.querySelector("input")?.focus();
      return;
    }
    // Somebody may have gone on to something else while the answer was on its way.
    const { activeElement, body } = document;
    if (!activeElement || activeElement === body) change.current?.focus();
  }, [isOpen]);
  const open = (next: boolean) => {
    hasMoved.current = true;
    setIsOpen(next);
  };

  const title = <SettingsPanelTitle render={<Heading />}>{labels.billTo}</SettingsPanelTitle>;
  const facts: [string, string][] = [
    [labels.company, billTo.company],
    [labels.address, billTo.address],
    [labels.taxNumber, billTo.taxNumber],
    [labels.email, billTo.email],
  ];

  if (!isOpen) {
    return (
      <SettingsPanel
        id="bill-to"
        className="flex flex-col *:data-[slot=settings-panel-inner]:flex-1"
      >
        <SettingsPanelHeader>{title}</SettingsPanelHeader>
        <SettingsPanelBody className="flex-1 gap-4">
          <dl className="flex min-w-0 flex-col gap-3 text-sm">
            {facts.map(([term, value]) => (
              <div key={term} className="min-w-0">
                <dt className="text-muted-foreground">{term}</dt>
                <dd className="whitespace-pre-line">{value || labels.notGiven}</dd>
              </div>
            ))}
          </dl>
          <InlineMessage
            size="md"
            tone={isSample || said === labels.billToStopped ? "info" : "success"}
            live="polite"
          >
            {said}
          </InlineMessage>
        </SettingsPanelBody>
        <SettingsPanelFooter>
          <Button
            ref={change}
            variant="outline"
            size="sm"
            aria-label={labels.changeBillTo}
            onClick={() => {
              setSaid("");
              open(true);
            }}
            className={breaks}
          >
            {labels.change}
          </Button>
        </SettingsPanelFooter>
      </SettingsPanel>
    );
  }

  return (
    <SettingsForm<BillTo & Record<string, string>>
      ref={form}
      id="bill-to"
      values={{ ...billTo }}
      labels={{ ...labels.form, error: labels.error }}
      action={async (values, options) => {
        isOnItsWay.current = true;
        let answer: Awaited<ReturnType<typeof onSave>>;
        try {
          answer = await onSave(values, options);
        } finally {
          if (!options.signal.aborted) isOnItsWay.current = false;
        }
        if (answer && !answer.ok) return answer;
        // The server has said yes, also when the form was closed before that.
        onSaved({ ...values, ...answer?.data });
        setSaid(isSample ? labels.sample : labels.billToSaved);
        // It may be open again by now, with something else in it.
        if (!options.signal.aborted) open(false);
        return answer;
      }}
    >
      <SettingsPanelHeader>{title}</SettingsPanelHeader>
      <SettingsPanelBody>
        <Field name="company" validate={given(labels.noCompany)}>
          <FieldLabel>{labels.company}</FieldLabel>
          <Input aria-required defaultValue={billTo.company} autoComplete="organization" />
          <FieldError />
        </Field>
        <Field name="address" validate={given(labels.noAddress)}>
          <FieldLabel>{labels.address}</FieldLabel>
          <Textarea
            aria-required
            defaultValue={billTo.address}
            rows={3}
            autoComplete="street-address"
          />
          <FieldError />
        </Field>
        <Field name="taxNumber">
          <FieldLabel>{labels.taxNumber}</FieldLabel>
          <Input defaultValue={billTo.taxNumber} autoComplete="off" spellCheck={false} />
          <FieldDescription>{labels.taxNumberHint}</FieldDescription>
          <FieldError />
        </Field>
        <Field
          name="email"
          validate={(value) =>
            given(labels.noEmail)(value) ??
            (/^\S+@\S+\.\S+$/.test(String(value).trim()) ? null : labels.wrongEmail)
          }
        >
          <FieldLabel>{labels.email}</FieldLabel>
          <Input type="email" aria-required defaultValue={billTo.email} autoComplete="email" />
          <FieldError />
        </Field>
      </SettingsPanelBody>
      <SettingsPanelFooter>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setSaid(isOnItsWay.current ? labels.billToStopped : "");
            isOnItsWay.current = false;
            open(false);
          }}
          className={breaks}
        >
          {labels.cancelChange}
        </Button>
      </SettingsPanelFooter>
    </SettingsForm>
  );
}
