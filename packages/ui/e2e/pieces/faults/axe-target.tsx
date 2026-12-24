/** Two links too small to hit, side by side. */
export default function AxeTarget() {
  return (
    <div className="flex text-[10px] leading-none">
      <button type="button" className="size-3 bg-black text-white">
        a
      </button>
      <button type="button" className="size-3 bg-black text-white">
        b
      </button>
    </div>
  );
}
