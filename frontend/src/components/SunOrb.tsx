const RAYS = Array.from({ length: 24 }, (_, i) => i);
const MOTES = [
  ["12%", "30%", "0s"], ["22%", "62%", "2s"], ["34%", "20%", "4s"], ["46%", "74%", "1s"],
  ["58%", "26%", "3s"], ["68%", "66%", "5s"], ["78%", "34%", "2.5s"], ["88%", "58%", "6s"],
];

/** Decorative sunlight: soft glow, gently pulsing rays and a few floating motes. Pure CSS, reduced-motion safe. */
export function SunOrb() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="sun-glow absolute top-[-20rem] h-[46rem] w-[46rem] rounded-full"
        style={{
          left: "50%",
          background:
            "radial-gradient(circle, rgba(255,226,122,.95) 0%, rgba(255,201,40,.55) 26%, rgba(245,166,35,.16) 50%, rgba(255,255,255,0) 70%)",
        }}
      />
      <svg viewBox="-300 -300 600 600" className="absolute left-1/2 top-[-20rem] h-[46rem] w-[46rem] -translate-x-1/2">
        <g stroke="#FFC928" strokeWidth="3" strokeLinecap="round">
          {RAYS.map((i) => (
            <line
              key={i} x1="0" y1="-170" x2="0" y2={i % 2 ? -235 : -270}
              transform={`rotate(${i * 15})`} className="ray" style={{ animationDelay: `${(i % 6) * 0.7}s` }}
            />
          ))}
        </g>
      </svg>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_20%,rgba(103,183,247,.16),transparent_45%),radial-gradient(ellipse_at_10%_60%,rgba(184,232,245,.35),transparent_40%)]" />
      {MOTES.map(([left, top, delay], i) => (
        <span key={i} className="mote absolute size-1.5 rounded-full bg-solar" style={{ left, top, animationDelay: delay }} />
      ))}
    </div>
  );
}
