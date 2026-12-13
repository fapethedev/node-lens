import * as React from "react"

export function CyberMark({
  className,
  size = 20,
}: {
  className?: string
  size?: number
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Gothic pointed arch outer frame */}
      <path
        d="M12 2L19.5 7.5V15.5L12 22L4.5 15.5V7.5L12 2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="miter"
      />
      {/* Inner lancet diamond optical aperture */}
      <path
        d="M12 5.5L16.5 11.5L12 18.5L7.5 11.5L12 5.5Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      {/* Crosshair ticks */}
      <path
        d="M3 11.5H7.5M16.5 11.5H21M12 2V5.5M12 18.5V22"
        stroke="currentColor"
        strokeWidth="1.1"
        opacity="0.7"
      />
      {/* Arterial crimson optical node */}
      <rect x="10.25" y="9.75" width="3.5" height="3.5" fill="#b11226" />
    </svg>
  )
}
