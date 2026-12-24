import { CountrySelect, Field, FieldLabel } from "glowyx-ui";

const languages = [
  { code: "de", label: "Land", placeholder: "Land wählen", empty: "Kein Land gefunden" },
  { code: "es", label: "País", placeholder: "Elige un país", empty: "No hay ningún país" },
  { code: "ja", label: "国", placeholder: "国を選択", empty: "見つかりません" },
];

export default function CountrySelectLanguage() {
  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-3">
      {languages.map(({ code, label, placeholder, empty }) => (
        <Field key={code} lang={code} name={`country-${code}`}>
          <FieldLabel>{label}</FieldLabel>
          <CountrySelect
            locale={code}
            defaultValue="AT"
            placeholder={placeholder}
            labels={{ empty, open: placeholder }}
          />
        </Field>
      ))}
    </div>
  );
}
