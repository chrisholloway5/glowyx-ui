import { ObjectDiff } from "glowyx-ui";

const before = {
  delivery: { town: "Lisbon", street: "Rua das Flores 4" },
  total: 49,
  coupon: "SPRING",
};
const after = {
  delivery: { town: "Porto", street: "Rua das Flores 4" },
  total: 58,
  note: "Ring twice",
};

export default function ObjectDiffBasic() {
  return <ObjectDiff before={before} after={after} className="w-full max-w-lg" />;
}
