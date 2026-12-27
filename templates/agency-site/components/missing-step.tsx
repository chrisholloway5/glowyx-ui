/** A stair whose fourth step isn't there, and the ball that fell through. An ornament. */
export function MissingStep() {
  return (
    <svg viewBox="0 0 640 420" aria-hidden="true" className="w-full rtl:-scale-x-100">
      <path d="M0 60H110V120H200V180H290V240H380V420H0z" className="fill-foreground" />
      <path
        d="M380 240h90v60h-90z"
        fill="none"
        stroke="currentcolor"
        strokeWidth="3"
        strokeDasharray="9 9"
      />
      <path d="M470 300H560V360H640V420H470z" className="fill-foreground" />
      <circle cx="425" cy="397" r="23" fill="var(--lime)" stroke="currentcolor" strokeWidth="3" />
      <path d="M380 420h90" stroke="currentcolor" strokeWidth="3" />
    </svg>
  );
}
