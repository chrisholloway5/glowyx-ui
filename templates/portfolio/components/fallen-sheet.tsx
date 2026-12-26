/** The picture for a wrong address: two nails, the place where a sheet hung, and the sheet on the floor. */
export function FallenSheet() {
  return (
    <svg viewBox="0 0 420 330" fill="none" className="h-auto w-full" aria-hidden="true">
      <path d="M0 24.5h420M0 308.5h420" className="stroke-border" />
      <path
        d="M48 36h132v180H48z"
        className="stroke-muted-foreground"
        strokeWidth="1.5"
        strokeDasharray="5 6"
      />
      <g className="fill-foreground">
        <circle cx="62" cy="50" r="3.5" />
        <circle cx="166" cy="50" r="3.5" />
      </g>
      {/* A printed sheet has its own colours, by day and by night. */}
      <g transform="translate(236 288) rotate(-83) scale(.92)">
        <path d="M0 0h132v180H0z" fill="#f3e3c3" />
        <circle cx="80" cy="82" r="32" fill="#d9432a" />
        <path d="M0 96c22-9 44-9 66 0s44 9 66 0v84H0z" fill="#1f6f78" />
        <path d="M14 162h48" stroke="#f3e3c3" strokeWidth="3" />
      </g>
    </svg>
  );
}
