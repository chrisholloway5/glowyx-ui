import { RatingDisplay } from "glowyx-ui";

const kettles = [
  { name: "Steel kettle, 1.7 litres", rating: 4.3, reviews: 128 },
  { name: "Glass kettle, 1.2 litres", rating: 3.8, reviews: 2046 },
  { name: "Travel kettle, 0.5 litres", rating: 4.9, reviews: 17 },
];

export default function RatingDisplayExample() {
  return (
    <ul className="flex flex-col gap-4">
      {kettles.map(({ name, rating, reviews }) => (
        <li key={name} className="flex flex-col gap-1">
          <span className="font-medium text-sm">{name}</span>
          <RatingDisplay value={rating} count={reviews} size="sm" showValue locale="en-US" />
        </li>
      ))}
    </ul>
  );
}
