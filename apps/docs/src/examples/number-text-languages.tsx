import { NumberText } from "glowyx-ui";

const languages = [
  { locale: "de-DE", name: "Deutsch" },
  { locale: "hi-IN", name: "हिन्दी" },
  { locale: "ar-EG", name: "العربية" },
];

export default function NumberTextLanguages() {
  return (
    <ul className="w-full max-w-md divide-y divide-border text-sm">
      {languages.map(({ locale, name }) => (
        <li
          key={locale}
          lang={locale}
          className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3"
        >
          <span className="w-20 text-muted-foreground">{name}</span>
          <NumberText value={-1284000.5} locale={locale} />
          <NumberText value={1284000} locale={locale} compact />
          <NumberText value={0.42} locale={locale} percent />
          <NumberText value={12} locale={locale} unit="kilometer" />
        </li>
      ))}
    </ul>
  );
}
