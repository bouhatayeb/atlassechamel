export function AntarcticaIllustration({ className = '' }: { className?: string }) {
  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#dce6f0] via-[#edf2f7] to-[#cbd7e6] dark:from-[#162234] dark:via-[#1e2d42] dark:to-[#0f1927] ${className}`}
      role="img"
      aria-label="رسم طبوغرافي لخطوط الكنتور الجليدية في القارة القطبية الجنوبية"
    >
      <svg
        viewBox="0 0 600 450"
        className="h-full w-full opacity-90"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="iceGlow" cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#94a9c4" stopOpacity="0.1" />
          </radialGradient>
        </defs>
        <rect width="600" height="450" fill="url(#iceGlow)" className="dark:opacity-20" />
        {/* Latitude grid rings */}
        <g fill="none" stroke="currentColor" className="text-[#1b3b6f]/15 dark:text-slate-300/15" strokeWidth="1">
          <circle cx="300" cy="225" r="70" strokeDasharray="3 5" />
          <circle cx="300" cy="225" r="130" strokeDasharray="3 5" />
          <circle cx="300" cy="225" r="190" strokeDasharray="3 5" />
          <line x1="300" y1="0" x2="300" y2="450" strokeDasharray="2 6" />
          <line x1="0" y1="225" x2="600" y2="225" strokeDasharray="2 6" />
        </g>
        {/* Stylized Antarctic continent topographic contours */}
        <path
          d="M210,165 C240,130 295,120 345,135 C395,150 430,190 420,240 C410,295 365,330 305,335 C255,340 205,320 185,275 C168,235 180,200 210,165 Z"
          fill="currentColor"
          className="text-white/75 dark:text-slate-200/15 stroke-[#1b3b6f]/40 dark:stroke-slate-300/40"
          strokeWidth="1.4"
        />
        <path
          d="M235,180 C260,155 305,148 340,162 C378,178 398,208 390,245 C382,282 348,308 302,312 C265,315 228,298 215,265 C204,235 212,205 235,180 Z"
          fill="none"
          stroke="currentColor"
          className="text-[#1b3b6f]/30 dark:text-slate-300/30"
          strokeWidth="1"
        />
        <path
          d="M262,198 C280,180 312,178 338,190 C362,202 372,226 364,250 C356,274 330,288 302,288 C275,288 252,275 245,252 C240,232 246,212 262,198 Z"
          fill="none"
          stroke="currentColor"
          className="text-[#1b3b6f]/25 dark:text-slate-300/25"
          strokeWidth="1"
        />
        <circle cx="300" cy="225" r="3.5" fill="currentColor" className="text-[#1b3b6f] dark:text-sky-300" />
        <text
          x="300"
          y="213"
          textAnchor="middle"
          fontSize="11"
          fill="currentColor"
          className="text-[#1b3b6f] dark:text-slate-200 font-medium"
        >
          90° S
        </text>
      </svg>
    </div>
  );
}
