import { useEffect, useState } from 'react';

// The van drives in once each time the app is opened; later visits show it parked.
let hasArrived = false;

function Wheel({ x, spin }: { x: number; spin: boolean }) {
  return (
    <g transform={`translate(${x} 58)`}>
      <circle r="10" fill="#1f2a3c" />
      <g className={spin ? 'van-wheel' : undefined}>
        <circle r="5" fill="#cfd6e0" />
        <path d="M-5 0H5M0-5V5" stroke="#475569" strokeWidth="1.5" />
      </g>
    </g>
  );
}

/** Side view of a van arriving on a road and stopping in the middle. */
export function VanDriveIn() {
  const [driving, setDriving] = useState(!hasArrived);

  useEffect(() => {
    hasArrived = true;
  }, []);

  return (
    <div className="card overflow-hidden !px-0 !pb-3 !pt-3" aria-hidden>
      <div
        className={`mx-auto w-40 ${driving ? 'van-arrive' : ''}`}
        onAnimationEnd={(e) => e.target === e.currentTarget && setDriving(false)}
      >
        <svg viewBox="0 0 160 70" className="w-full">
          {/* body, facing right */}
          <path d="M8 56V18q0-8 9-8h92q7 0 12 6l18 22 11 4q4 2 4 7v7z"
            fill="#ffffff" stroke="#334155" strokeWidth="2" strokeLinejoin="round" />
          <path d="M16 18h30v18H16zM51 18h30v18H51zM86 18h23q4 0 7 3l13 15H86z" fill="#1f2a3c" />
          <path d="M48 40v16M83 40v16" stroke="#cfd6e0" strokeWidth="1.5" />
          <rect x="8" y="45" width="146" height="3" fill="#1d4ed8" />
          <rect x="149" y="49" width="5" height="4" rx="1" fill="#f59e0b" />
          <rect x="8" y="40" width="4" height="7" rx="1" fill="#dc2626" />
          <Wheel x={36} spin={driving} />
          <Wheel x={124} spin={driving} />
        </svg>
      </div>
      <div className="border-t-2 border-warm-400 dark:border-warm-600" />
    </div>
  );
}
