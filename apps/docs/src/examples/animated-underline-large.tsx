import { AnimatedUnderline } from "glowyx-ui";
import { ArrowUpRight } from "lucide-react";

const projects = ["A house for two pianos", "The market hall, repaired", "Forty-one benches"];

export default function AnimatedUnderlineLarge() {
  return (
    <ul className="w-full max-w-2xl">
      {projects.map((project) => (
        <li key={project} className="border-border border-t last:border-b">
          <a
            href={`#${project.toLowerCase().replaceAll(/\W+/g, "-")}`}
            className="flex items-center gap-4 rounded-md py-5 font-bold font-stretch-expanded text-2xl tracking-tight focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:text-4xl"
          >
            <span className="flex-1">
              <AnimatedUnderline thickness="medium">{project}</AnimatedUnderline>
            </span>
            <ArrowUpRight aria-hidden="true" className="size-7 shrink-0 rtl:-scale-x-100" />
          </a>
        </li>
      ))}
    </ul>
  );
}
