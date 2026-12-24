import { ShowMore } from "glowyx-ui";

const reviews = [
  {
    name: "Ana Silva",
    text: "The room was quiet and the bed was good. What I liked most was the breakfast: bread from the bakery next door, eggs as you ask for them, and nobody hurries you. The lift was out of order on two of the four days, which was no trouble for us on the first floor but would have been for others. We would come back in spring, when the garden is open.",
  },
  {
    name: "Jonas Berg",
    text: "Close to the station, clean, friendly. Everything we needed.",
  },
  {
    name: "Mei Tanaka",
    text: "We came with two small children. The staff brought a cot before we had asked and found us a table by the window every morning. The bathroom is narrow, and the shower takes a while to get warm. In the evening there is music from the square until eleven, so ask for a room to the garden if you go to bed early.",
  },
];

export default function ShowMoreReviews() {
  return (
    <ul className="w-full max-w-md divide-y divide-border">
      {reviews.map(({ name, text }) => (
        <li key={name} className="py-4 first:pt-0 last:pb-0">
          <h4 className="mb-1 font-medium text-sm">{name}</h4>
          {/* The second one fits, so it has no button. */}
          <ShowMore lines={3} size="sm" hiddenLabel={`of the review by ${name}`}>
            <p className="text-muted-foreground text-sm">{text}</p>
          </ShowMore>
        </li>
      ))}
    </ul>
  );
}
