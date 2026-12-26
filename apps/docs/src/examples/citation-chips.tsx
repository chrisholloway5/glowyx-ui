import { Citation } from "glowyx-ui";
import { FileTextIcon } from "lucide-react";

export default function CitationChips() {
  return (
    <p className="max-w-md leading-loose">
      You may cancel within fourteen days
      <Citation
        variant="chip"
        source={{
          title: "Your rights when you buy online",
          href: "https://rights.example/online",
          quote: "You have fourteen days from the day the goods arrive.",
        }}
      />
      and send the goods back at the shop’s cost.
      <Citation
        variant="chip"
        label="Terms, page 3"
        source={{
          title: "Terms.pdf",
          host: "Page 3",
          icon: <FileTextIcon />,
          quote: "We pay for the way back.",
        }}
      />
    </p>
  );
}
