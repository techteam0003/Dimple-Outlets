import type { SVGProps } from 'react';

export function DriveYardLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 50"
      width="120"
      height="30"
      {...props}
    >
      <style>
        {
          '.logo-text { font-family: var(--font-space-grotesk), sans-serif; font-size: 38px; font-weight: 700; }'
        }
      </style>
      <text
        x="0"
        y="35"
        className="logo-text fill-primary"
      >
        Drive
      </text>
      <text
        x="95"
        y="35"
        className="logo-text fill-foreground"
      >
        Yard
      </text>
    </svg>
  );
}
