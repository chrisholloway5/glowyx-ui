import {
  AnimatedArrowDownIcon,
  AnimatedArrowLeftIcon,
  AnimatedArrowLeftRightIcon,
  AnimatedArrowRightIcon,
  AnimatedArrowUpDownIcon,
  AnimatedArrowUpIcon,
  AnimatedArrowUpRightIcon,
  AnimatedChevronDownIcon,
  AnimatedChevronRightIcon,
  AnimatedChevronsUpDownIcon,
  AnimatedCornerDownLeftIcon,
  AnimatedExternalLinkIcon,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type animatedArrows from "../content/items/animated-arrows.ts";

const icons = {
  ArrowRight: AnimatedArrowRightIcon,
  ArrowLeft: AnimatedArrowLeftIcon,
  ArrowUp: AnimatedArrowUpIcon,
  ArrowDown: AnimatedArrowDownIcon,
  ArrowUpRight: AnimatedArrowUpRightIcon,
  ExternalLink: AnimatedExternalLinkIcon,
  CornerDownLeft: AnimatedCornerDownLeftIcon,
  ChevronRight: AnimatedChevronRightIcon,
  ChevronDown: AnimatedChevronDownIcon,
  ChevronsUpDown: AnimatedChevronsUpDownIcon,
  ArrowLeftRight: AnimatedArrowLeftRightIcon,
  ArrowUpDown: AnimatedArrowUpDownIcon,
};

export default function AnimatedArrowsVariant({
  icon,
  ...props
}: CombinationOf<typeof animatedArrows>) {
  const Icon = icons[icon];
  return <Icon {...props} />;
}
