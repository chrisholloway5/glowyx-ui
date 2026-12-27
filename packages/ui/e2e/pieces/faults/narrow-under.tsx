/** What lies on the half of a number lets it through, so people see that half and no more. */
export default function NarrowUnder() {
  return (
    <div className="relative h-8 w-20 text-center text-4xl leading-16">
      <div className="absolute inset-0 overflow-hidden">42</div>
      <div className="absolute inset-0 border bg-primary/10" />
    </div>
  );
}
