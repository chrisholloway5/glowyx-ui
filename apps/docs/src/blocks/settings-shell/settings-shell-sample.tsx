"use client";

import {
  buttonVariants,
  Field,
  FieldDescription,
  FieldLabel,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  SettingsForm,
  SettingsLastChange,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelTitle,
} from "glowyx-ui";
import type { labels, samplePage } from "./settings-shell-data";

interface SamplePageProps {
  page: typeof samplePage;
  labels: (typeof labels)["sample"];
  /** The level of its headings. */
  headingLevel: number;
  locale: string;
  timeZone: string;
}

/** A page to look at the frame with. It saves nothing. Delete this file once your own pages are there. */
export function SamplePage({ page, labels, headingLevel, locale, timeZone }: SamplePageProps) {
  const Heading = `h${headingLevel}` as "h2";
  return (
    <>
      <SettingsForm
        id="workspace"
        action={async () => {}}
        labels={{ save: labels.save, saved: labels.saved, nothing: labels.nothing }}
      >
        <SettingsPanelHeader>
          <SettingsPanelTitle render={<Heading />}>{page.name}</SettingsPanelTitle>
          <SettingsPanelDescription>{page.nameText}</SettingsPanelDescription>
        </SettingsPanelHeader>
        <SettingsPanelBody>
          <Field name="workspace">
            <FieldLabel>{labels.workspaceName}</FieldLabel>
            <Input defaultValue={page.workspace} autoComplete="organization" required />
          </Field>
          <Field name="handle">
            <FieldLabel>{labels.workspaceHandle}</FieldLabel>
            {/* An address reads from left to right in every language. */}
            <InputGroup dir="ltr">
              <InputGroupAddon>{page.site}</InputGroupAddon>
              <InputGroupInput defaultValue={page.handle} autoCapitalize="none" required />
            </InputGroup>
            <FieldDescription>{labels.handleHint}</FieldDescription>
          </Field>
        </SettingsPanelBody>
        <SettingsPanelFooter
          note={
            <SettingsLastChange
              at={page.changedAt}
              by={page.changedBy}
              // Nothing was saved, so nobody has changed it.
              follow={false}
              labels={labels}
              locale={locale}
              timeZone={timeZone}
            />
          }
        />
      </SettingsForm>
      <SettingsPanel id="end" tone="danger">
        <SettingsPanelHeader>
          <SettingsPanelTitle render={<Heading />}>{page.end}</SettingsPanelTitle>
          <SettingsPanelDescription>{page.endText}</SettingsPanelDescription>
        </SettingsPanelHeader>
        <SettingsPanelFooter>
          <a
            href="/settings/end"
            className={buttonVariants({ variant: "destructive", size: "sm" })}
          >
            {labels.endAction}
          </a>
        </SettingsPanelFooter>
      </SettingsPanel>
    </>
  );
}
