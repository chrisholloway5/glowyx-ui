/** It has a ring, and the box around it cuts all of it off. */
export default function FocusClipped() {
  return (
    <div className="overflow-hidden rounded-md">
      <button
        type="button"
        className="block w-full p-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Cut off
      </button>
    </div>
  );
}
