/* Shared aspect ratio components for composing application interfaces. */
"use client"

import { AspectRatio as AspectRatioPrimitive } from "radix-ui"

/** Render the aspect ratio using AspectRatioPrimitive.Root. */
function AspectRatio({
  ...props
}: React.ComponentProps<typeof AspectRatioPrimitive.Root>) {
  return <AspectRatioPrimitive.Root data-slot="aspect-ratio" {...props} />
}

export { AspectRatio }
