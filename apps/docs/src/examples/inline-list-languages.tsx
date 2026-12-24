import { InlineList } from "glowyx-ui";

const rows = [
  { locale: "en-GB", language: "English", items: ["France", "Portugal", "Ireland"] },
  { locale: "es", language: "Español", items: ["Francia", "Portugal", "Irlanda"] },
  { locale: "de", language: "Deutsch", items: ["Frankreich", "Portugal", "Irland"] },
  { locale: "ja", language: "日本語", items: ["フランス", "ポルトガル", "アイルランド"] },
];

export default function InlineListLanguages() {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm">
      {rows.map(({ locale, language, items }) => (
        <div key={locale} lang={locale} className="col-span-2 grid grid-cols-subgrid">
          <dt className="text-muted-foreground">{language}</dt>
          <dd>
            <InlineList locale={locale} items={items} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
