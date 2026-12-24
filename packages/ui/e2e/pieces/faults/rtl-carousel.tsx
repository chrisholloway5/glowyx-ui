/** The second slide should show. From right to left the row moves the wrong way, and nothing does. */
export default function RtlCarousel() {
  return (
    <div className="w-60 overflow-hidden">
      <div className="flex" style={{ transform: "translateX(-100%)" }}>
        {["First story", "Second story", "Third story"].map((story) => (
          <p key={story} className="w-full shrink-0">
            {story}
          </p>
        ))}
      </div>
    </div>
  );
}
