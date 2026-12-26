import { SourceItem, Sources, SourcesList } from "glowyx-ui";

/** What a search of your own documents gave for a question. */
const passages = [
  {
    title: "Staff handbook",
    page: 12,
    score: 0.93,
    text: "Whoever travels for work can take the time spent on trains as working hours, if they work on the way. Time in a car counts only for the person who drives.",
  },
  {
    title: "Travel policy",
    page: 3,
    score: 0.81,
    text: "Trips of less than six hours are made by train. Exceptions need the word of the team lead, given before the ticket is bought. For trips abroad ask for an advance at least ten days ahead: the office pays it out on Tuesdays, and takes it off the first settlement that you hand in after the trip.",
  },
];

export default function SourcesPassages() {
  return (
    <section aria-labelledby="passages" className="w-full max-w-lg">
      <h3 id="passages" className="font-medium text-sm">
        Found in your documents
      </h3>
      <Sources open variant="list">
        <SourcesList>
          {passages.map(({ title, page, score, text }) => (
            <SourceItem
              key={title}
              title={title}
              href={`#${title.toLowerCase().replaceAll(" ", "-")}-${page}`}
              host={`Page ${page}`}
              score={score}
              quote={text}
            />
          ))}
        </SourcesList>
      </Sources>
    </section>
  );
}
