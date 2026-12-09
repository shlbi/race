/* Observe the viewport breakpoint used by mobile controls. */
import * as React from "react"

const MOBILE_BREAKPOINT = 768

/** Expose whether the viewport is below the mobile breakpoint. */
export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(/* Initialize the viewport state and subscribe to breakpoint changes. */ () => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    /** Recalculate mobile layout state from the current viewport width. */
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    }
    mql.addEventListener("change", onChange)
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)
    return /* Unsubscribe from the media query when the component unmounts. */ () => mql.removeEventListener("change", onChange)
  }, [])

  return !!isMobile
}
