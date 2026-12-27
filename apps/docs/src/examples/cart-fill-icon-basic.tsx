import { CartFillIcon } from "glowyx-ui";

const carts = [
  [0, "Nothing yet"],
  [1, "One book"],
  [4, "Four books"],
  [6, "Six books"],
] as const;

export default function CartFillIconBasic() {
  return (
    <ul className="grid gap-3 text-sm">
      {carts.map(([count, words]) => (
        <li key={count} className="flex items-center gap-2">
          <CartFillIcon count={count} />
          {words}
        </li>
      ))}
    </ul>
  );
}
