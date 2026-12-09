/* Shared skeleton components for composing application interfaces. */
import { cn } from "@/lib/utils"

/** Render the skeleton using div. */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-accent", className)}
      {...props}
    />
  )
}

export { Skeleton }
