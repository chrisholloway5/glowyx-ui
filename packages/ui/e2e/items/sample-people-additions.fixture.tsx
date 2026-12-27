import { SocialPersonLine, socialPeople } from "../../src/components/ui/sample-people-additions.js";

const person = socialPeople.find(({ lang }) => lang === "ar");

/** A name from right to left in an English sentence: as a line, set off, and as one shouldn't write it. */
export function Sentences() {
  if (!person) return null;
  return (
    <>
      <p data-name="line">
        <SocialPersonLine person={person} />, 3 others and you
      </p>
      <p data-name="set off">
        <bdi lang={person.lang}>{person.name}</bdi>, 3 others and you
      </p>
      <p data-name="bare">{person.name}, 3 others and you</p>
      <p dir="rtl" data-name="handle">
        <SocialPersonLine person={person} detail="handle" />
      </p>
    </>
  );
}
