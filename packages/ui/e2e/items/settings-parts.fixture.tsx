// Settings pages as the templates put them together. settings-parts.spec.ts uses each like a person.
import {
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  NumberField,
  SaveBar,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SettingsList,
  SettingsRow,
  SettingsRowControl,
  SettingsRowDescription,
  SettingsRowLabel,
  Switch,
} from "glowyx-ui";
import { useState } from "react";
import {
  SettingsForm,
  type SettingsFormProps,
  SettingsPanel,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelLock,
  type SettingsPanelProps,
  SettingsPanelTitle,
  useSettingsBar,
  useSettingsLock,
} from "../../src/components/ui/settings-parts.js";

interface Studio {
  name: string;
  contact: string;
  seats: number;
  weekStart: string;
  reminders: boolean;
}

const studio: Studio = {
  name: "Harbour Studio",
  contact: "ada.berg@example.com",
  seats: 9,
  weekStart: "monday",
  reminders: true,
};

const days = { monday: "Monday", saturday: "Saturday", sunday: "Sunday" };

const page = {
  width: "100%",
  maxWidth: "56rem",
  marginInline: "auto",
  display: "grid",
  gap: "2rem",
} as const;

/** Answers as a server does: a moment later, and with the ends of a text cut off. */
const keep = async (values: Partial<Studio>) => {
  await new Promise((done) => setTimeout(done, 150));
  const data = { ...values };
  if (typeof data.name === "string") data.name = data.name.trim();
  return { ok: true as const, data };
};

function NameField(props: { defaultValue?: string | undefined }) {
  return (
    <Field name="name">
      <FieldLabel>Name</FieldLabel>
      <Input required {...useSettingsLock()} {...props} />
      <FieldDescription>It stands on every plan and every bill.</FieldDescription>
      <FieldError />
    </Field>
  );
}

function OtherFields({ values }: { values: Partial<Studio> }) {
  const lock = useSettingsLock();
  return (
    <>
      <Field name="contact">
        <FieldLabel>Mail for questions</FieldLabel>
        <Input type="email" defaultValue={values.contact} {...lock} />
        <FieldError />
      </Field>
      <Field name="weekStart">
        <FieldLabel>The week begins on</FieldLabel>
        <Select items={days} defaultValue={values.weekStart} readOnly={lock.readOnly}>
          <SelectTrigger aria-describedby={lock["aria-describedby"]}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(days).map(([day, label]) => (
              <SelectItem key={day} value={day}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </>
  );
}

function NamePanel(props: Partial<SettingsFormProps<Studio>>) {
  return (
    <SettingsForm<Studio> action={keep} values={studio} {...props}>
      <SettingsPanelHeader>
        <SettingsPanelTitle>Name of the workspace</SettingsPanelTitle>
      </SettingsPanelHeader>
      <SettingsPanelBody>
        <NameField defaultValue={studio.name} />
      </SettingsPanelBody>
      <SettingsPanelFooter note="Members see it at once." />
    </SettingsForm>
  );
}

function DetailsPanel(props: Partial<SettingsFormProps<Studio>> & { reason?: string }) {
  const { reason, ...rest } = props;
  return (
    <SettingsForm<Studio> action={keep} values={studio} {...rest}>
      {(values) => (
        <>
          <SettingsPanelHeader>
            <SettingsPanelTitle>How you plan</SettingsPanelTitle>
            <SettingsPanelDescription>
              New plans begin with this. Those that you have already stay as they are.
            </SettingsPanelDescription>
          </SettingsPanelHeader>
          <SettingsPanelLock reason={reason} action={<a href="#plans">See the plans</a>} />
          <SettingsPanelBody>
            <OtherFields values={values} />
          </SettingsPanelBody>
          <SettingsPanelFooter />
        </>
      )}
    </SettingsForm>
  );
}

function SeatsPanel(props: Partial<SettingsFormProps<Studio>>) {
  return (
    <SettingsForm<Studio> action={keep} values={studio} {...props}>
      <SettingsPanelHeader>
        <SettingsPanelTitle>Seats</SettingsPanelTitle>
      </SettingsPanelHeader>
      <SettingsPanelBody>
        <Field name="seats">
          <FieldLabel>How many people</FieldLabel>
          <NumberField defaultValue={studio.seats} min={1} locale="en-US" />
        </Field>
        <Field name="reminders">
          <FieldLabel>
            <Switch defaultChecked={studio.reminders} />
            Remind me before the bill
          </FieldLabel>
        </Field>
      </SettingsPanelBody>
    </SettingsForm>
  );
}

function RowsPanel(props: SettingsPanelProps) {
  return (
    <SettingsPanel {...props}>
      <SettingsPanelHeader>
        <SettingsPanelTitle>Messages</SettingsPanelTitle>
        <SettingsPanelDescription>Each is saved as you change it.</SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelBody>
        <SettingsList variant="separated">
          <SettingsRow>
            <SettingsRowLabel>A summary on Mondays</SettingsRowLabel>
            <SettingsRowDescription>What is due in the week.</SettingsRowDescription>
            <SettingsRowControl>
              <Switch defaultChecked />
            </SettingsRowControl>
          </SettingsRow>
          <SettingsRow>
            <SettingsRowLabel>When somebody comments</SettingsRowLabel>
            <SettingsRowControl>
              <Switch />
            </SettingsRowControl>
          </SettingsRow>
        </SettingsList>
      </SettingsPanelBody>
    </SettingsPanel>
  );
}

function DangerPanel(props: SettingsPanelProps) {
  return (
    <SettingsPanel tone="danger" {...props}>
      <SettingsPanelHeader>
        <SettingsPanelTitle>Delete the workspace</SettingsPanelTitle>
        <SettingsPanelDescription>
          34 plans go with it, after 14 days in which you can still change your mind.
        </SettingsPanelDescription>
      </SettingsPanelHeader>
      <SettingsPanelFooter note="The bills stay, as the law asks for.">
        <Button variant="destructive" size="sm">
          Delete Harbour Studio
        </Button>
      </SettingsPanelFooter>
    </SettingsPanel>
  );
}

export function Cards() {
  return (
    <div style={page}>
      <NamePanel />
      <DetailsPanel />
      <DetailsPanel reason="Part of the Studio plan" />
      <RowsPanel />
      <DangerPanel />
      <a href="#elsewhere">Elsewhere</a>
    </div>
  );
}

export function Aside() {
  return (
    <div style={page}>
      <NamePanel layout="aside" />
      <DetailsPanel layout="aside" reason="Managed by your organisation" />
      <RowsPanel layout="aside" />
      <DangerPanel layout="aside" />
    </div>
  );
}

export function Plain() {
  return (
    <div style={{ ...page, maxWidth: "32rem" }}>
      <NamePanel layout="plain" />
      <DangerPanel layout="plain" />
    </div>
  );
}

/** Other people save while somebody types. */
export function Shared() {
  const [values, setValues] = useState(studio);
  return (
    <div style={page}>
      <DetailsPanel values={values} action={async () => ({ ok: false, message: "No answer." })} />
      <Button
        variant="outline"
        onClick={() => setValues({ ...studio, contact: "new@example.com", weekStart: "sunday" })}
      >
        Somebody else saves
      </Button>
    </div>
  );
}

export function PageBar() {
  return (
    <div style={page}>
      <NamePanel save="bar" />
      <DetailsPanel save="bar" />
      <SeatsPanel save="bar" />
      <SaveBar {...useSettingsBar()} />
    </div>
  );
}
