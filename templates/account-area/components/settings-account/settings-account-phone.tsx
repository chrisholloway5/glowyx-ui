"use client";

import {
  Button,
  ConfirmPopover,
  ConfirmPopoverContent,
  ConfirmPopoverTrigger,
  type CountryCode,
  Field,
  FieldError,
  FieldLabel,
  formatPhoneNumber,
  PhoneInput,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelHeader,
  SettingsPanelTitle,
} from "glowyx-ui";
import { useRef, useState } from "react";
import type { AccountActions, PanelProps } from "./settings-account";
import { breaks, InPlace, Line, useAct, useFocusOn, whyNot } from "./settings-account-parts";

interface PhonePanelProps extends PanelProps {
  /** Saves the number, or takes it away with `null`. */
  save: NonNullable<AccountActions["savePhone"]>;
  isNeeded: boolean;
  country: string;
  locale: string;
}

/** The number for a code, when nothing else gets somebody in. */
export function PhonePanel({
  account,
  update,
  save,
  isSample,
  isNeeded,
  country,
  labels,
  locale,
  Heading,
}: PhonePanelProps) {
  const panel = useRef<HTMLElement>(null);
  const focusOn = useFocusOn(panel);
  const [isOpen, setIsOpen] = useState(false);
  const { said, hush, say } = useAct(labels, isSample);
  const { phone } = account;
  const title = phone ? labels.changePhone : labels.addPhone;

  return (
    <SettingsPanel ref={panel} id="phone">
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />}>{labels.phone}</SettingsPanelTitle>
        <SettingsPanelDescription>{labels.phoneText}</SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelBody>
        <Line
          title={
            phone ? (
              // A number is read from left to right in every language.
              <span dir="ltr" className="tabular-nums">
                {formatPhoneNumber(phone)}
              </span>
            ) : (
              <span className="font-normal text-muted-foreground">{labels.noPhone}</span>
            )
          }
          text={phone && isNeeded && labels.phoneNeeded}
        >
          {!isOpen && (
            <>
              <Button
                variant="outline"
                size="sm"
                data-part="change"
                aria-label={title}
                className={breaks}
                onClick={() => {
                  hush();
                  setIsOpen(true);
                }}
              >
                {phone ? labels.change : labels.addPhone}
              </Button>
              {phone && !isNeeded && (
                <ConfirmPopover
                  onConfirm={async () => {
                    const answer = await save(null, {
                      signal: new AbortController().signal,
                    });
                    if (answer && !answer.ok) {
                      if (answer.canceled) return;
                      throw new Error(whyNot(answer, labels));
                    }
                    update(() => ({ phone: null }));
                    say(isSample ? labels.sample : labels.phoneRemoved);
                  }}
                  returnFocus={() => panel.current?.querySelector("[data-part=change]")}
                >
                  <ConfirmPopoverTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={labels.removePhone}
                        className={breaks}
                      />
                    }
                  >
                    {labels.remove}
                  </ConfirmPopoverTrigger>
                  <ConfirmPopoverContent
                    variant="destructive"
                    title={labels.removePhoneAsk}
                    description={labels.removePhoneText}
                    action={labels.remove}
                    cancel={labels.cancel}
                    labels={{ failed: labels.offline, retry: labels.retry }}
                  />
                </ConfirmPopover>
              )}
            </>
          )}
        </Line>
        {isOpen && (
          <InPlace
            name="phone"
            title={title}
            submitLabel={labels.savePhone}
            labels={labels}
            onSend={(number, options) => save(number, options)}
            onDone={(number) => {
              setIsOpen(false);
              update(() => ({ phone: number }));
              say(isSample ? labels.sample : labels.phoneSaved(formatPhoneNumber(number)));
              focusOn("change");
            }}
            onCancel={(isSent) => {
              setIsOpen(false);
              if (isSent) say(labels.stopped);
              focusOn("change");
            }}
          >
            <Field name="phone" validate={(value) => (value ? null : labels.noNumber)}>
              <FieldLabel>{labels.newPhone}</FieldLabel>
              <PhoneInput
                aria-required
                autoComplete="tel"
                defaultCountry={country as CountryCode}
                countryDisplay="code"
                locale={locale}
                labels={{
                  country: labels.country,
                  search: labels.findCountry,
                  results: labels.countriesFound,
                  suggested: labels.suggested,
                  empty: labels.noCountry,
                  refused: labels.onlyDigits,
                  problem: (problem) => labels.phoneProblem[problem],
                }}
              />
              <FieldError />
            </Field>
          </InPlace>
        )}
        {said}
      </SettingsPanelBody>
    </SettingsPanel>
  );
}
