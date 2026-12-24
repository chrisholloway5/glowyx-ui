// Stands in for the button that shadcn init writes: the same exports, variants and sizes.
import { Button as BaseButton } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

const buttonVariants = cva("inline-flex", {
  variants: {
    variant: { default: "", outline: "", secondary: "", ghost: "", destructive: "", link: "" },
    size: {
      default: "h-8",
      xs: "h-6",
      sm: "h-7",
      lg: "h-9",
      icon: "size-8",
      "icon-xs": "size-6",
      "icon-sm": "size-7",
      "icon-lg": "size-9",
    },
  },
});

type Props = BaseButton.Props & VariantProps<typeof buttonVariants>;

function Button({ variant = "default", size = "default", ...props }: Props) {
  return <BaseButton className={buttonVariants({ variant, size })} {...props} />;
}

export { Button, buttonVariants };
