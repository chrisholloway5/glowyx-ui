import { VariantMatrix } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const values = (count: number, name: string) =>
  Array.from({ length: count }, (_, i) => ({ value: `${name}${i + 1}` }));
const options = [
  { name: "Size", values: values(12, "S") },
  { name: "Colour", values: values(40, "C") },
];
const variants = values(40, "C").flatMap(({ value: Colour }) =>
  values(12, "S").map(({ value: Size }) => ({
    id: `${Colour}-${Size}`,
    options: { Colour, Size },
    stock: 50,
  })),
);

function App() {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        document.title = new FormData(event.currentTarget).getAll("lines").join();
      }}
    >
      <VariantMatrix
        name="lines"
        locale="en-IE"
        options={options}
        variants={variants}
        maxHeight={360}
      />
      <button type="submit">Order</button>
    </form>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
