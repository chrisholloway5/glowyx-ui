import { CorrelationMatrix } from "glowyx-ui";

const names = ["Price", "Rating", "Delivery days", "Returns", "Repeat orders", "Photos"];

const matrix = [
  [1, 0.34, 0.08, -0.21, -0.46, 0.29],
  [0.34, 1, -0.58, -0.74, 0.66, 0.41],
  [0.08, -0.58, 1, 0.52, -0.49, -0.04],
  [-0.21, -0.74, 0.52, 1, -0.61, -0.37],
  [-0.46, 0.66, -0.49, -0.61, 1, 0.18],
  [0.29, 0.41, -0.04, -0.37, 0.18, 1],
];

export default function CorrelationMatrixBasic() {
  return (
    <CorrelationMatrix
      names={names}
      matrix={matrix}
      label="What goes together in the shop"
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
