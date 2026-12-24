import { useState } from "react";

/** The rest of the text comes with the button under it. */
export default function SoundFolded() {
  const [open, setOpen] = useState(false);
  return (
    <div className="w-64">
      <div id="sound-folded" className={open ? undefined : "h-12 overflow-hidden"}>
        <p>The boat is out of the water.</p>
        <p>Two planks are new.</p>
        <p>The paint comes next week.</p>
      </div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="sound-folded"
        onClick={() => setOpen(!open)}
        className="min-h-6 underline"
      >
        {open ? "Less" : "More"}
      </button>
    </div>
  );
}
