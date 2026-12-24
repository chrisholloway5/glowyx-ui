const texts = [
  { dir: "ltr", lang: "en", title: "Evening ferry", text: "Leaves at 19:40 from the east pier." },
  { dir: "rtl", lang: "ar", title: "عبّارة المساء", text: "تغادر الساعة 19:40 من الرصيف الشرقي." },
];

export default function EffectShadowsRightToLeft() {
  return (
    <div className="grid w-full max-w-xl gap-12 pb-6 sm:grid-cols-2">
      {texts.map(({ dir, lang, title, text }) => (
        <div
          key={dir}
          dir={dir}
          lang={lang}
          className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-long-4"
        >
          <p className="font-medium">{title}</p>
          <p className="mt-1 text-muted-foreground text-sm">{text}</p>
        </div>
      ))}
    </div>
  );
}
