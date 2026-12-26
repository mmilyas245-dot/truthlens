export function SolarLoader({ size = 56 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label="Loading" fill="none">
      <g className="sun-spin" style={{ transformOrigin: "32px 32px" }} stroke="#F5A623" strokeWidth="3.5" strokeLinecap="round">
        <path d="M32 4v8M32 52v8M4 32h8M52 32h8M12 12l5.5 5.5M46.5 46.5L52 52M12 52l5.5-5.5M46.5 17.5L52 12" />
      </g>
      <circle cx="32" cy="32" r="14" fill="#FFC928" />
      <circle cx="32" cy="32" r="7" fill="#fff" />
      <circle cx="32" cy="32" r="3.5" fill="#67B7F7" />
    </svg>
  );
}
