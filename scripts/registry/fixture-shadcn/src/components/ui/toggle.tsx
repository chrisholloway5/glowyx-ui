// Stands in for shadcn's toggle: the same exports, variants and sizes, and none of the ones ours adds.
import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { cva, type VariantProps } from "class-variance-authority";

const toggleVariants = cva("inline-flex", {
  variants: {
    variant: { default: "", outline: "" },
    size: { default: "h-8", sm: "h-7", lg: "h-9" },
  },
});

type Props = BaseToggle.Props & VariantProps<typeof toggleVariants>;

function Toggle({ variant = "default", size = "default", ...props }: Props) {
  return <BaseToggle className={toggleVariants({ variant, size })} {...props} />;
}

export { Toggle, toggleVariants };
