import { RecordViewers, type Viewer } from "glowyx-ui";
import { useState } from "react";

const ana: Viewer = { id: "ana", name: "Ana Silva", doing: "writing", part: "address" };
const ben: Viewer = { id: "ben", name: "Ben Okafor", doing: "reading", part: "address" };
const long: Viewer = {
  id: "long",
  name: "Maximiliana-Alexandrowitschewskaja Featherstonehaugh",
  doing: "writing",
  part: "address",
};

export function Leaving() {
  const [viewers, setViewers] = useState([ana, ben]);
  return (
    <div style={{ padding: 24 }}>
      <RecordViewers viewers={viewers} parts={{ address: "Address" }} onGoTo={() => {}} />
      <button type="button" onClick={() => {}}>
        After
      </button>
      {/* Somebody else's doing: nobody presses anything here. */}
      <div data-testid="leave" onPointerEnter={() => setViewers([])}>
        Everybody leaves
      </div>
    </div>
  );
}

export function Narrow() {
  return (
    <div style={{ width: 260 }}>
      <RecordViewers viewers={[long, ana, ben]} parts={{ address: "Address" }} onGoTo={() => {}} />
    </div>
  );
}

const many: Viewer[] = Array.from({ length: 60 }, (_, at) => ({
  id: String(at),
  name: at % 3 === 1 ? `نور ${at}` : `Person ${at}`,
  doing: at % 5 === 0 ? "writing" : "reading",
}));

export function Many() {
  return (
    <div style={{ padding: 12 }}>
      <RecordViewers viewers={many} />
    </div>
  );
}
