/** How tall the figure is that stands in drawings, in centimetres. */
export const TALL = 170;

/** Somebody of 1.70 m, for the inside of an SVG with a unit to the centimetre. They stand on 0,0. */
export function Figure({ x, y, className }: { x: number; y: number; className?: string }) {
  return (
    <g transform={`translate(${x} ${y})`} className={className}>
      <circle cy={-155} r={15} />
      <path d="M-22 -95q0 -38 22 -38t22 38v28h-8v67h-28v-67h-8z" />
    </g>
  );
}
