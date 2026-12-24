import { Link } from "glowyx-ui";
import { FileText } from "lucide-react";

export default function LinkOutside() {
  return (
    <ul className="grid gap-2">
      <li>
        <Link href="https://www.w3.org/WAI/fundamentals/accessibility-intro/" external>
          An introduction to accessibility
        </Link>
      </li>
      <li>
        <Link href="https://www.w3.org/WAI/standards-guidelines/wcag/" newTab>
          The guidelines in full
        </Link>
      </li>
      <li>
        <Link href="#report" icon={<FileText />}>
          Our own report, as a PDF
        </Link>
      </li>
    </ul>
  );
}
