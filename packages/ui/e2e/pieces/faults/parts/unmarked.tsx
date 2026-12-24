/** Stands in for a component of the library that forgot its data-slot. */
export function Unmarked({ className = "" }: { className?: string }) {
  return <i className={`inline-flex ${className}`}>unmarked</i>;
}
