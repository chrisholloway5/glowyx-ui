const quotes = [
  {
    dir: "ltr",
    lang: "en",
    text: "We mended the net on the quay and the sea waited.",
    from: "A fisherman in Whitby",
  },
  {
    dir: "rtl",
    lang: "he",
    text: "תיקנו את הרשת על הרציף, והים חיכה.",
    from: "דייג ביפו",
  },
];

export default function EffectLinesQuote() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      {quotes.map(({ dir, lang, text, from }) => (
        <figure
          key={dir}
          dir={dir}
          lang={lang}
          className="edge-thick-start rounded-lg bg-card py-4 ps-6 pe-4 text-card-foreground"
        >
          <blockquote>{text}</blockquote>
          <figcaption className="mt-2 text-muted-foreground text-sm">{from}</figcaption>
        </figure>
      ))}
    </div>
  );
}
