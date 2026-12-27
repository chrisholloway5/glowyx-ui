import type { DateLabels, DialogContentProps, NumberFieldProps, PagerLabels } from "glowyx-ui";

/** What the components say in one language. */
export interface Words {
  locale: string;
  dates: DateLabels;
  dialog: Required<Pick<DialogContentProps, "closeLabel">>;
  numberField: Required<Pick<NumberFieldProps, "decrementLabel" | "incrementLabel">>;
  pager: { label: string; labels: PagerLabels };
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
  numberField: { decrementLabel: "Weniger", incrementLabel: "Mehr" },
  pager: {
    label: "Seiten",
    labels: {
      previous: "Zurück",
      next: "Weiter",
      page: (page) => `Seite ${page}`,
      position: (page, pageCount) => `${page} von ${pageCount}`,
      announcement: (page, pageCount) => `Seite ${page} von ${pageCount}`,
      more: "Weitere Seiten",
      range: (from, to, total) => `${from} bis ${to} von ${total}`,
      empty: "Keine Einträge",
      pageSize: "Einträge pro Seite",
      jump: "Gehe zu Seite",
      jumpButton: "Los",
    },
  },
};

/** The components are in English already. */
export const en: Partial<Words> = { locale: "en-GB" };
