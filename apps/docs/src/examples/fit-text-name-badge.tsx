import { FitText } from "glowyx-ui";

const guests = [
  { name: "Jo Li", from: "Print room" },
  { name: "Maximiliane Oberhuber-Castellanos", from: "Translation" },
];

export default function FitTextNameBadge() {
  return (
    <ul className="flex flex-wrap justify-center gap-4">
      {guests.map(({ name, from }) => (
        <li
          key={name}
          className="flex h-32 w-60 flex-col justify-center rounded-xl border border-border bg-card px-5 text-card-foreground"
        >
          <div className="font-semibold text-3xl">
            <FitText grow={false}>{name}</FitText>
          </div>
          <p className="mt-1 text-muted-foreground text-sm">{from}</p>
        </li>
      ))}
    </ul>
  );
}
