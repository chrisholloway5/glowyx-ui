import { cn } from "cn";
import {
  ChoiceCardDescription,
  ChoiceCardGroup,
  ChoiceCardTitle,
  CurrencyInput,
  DatePicker,
  DatePickerContent,
  DatePickerField,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldMark,
  Fieldset,
  FieldsetLegend,
  FileUpload,
  type FileUploadTask,
  FormGrid,
  FormGridItem,
  FormSection,
  FormSectionContent,
  FormSectionDescription,
  FormSectionHeader,
  FormSectionTitle,
  Input,
  NumberField,
  RadioCard,
  RadioGroup,
  Repeater,
  RepeaterAdd,
  RepeaterItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  TimeField,
  type UploadFile,
  useToday,
} from "glowyx-ui";
import type { ReactNode } from "react";
import type {
  Choice,
  EventValues,
  Hall,
  labels as ourLabels,
  sections as ourSections,
  TicketValues,
} from "./form-create-data";

export interface EventFieldsProps {
  values: EventValues;
  set: (change: Partial<EventValues>) => void;
  pictures: UploadFile[];
  setPictures: (pictures: UploadFile[]) => void;
  /** Without it the pictures go with the form. */
  upload: ((task: FileUploadTask) => Promise<unknown>) | undefined;
  kinds: readonly Choice[];
  halls: readonly Hall[];
  audiences: readonly Choice[];
  sections: typeof ourSections;
  heading: "h2";
  labels: typeof ourLabels;
  locale: string;
  currency: string;
}

/** How many places are on sale in all rows. */
export const onSaleIn = (tickets: readonly TicketValues[]) =>
  tickets.reduce((sum, { places }) => sum + (places ?? 0), 0);

/** What is wrong with a needed text, where the browser would use words of its own. */
const needs = (words: string) => (value: unknown) => (String(value ?? "").trim() ? null : words);

/** The sections of the form. Each change goes up at once, so that the preview and the draft have it. */
export function EventFields(props: EventFieldsProps) {
  const { values, set, kinds, halls, audiences, sections, labels, locale, currency } = props;
  const today = useToday();
  const hall = halls.find(({ value }) => value === values.hall);
  const onSale = onSaleIn(values.tickets);
  const isTooMany = hall !== undefined && onSale > hall.places;
  const number = new Intl.NumberFormat(locale);
  const part = { heading: props.heading };

  return (
    <>
      <Part {...part} {...sections.basics}>
        <FormGrid>
          <FormGridItem span="full">
            <Field name="title" validate={needs(labels.needsTitle)}>
              <FieldLabel>{labels.eventTitle}</FieldLabel>
              <Input
                aria-required
                autoComplete="off"
                maxLength={80}
                value={values.title}
                onValueChange={(title) => set({ title })}
              />
              <FieldError />
            </Field>
          </FormGridItem>
          <Field name="kind" validate={needs(labels.needsKind)}>
            <FieldLabel>{labels.kind}</FieldLabel>
            <Select
              items={kinds}
              value={values.kind}
              onValueChange={(kind) => set({ kind: kind as string | null })}
            >
              <SelectTrigger aria-required>
                <SelectValue placeholder={labels.chooseKind} />
              </SelectTrigger>
              <SelectContent>
                {kinds.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError />
          </Field>
          <FormGridItem span="full">
            <Field name="about">
              <FieldLabel>
                {labels.about} <FieldMark label={labels.optional} />
              </FieldLabel>
              <Textarea
                rows={3}
                maxLength={600}
                value={values.about}
                onValueChange={(about) => set({ about })}
              />
              <FieldDescription>{labels.aboutHint}</FieldDescription>
            </Field>
          </FormGridItem>
        </FormGrid>
      </Part>

      <Part {...part} {...sections.time}>
        <FormGrid>
          <Field
            name="day"
            validate={(day) =>
              !day ? labels.needsDay : today && String(day) < today ? labels.isPast : null
            }
          >
            <FieldLabel>{labels.day}</FieldLabel>
            <DatePicker
              locale={locale}
              min={today}
              value={values.day}
              onValueChange={(day) => set({ day })}
              labels={{ ...labels.date, outOfRange: labels.isPast }}
            >
              <DatePickerField />
              <DatePickerContent />
            </DatePicker>
            <FieldError />
          </Field>
          <Field name="begins" className="col-start-1!" validate={needs(labels.needsBegin)}>
            <FieldLabel>{labels.begins}</FieldLabel>
            <TimeField
              locale={locale}
              labels={labels.date}
              value={values.begins}
              onValueChange={(begins) => set({ begins })}
            />
            <FieldError />
          </Field>
          <Field
            name="ends"
            validate={(ends) =>
              ends && values.begins && String(ends) <= values.begins ? labels.endsBefore : null
            }
          >
            <FieldLabel>
              {labels.ends} <FieldMark label={labels.optional} />
            </FieldLabel>
            <TimeField
              locale={locale}
              labels={labels.date}
              value={values.ends}
              onValueChange={(ends) => set({ ends })}
            />
            <FieldError />
          </Field>
          <FormGridItem span="full">
            <Field name="hall" validate={needs(labels.needsHall)}>
              <FieldLabel>{labels.hall}</FieldLabel>
              <Select
                items={halls.map(({ value, label, places }) => ({
                  value,
                  label: labels.hallOption(label, number.format(places)),
                }))}
                value={values.hall}
                onValueChange={(hall) => set({ hall: hall as string | null })}
              >
                <SelectTrigger aria-required>
                  {/* The server and the browser may write a number differently. */}
                  <SelectValue suppressHydrationWarning placeholder={labels.chooseHall} />
                </SelectTrigger>
                <SelectContent>
                  {halls.map(({ value, label, places }) => (
                    <SelectItem key={value} value={value}>
                      {labels.hallOption(label, number.format(places))}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError />
            </Field>
          </FormGridItem>
        </FormGrid>
      </Part>

      <Part {...part} {...sections.tickets}>
        <Repeater
          name="tickets"
          min={1}
          max={8}
          itemLabel={labels.ticket}
          labels={labels.rows}
          createItem={(): TicketValues => ({ name: "", price: null, places: null })}
          value={values.tickets}
          onValueChange={(tickets) => set({ tickets })}
          footer={
            <div className="flex flex-wrap items-center justify-between gap-3">
              <RepeaterAdd className="w-auto">{labels.addTicket}</RepeaterAdd>
              <p
                className={cn(
                  "text-muted-foreground text-sm tabular-nums",
                  isTooMany && "font-medium text-destructive",
                )}
                // The server and the browser may write a number differently.
                suppressHydrationWarning
              >
                {labels.onSale(
                  onSale,
                  number.format(onSale),
                  hall ? number.format(hall.places) : null,
                )}
              </p>
            </div>
          }
        >
          {(ticket, { name, update }) => (
            <RepeaterItem>
              <FormGrid minField="10rem">
                <FormGridItem span="full">
                  <Field name={name("name")} validate={needs(labels.needsName)}>
                    <FieldLabel>{labels.ticketName}</FieldLabel>
                    <Input
                      aria-required
                      autoComplete="off"
                      maxLength={40}
                      value={ticket.name}
                      onValueChange={(name) => update({ name })}
                    />
                    <FieldError />
                  </Field>
                </FormGridItem>
                <Field name={name("price")} validate={needs(labels.needsPrice)}>
                  <FieldLabel>{labels.price}</FieldLabel>
                  <CurrencyInput
                    aria-required
                    currency={currency}
                    locale={locale}
                    value={ticket.price}
                    onValueChange={(price) => update({ price })}
                  />
                  <FieldError />
                </Field>
                <Field name={name("places")} validate={needs(labels.needsPlaces)}>
                  <FieldLabel>{labels.places}</FieldLabel>
                  <NumberField
                    aria-required
                    locale={locale}
                    decrementLabel={labels.less}
                    incrementLabel={labels.more}
                    min={1}
                    max={9999}
                    value={ticket.places}
                    onValueChange={(places) => update({ places })}
                  />
                  <FieldError />
                </Field>
              </FormGrid>
            </RepeaterItem>
          )}
        </Repeater>
      </Part>

      <Part {...part} {...sections.pictures}>
        <Field name="pictures">
          <FieldLabel>
            {labels.pictures} <FieldMark label={labels.optional} />
          </FieldLabel>
          <FileUpload
            accept="image/*"
            multiple
            maxFiles={6}
            maxSize={10_000_000}
            locale={locale}
            labels={labels.files}
            value={props.pictures}
            onValueChange={props.setPictures}
            upload={props.upload}
          />
          <FieldError />
        </Field>
      </Part>

      <Part {...part} {...sections.audience}>
        <Field name="audience">
          <Fieldset
            render={
              <RadioGroup
                value={values.audience}
                onValueChange={(audience) => set({ audience: String(audience) })}
              />
            }
          >
            <FieldsetLegend>{labels.audience}</FieldsetLegend>
            <ChoiceCardGroup>
              {audiences.map(({ value, label, description }) => (
                <RadioCard key={value} value={value} size="sm">
                  <ChoiceCardTitle>{label}</ChoiceCardTitle>
                  {description && <ChoiceCardDescription>{description}</ChoiceCardDescription>}
                </RadioCard>
              ))}
            </ChoiceCardGroup>
          </Fieldset>
        </Field>
      </Part>
    </>
  );
}

interface PartProps {
  title: ReactNode;
  text: ReactNode;
  heading: "h2";
  children: ReactNode;
}

/** A section: its title and explanation beside the fields where there is room, and over them elsewhere. */
function Part({ title, text, heading: Heading, children }: PartProps) {
  return (
    <FormSection layout="aside">
      <FormSectionHeader>
        <FormSectionTitle render={<Heading />} className="text-lg">
          {title}
        </FormSectionTitle>
        <FormSectionDescription>{text}</FormSectionDescription>
      </FormSectionHeader>
      <FormSectionContent>{children}</FormSectionContent>
    </FormSection>
  );
}
