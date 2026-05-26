'use client'

const LINES = [
  { width: 160, top: 6,  delay: 0,   duration: 5.2 },
  { width: 280, top: 14, delay: 1.1, duration: 4.6 },
  { width: 100, top: 24, delay: 2.3, duration: 6.1 },
  { width: 220, top: 35, delay: 0.5, duration: 5.8 },
  { width: 140, top: 46, delay: 1.8, duration: 4.3 },
  { width: 320, top: 57, delay: 3.1, duration: 5.5 },
  { width: 90,  top: 67, delay: 0.9, duration: 6.4 },
  { width: 200, top: 76, delay: 2.6, duration: 4.9 },
  { width: 260, top: 85, delay: 1.4, duration: 5.1 },
  { width: 120, top: 93, delay: 3.7, duration: 4.7 },
]

export default function HeroBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none" aria-hidden>
      {/* Dot grid */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: 'radial-gradient(circle, #22C55E 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* Speed lines */}
      {LINES.map((line, i) => (
        <div
          key={i}
          className="absolute h-px"
          style={{
            width: `${line.width}px`,
            top: `${line.top}%`,
            left: '-350px',
            background: 'linear-gradient(to right, transparent, #22C55E, transparent)',
            opacity: 0.12,
            animation: `turn4-speedline ${line.duration}s linear ${line.delay}s infinite`,
          }}
        />
      ))}

      {/* Radial glow at bottom center */}
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] opacity-[0.06]"
        style={{
          background: 'radial-gradient(ellipse at center bottom, #22C55E, transparent 70%)',
        }}
      />

      {/* Dark fade at bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-[#0a0a0a] to-transparent" />
    </div>
  )
}
