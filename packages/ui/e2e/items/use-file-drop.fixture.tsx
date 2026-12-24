import { useFileDrop } from "glowyx-ui";
import { useRef, useState } from "react";

export function Page() {
  const area = useRef<HTMLDivElement>(null);
  const [got, setGot] = useState("nothing");
  const [flips, setFlips] = useState(0);
  const { over, fits } = useFileDrop(area, {
    accept: "text/plain",
    folders: true,
    onFiles: (files, { source, refused }) =>
      setGot(
        `${source}: ${files.map((file) => file.webkitRelativePath || file.name)} not ${refused.map((file) => file.name)}`,
      ),
  });
  const [was, setWas] = useState(over);
  if (was !== over) {
    setWas(over);
    setFlips(flips + 1);
  }
  return (
    <div>
      <div
        ref={area}
        data-testid="area"
        style={{ width: 300, height: 200, padding: 20, background: "#eee" }}
      >
        <p style={{ height: 60, background: "#ddd" }}>One</p>
        <p style={{ height: 60, background: "#ccc" }}>Two</p>
      </div>
      <p data-testid="beside" style={{ height: 80 }}>
        Beside
      </p>
      <output data-testid="over">{`${over} ${fits}`}</output>
      <output data-testid="flips">{flips}</output>
      <output data-testid="got">{got}</output>
    </div>
  );
}
