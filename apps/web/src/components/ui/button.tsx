import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { LoaderCircle } from "lucide-react";
import { Slot } from "radix-ui";

// Adaptado de shadcn al design system: todo lo que se toca mide al menos `tap`, y el
// foco es el anillo común de styles.css. Al pulsarlo se hunde un poco (M17): responde al
// dedo en cuanto baja, no cuando sube.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-transparent bg-clip-padding text-body font-medium whitespace-nowrap transition-[transform,background-color,color,border-color] duration-(--dur-press) ease-out select-none active:not-aria-[haspopup]:scale-[0.97] motion-reduce:active:scale-100 disabled:pointer-events-none disabled:not-aria-busy:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: "bg-accent text-on-accent hover:bg-accent/90",
        outline:
          "border-line-strong bg-surface-raised text-ink hover:bg-surface-sunken aria-expanded:bg-surface-sunken",
        ghost: "text-ink hover:bg-surface-sunken aria-expanded:bg-surface-sunken",
        link: "text-brand underline-offset-4 hover:underline",
        // Para lo que no se deshace, como borrar.
        destructive: "bg-destructive text-on-brand hover:bg-destructive/90",
      },
      size: {
        default: "h-tap px-4",
        icon: "size-tap",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

// `pending`: mientras se guarda, un círculo que gira delante del texto («Guardando…»), que
// aparece creciendo un poco, nunca desde cero.
function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  pending = false,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    pending?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      aria-busy={pending || undefined}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {pending && !asChild && (
        <LoaderCircle
          aria-hidden="true"
          className="animate-in duration-(--dur-fast) ease-out fade-in-0 zoom-in-75 motion-safe:animate-spin"
        />
      )}
      {children}
    </Comp>
  );
}

export { Button, buttonVariants };
