import { AddressDisplay } from "glowyx-ui";

const bristol = {
  name: "Tom Ashby",
  line1: "4 Quayside Row",
  city: "Bristol",
  postalCode: "BS1 4ST",
  country: "GB",
};
const cairo = {
  name: "ليلى منصور",
  line1: "12 شارع النخيل",
  city: "القاهرة",
  postalCode: "11511",
  country: "EG",
};

export function Lines() {
  return <AddressDisplay address={bristol} locale="en" />;
}

export function Inline() {
  return (
    <div id="room" style={{ width: 400 }}>
      <AddressDisplay address={bristol} locale="en" layout="inline" />
    </div>
  );
}

export function Foreign() {
  return <AddressDisplay address={cairo} locale="en" />;
}
