import { ReviewCard, ReviewCardBody, ReviewCardFacts, ReviewCardHeader } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const long = "It has kept the wind out all winter, on the bike and on foot. ".repeat(20);
const word = "Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichen";

function App() {
  return (
    <div style={{ width: 340 }}>
      <ReviewCard rating={5} title="Short" author="Mara K." date="2026-11-03">
        <ReviewCardHeader />
        <ReviewCardFacts facts={[{ label: word, value: word }]} />
        <ReviewCardBody>Good.</ReviewCardBody>
      </ReviewCard>
      <ReviewCard rating={4} title="Long" author="Jonas Berg" date="2026-11-03">
        <ReviewCardHeader />
        <ReviewCardBody>{long}</ReviewCardBody>
      </ReviewCard>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
