import {
  AnimatedArrowRightIcon,
  AnimatedArrowUpIcon,
  AnimatedChevronRightIcon,
  Button,
} from "glowyx-ui";

export default function AnimatedArrowsRightToLeft() {
  return (
    <div dir="rtl" lang="ar" className="flex flex-wrap justify-center gap-3">
      <Button>
        التالي <AnimatedArrowRightIcon />
      </Button>
      <Button variant="outline">
        عرض الكل <AnimatedChevronRightIcon />
      </Button>
      {/* Up is up in every language. */}
      <Button variant="ghost">
        <AnimatedArrowUpIcon /> إلى الأعلى
      </Button>
    </div>
  );
}
