"use client";

import { cn } from "cn";
import {
  AvatarUpload,
  CharacterCount,
  countText,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  InlineMessage,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  type LeaveRouter,
  Repeater,
  RepeaterAdd,
  RepeaterItem,
  SettingsForm,
  type SettingsFormProps,
  SettingsLastChange,
  SettingsPanelBody,
  SettingsPanelDescription,
  SettingsPanelFooter,
  SettingsPanelHeader,
  SettingsPanelLock,
  SettingsPanelTitle,
  Spinner,
  type SubmitAction,
  Textarea,
} from "glowyx-ui";
import { CheckIcon, LockIcon } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { ProfileCard } from "./settings-profile-card";
import {
  changed as ourChanged,
  labels as ourLabels,
  locale as ourLocale,
  maxAbout as ourMaxAbout,
  maxLinks as ourMaxLinks,
  profile as ourProfile,
  site as ourSite,
  timeZone as ourTimeZone,
  type Profile,
  text,
} from "./settings-profile-data";
import { type CheckHandle, isHandle, useHandleCheck } from "./settings-profile-handle";
import { pretendToCheck, pretendToSave } from "./settings-profile-sample";

/** What is saved. `picture` is a file, `null` once it was removed, and not there while it stays. */
export type ProfileValues = Omit<Profile, "picture"> & { picture?: File | null };

export interface SettingsProfileProps
  extends Omit<SettingsFormProps, "children" | "action" | "values" | "title" | "labels"> {
  title?: ReactNode;
  description?: ReactNode;
  /** What is saved now. */
  profile?: Profile;
  /**
   * Saves it. Errors go by the name of the field: `{ ok: false, errors: { handle: "…" } }`. Without it the
   * section says that it is a sample.
   */
  onSave?: SubmitAction<ProfileValues, Partial<Omit<Profile, "picture" | "links">>>;
  /** Asks whether a short name is free, while somebody types. */
  onCheckHandle?: CheckHandle;
  /** From when the short name may be changed again, if it was changed not long ago. */
  handleRestsUntil?: string | null;
  /** The fields that come from elsewhere, such as the company's directory, and whom to ask about them. */
  managed?: { by: string; ask?: string; fields: readonly (keyof Profile)[] } | null;
  /** Locks everything, with the reason. */
  locked?: { reason: ReactNode; action?: ReactNode } | null;
  changed?: { at: string; by?: string } | null;
  /** What stands before the short name in the address of the page. */
  site?: string;
  maxAbout?: number;
  maxLinks?: number;
  router?: LeaveRouter;
  /** The level of the title. */
  headingLevel?: 2 | 3 | 4;
  labels?: Partial<typeof ourLabels>;
  locale?: string;
  timeZone?: string;
}

/** The page that everybody opens first: their picture, their name and a few lines, with a look at the result. */
export function SettingsProfile({
  title = text.title,
  description = text.description,
  profile = ourProfile,
  onSave,
  onCheckHandle = pretendToCheck,
  handleRestsUntil = null,
  managed = null,
  locked = null,
  changed = ourChanged,
  site = ourSite,
  maxAbout = ourMaxAbout,
  maxLinks = ourMaxLinks,
  headingLevel = 2,
  labels: ownLabels,
  locale = ourLocale,
  timeZone = ourTimeZone,
  className,
  onReset,
  ...props
}: SettingsProfileProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const Heading = `h${headingLevel}` as "h2";

  // What was saved here counts until the page hears of something newer.
  const [last, setLast] = useState<{ of: Profile; is: Profile; picture?: File | null }>();
  const known = last?.of === profile ? last : { of: profile, is: profile, picture: undefined };
  const [draft, setDraft] = useState<Profile>(profile);
  const [picture, setPicture] = useState<File | null>();
  const sent = useRef({ draft, picture });
  const write = (next: Partial<Profile>) => setDraft((now) => ({ ...now, ...next }));

  const rests = handleRestsUntil !== null;
  const handleState = useHandleCheck(draft.handle, known.is.handle, onCheckHandle);
  const isTaken = handleState === "taken";
  const isManaged = (field: keyof Profile) => managed?.fields.includes(field) ?? false;
  const isLocked = (field: keyof Profile) =>
    locked !== null || isManaged(field) || (field === "handle" && rests);
  const managedHint = (field: keyof Profile) => {
    if (!managed || !isManaged(field)) return null;
    const line = (
      <InlineMessage icon={<LockIcon />} className="text-muted-foreground">
        {labels.managedField(managed.by)}
      </InlineMessage>
    );
    // The links are a group of fields, and no Field.
    return field === "links" ? line : <FieldDescription render={<div />}>{line}</FieldDescription>;
  };

  let handleHint = labels.handleHint;
  if (rests) {
    const day = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone });
    handleHint = labels.handleRests(day.format(new Date(handleRestsUntil)));
  } else if (handleState === "free") handleHint = labels.free(draft.handle, known.is.handle);
  else if (handleState === "unknown") handleHint = labels.unchecked;

  return (
    <SettingsForm
      {...props}
      className={cn("wrap-break-word mx-auto max-w-3xl", className)}
      labels={{ ...labels, saved: onSave ? labels.saved : labels.sample }}
      values={{
        name: profile.name,
        nickname: profile.nickname,
        handle: profile.handle,
        job: profile.job,
        about: profile.about,
      }}
      onReset={(event) => {
        onReset?.(event);
        setDraft(known.is);
        setPicture(known.picture);
      }}
      action={async (_, options) => {
        sent.current = { draft, picture };
        const { picture: _old, ...values } = draft;
        const answer = await (onSave ?? pretendToSave)(
          { ...values, ...(picture !== undefined && { picture }) },
          options,
        );
        if (!answer || answer.ok) {
          const is = { ...sent.current.draft, ...answer?.data };
          setLast({ of: profile, is, picture: sent.current.picture });
        }
        return answer;
      }}
    >
      <SettingsPanelHeader>
        <SettingsPanelTitle render={<Heading />}>{title}</SettingsPanelTitle>
        {description && <SettingsPanelDescription>{description}</SettingsPanelDescription>}
      </SettingsPanelHeader>
      {locked && <SettingsPanelLock {...locked} />}
      <SettingsPanelBody>
        {managed && managed.fields.length > 0 && !locked && (
          <InlineMessage size="md" icon={<LockIcon />}>
            {labels.managed(managed.by, managed.ask)}
          </InlineMessage>
        )}
        <div className="grid min-w-0 grid-cols-1 gap-x-10 gap-y-6 @min-[40rem]/settings-panel:grid-cols-[minmax(0,1fr)_15rem]">
          <div className="flex min-w-0 flex-col gap-6">
            <Field name="picture" id="picture">
              <FieldLabel>{labels.picture}</FieldLabel>
              <AvatarUpload
                // From the first paint on: the Field names it only once the script is there.
                aria-label={labels.picture}
                personName={draft.name}
                src={known.is.picture}
                value={picture}
                onValueChange={setPicture}
                layout="beside"
                size="xl"
                readOnly={isLocked("picture")}
                locale={locale}
                labels={labels.upload}
              />
              <FieldError />
              {managedHint("picture")}
            </Field>
            <Field name="name" validate={(value) => (String(value).trim() ? null : labels.noName)}>
              <FieldLabel>{labels.name}</FieldLabel>
              <Input
                autoComplete="name"
                aria-required
                readOnly={isLocked("name")}
                value={draft.name}
                onValueChange={(name) => write({ name })}
              />
              <FieldError />
              {managedHint("name")}
            </Field>
            <Field name="nickname">
              <FieldLabel>{labels.nickname}</FieldLabel>
              <Input
                autoComplete="nickname"
                readOnly={isLocked("nickname")}
                value={draft.nickname}
                onValueChange={(nickname) => write({ nickname })}
              />
              <FieldError />
              {managedHint("nickname") || (
                <FieldDescription>{labels.nicknameHint}</FieldDescription>
              )}
            </Field>
            <Field
              name="handle"
              id="handle"
              invalid={isTaken || undefined}
              validate={(value) => (isHandle(String(value)) ? null : labels.handleShape)}
            >
              <FieldLabel>{labels.handle}</FieldLabel>
              <InputGroup>
                <InputGroupAddon>{site}</InputGroupAddon>
                <InputGroupInput
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  readOnly={isLocked("handle")}
                  value={draft.handle}
                  onValueChange={(handle) => write({ handle: handle.toLowerCase() })}
                />
                <InputGroupAddon align="end">
                  {handleState === "checking" && <Spinner label={labels.checking} />}
                  {handleState === "free" && (
                    <CheckIcon aria-hidden="true" className="text-success" />
                  )}
                </InputGroupAddon>
              </InputGroup>
              {isTaken ? <FieldError>{labels.taken(draft.handle)}</FieldError> : <FieldError />}
              {managedHint("handle") || (
                <FieldDescription aria-live="polite">{!isTaken && handleHint}</FieldDescription>
              )}
            </Field>
            <Field name="job">
              <FieldLabel>{labels.job}</FieldLabel>
              <Input
                autoComplete="organization-title"
                readOnly={isLocked("job")}
                value={draft.job}
                onValueChange={(job) => write({ job })}
              />
              <FieldError />
              {managedHint("job")}
            </Field>
            <Field
              name="about"
              validate={(value) => {
                const over = countText(String(value)) - maxAbout;
                return over > 0 ? labels.tooLong(over) : null;
              }}
            >
              <FieldLabel>{labels.about}</FieldLabel>
              <Textarea
                rows={4}
                readOnly={isLocked("about")}
                value={draft.about}
                onValueChange={(about) => write({ about })}
              />
              <CharacterCount
                max={maxAbout}
                // The last 20 are the ones to know about.
                threshold={1 - 20 / maxAbout}
                format={({ left }) => labels.aboutLeft(left)}
                limitLabel={labels.aboutLimit(maxAbout)}
                locale={locale}
                className="self-end"
              />
              <FieldError />
              {managedHint("about")}
            </Field>
            <fieldset className="flex min-w-0 flex-col gap-2">
              <legend className="wrap-anywhere mb-2 font-medium text-sm">{labels.links}</legend>
              <Repeater
                name="links"
                layout="row"
                columns={[1]}
                itemLabel={labels.link}
                footer={
                  <RepeaterAdd className="wrap-anywhere h-auto min-h-10 whitespace-normal">
                    {labels.addLink}
                  </RepeaterAdd>
                }
                empty={labels.noLinks}
                createItem={() => ""}
                defaultValue={known.is.links}
                max={maxLinks}
                disabled={isLocked("links")}
                onValueChange={(links) => write({ links })}
                labels={labels.repeater}
              >
                {(link, { name, update, index }) => (
                  <RepeaterItem>
                    <Field
                      name={name()}
                      validate={(value) =>
                        /^(https?:\/\/)?[^\s/.]+\.[^\s]+$/i.test(String(value).trim())
                          ? null
                          : labels.linkShape
                      }
                    >
                      <FieldLabel className="sr-only">{`${labels.link} ${index + 1}`}</FieldLabel>
                      <Input
                        autoComplete="url"
                        inputMode="url"
                        autoCapitalize="none"
                        spellCheck={false}
                        aria-required
                        value={link}
                        onValueChange={(next) => update(next)}
                      />
                      <FieldError />
                    </Field>
                  </RepeaterItem>
                )}
              </Repeater>
              {managedHint("links")}
            </fieldset>
          </div>
          <div className="min-w-0">
            <div className="sticky top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1.5rem)]">
              <ProfileCard
                profile={draft}
                picture={picture === undefined ? known.is.picture : picture}
                title={labels.preview}
                noName={labels.previewNoName}
              />
            </div>
          </div>
        </div>
      </SettingsPanelBody>
      <SettingsPanelFooter
        note={
          changed && (
            <SettingsLastChange
              at={changed.at}
              by={changed.by}
              // A sample has saved nothing.
              follow={onSave !== undefined}
              labels={{ changed: labels.changed, you: labels.you }}
              locale={locale}
              timeZone={timeZone}
            />
          )
        }
      />
    </SettingsForm>
  );
}
