/* Shared spinner components for composing application interfaces. */
import { Loader2Icon } from "lucide-react"

import { cn } from "@/lib/utils"

/** Render the spinner using Loader2Icon. */
function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <Loader2Icon
      role="status"
      aria-label="Loading"
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  )
}

export { Spinner }
