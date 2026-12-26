import { SourceItem, Sources, SourcesList, SourcesTrigger } from "glowyx-ui";

export default function SourcesBasic() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3 text-sm">
      <p>
        The night train to Porto leaves at 21:43 and has sleeping cars from Thursday to Sunday. Book
        a bed by noon of the day before.
      </p>
      <Sources>
        <SourcesTrigger />
        <SourcesList>
          <SourceItem title="Night trains, summer timetable" href="https://trains.example/night" />
          <SourceItem title="Sleeping cars and beds" href="https://trains.example/sleeping" />
          <SourceItem title="Seven nights on seven trains" href="https://journal.example/seven" />
          <SourceItem href="https://www.example.org/forum/porto/booking" />
        </SourcesList>
      </Sources>
    </div>
  );
}
