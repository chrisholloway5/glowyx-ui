import type { DateLabels, DialogContentProps, LoadMoreLabels, NumberFieldProps } from "glowyx-ui";

/** What the components say in one language. */
export interface Words {
  locale: string;
  dates: DateLabels;
  dialog: Required<Pick<DialogContentProps, "closeLabel">>;
  loadMore: { labels: LoadMoreLabels };
  numberField: Required<Pick<NumberFieldProps, "decrementLabel" | "incrementLabel">>;
}

export const de: Words = {
  locale: "de-DE",
  dates: {
    today: "Heute",
    previousMonth: "Vorheriger Monat",
    nextMonth: "Nächster Monat",
    previousYear: "Vorheriges Jahr",
    nextYear: "Nächstes Jahr",
    chooseMonth: "Monat wählen",
    chooseYear: "Jahr wählen",
    chooseDate: "Datum wählen",
    changeDate: (date) => `Datum ändern, ${date}`,
    startDate: "Beginn",
    endDate: "Ende",
    to: "bis",
    range: (start, end) => `${start} bis ${end}`,
    week: (week) => `Woche ${week}`,
    selected: "ausgewählt",
    unavailable: "nicht verfügbar",
    empty: "Leer",
    clear: "Löschen",
    apply: "Übernehmen",
    cancel: "Abbrechen",
  },
  dialog: { closeLabel: "Schließen" },
  loadMore: {
    labels: {
      load: "Mehr laden",
      loading: "Lädt",
      retry: "Noch einmal versuchen",
      error: "Das hat nicht geklappt.",
      end: "Das ist alles",
      count: (loaded, total) => (total ? `${loaded} von ${total}` : `${loaded} geladen`),
      added: (added) => `${added} weitere geladen`,
    },
  },
  numberField: { decrementLabel: "Weniger", incrementLabel: "Mehr" },
};

/** The components are in English already. */
export const en: Partial<Words> = { locale: "en-GB" };
