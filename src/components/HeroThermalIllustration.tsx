interface HeroThermalIllustrationProps {
  lang: 'en' | 'hi';
}

/**
 * Custom inline SVG visual combining a stylized medicine carton with scan
 * corners, a warm thermal-amber sun arc, and a hairline temperature trace
 * crossing a dashed storage limit. Decorative & schematic only — no fake data.
 */
export function HeroThermalIllustration({ lang }: HeroThermalIllustrationProps) {
  const ariaLabel =
    lang === 'hi'
      ? 'दवा के डिब्बे के स्कैन और अनुमानित तापमान ग्राफ़ का चित्र'
      : 'Illustration of a medicine package scan paired with a temperature curve crossing a limit line';

  const limitCaption = lang === 'hi' ? 'छपी हुई सीमा' : 'Printed limit';
  const traceCaption = lang === 'hi' ? 'अनुमानित तापमान' : 'Estimated heat';

  return (
    <div
      className="relative w-full overflow-hidden rounded-2xl border border-rule bg-surface hc-card"
      role="img"
      aria-label={ariaLabel}
    >
      <svg
        viewBox="0 0 480 340"
        className="block w-full h-auto"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="hc-sky-glow" x1="1" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.95" />
            <stop offset="48%" stopColor="#FEF8EC" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hc-box-top" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#EEF2F7" />
          </linearGradient>
          <linearGradient id="hc-box-side" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>
          <linearGradient id="hc-heat-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="hc-trace-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1D4ED8" />
            <stop offset="48%" stopColor="#1D4ED8" />
            <stop offset="68%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#C26605" />
          </linearGradient>
        </defs>

        {/* Porcelain canvas + subtle warm sun wash */}
        <rect x="0" y="0" width="480" height="340" fill="#FAF9F6" />
        <rect x="0" y="0" width="480" height="340" fill="url(#hc-sky-glow)" />

        {/* Subtle Swiss hairline grid */}
        <g stroke="#E4E2DA" strokeWidth="0.8" opacity="0.7">
          <line x1="28" y1="76" x2="452" y2="76" />
          <line x1="28" y1="136" x2="452" y2="136" />
          <line x1="28" y1="196" x2="452" y2="196" />
          <line x1="28" y1="256" x2="452" y2="256" />
          <line x1="120" y1="28" x2="120" y2="306" />
          <line x1="240" y1="28" x2="240" y2="306" />
          <line x1="360" y1="28" x2="360" y2="306" />
        </g>

        {/* Tasteful thermal amber sun emblem */}
        <g transform="translate(382, 76)">
          <circle cx="0" cy="0" r="42" fill="#F59E0B" opacity="0.12" />
          <circle cx="0" cy="0" r="27" fill="#F59E0B" opacity="0.22" />
          <circle cx="0" cy="0" r="15" fill="#D97706" />
          <g stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" opacity="0.6">
            <line x1="0" y1="-25" x2="0" y2="-33" />
            <line x1="0" y1="25" x2="0" y2="33" />
            <line x1="-25" y1="0" x2="-33" y2="0" />
            <line x1="25" y1="0" x2="33" y2="0" />
            <line x1="18" y1="-18" x2="23" y2="-23" />
            <line x1="-18" y1="-18" x2="-23" y2="-23" />
            <line x1="18" y1="18" x2="23" y2="23" />
            <line x1="-18" y1="18" x2="-23" y2="23" />
          </g>
        </g>

        {/* Dashed printed limit line spanning the visual */}
        <line
          x1="28"
          y1="178"
          x2="452"
          y2="178"
          stroke="#C26605"
          strokeWidth="1.5"
          strokeDasharray="6 5"
          opacity="0.85"
        />
        <text
          x="452"
          y="168"
          textAnchor="end"
          fill="#92400E"
          fontFamily="IBM Plex Mono, monospace"
          fontSize="11"
          fontWeight="600"
        >
          {limitCaption} · &lt; 25°C
        </text>

        {/* Shaded crest where trace rises above the dashed limit */}
        <path
          d="M 278 178 C 304 146, 336 112, 372 110 C 402 108, 424 126, 444 150 L 444 178 Z"
          fill="url(#hc-heat-area)"
        />

        {/* Stylized temperature trace rising from cobalt into thermal amber */}
        <path
          d="M 188 228 C 218 224, 248 214, 278 178 C 304 146, 336 112, 372 110 C 402 108, 424 126, 444 150"
          fill="none"
          stroke="url(#hc-trace-grad)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Peak anchor point */}
        <circle cx="372" cy="110" r="6" fill="#C26605" stroke="#FFFFFF" strokeWidth="2.5" />
        <text
          x="372"
          y="96"
          textAnchor="middle"
          fill="#0F1E36"
          fontFamily="IBM Plex Mono, monospace"
          fontSize="10"
          fontWeight="600"
        >
          {traceCaption}
        </text>

        {/* Medicine carton (3D isometric-inspired, clean Swiss styling) */}
        <g transform="translate(52, 72)">
          {/* Soft floor shadow */}
          <ellipse cx="78" cy="212" rx="68" ry="11" fill="#0F1E36" opacity="0.08" />

          {/* Right side face */}
          <polygon points="122,38 152,22 152,184 122,202" fill="url(#hc-box-side)" stroke="#94A3B8" strokeWidth="1" />

          {/* Top flap */}
          <polygon points="12,38 42,22 152,22 122,38" fill="url(#hc-box-top)" stroke="#94A3B8" strokeWidth="1" />
          <line x1="68" y1="30" x2="112" y2="30" stroke="#CBD5E1" strokeWidth="1" />

          {/* Front face */}
          <rect x="12" y="38" width="110" height="164" rx="3" fill="#FFFFFF" stroke="#0F1E36" strokeWidth="1.2" opacity="0.96" />

          {/* Cobalt brand band across medicine box */}
          <rect x="12" y="38" width="110" height="28" rx="2" fill="#0F1E36" />
          <rect x="12" y="64" width="110" height="4" fill="#1D4ED8" />

          {/* Stylized minimalist printed lines on carton */}
          <rect x="26" y="84" width="62" height="7" rx="2" fill="#0F1E36" opacity="0.82" />
          <rect x="26" y="98" width="44" height="5" rx="1.5" fill="#64748B" opacity="0.45" />

          {/* Label scan focus area */}
          <rect x="22" y="122" width="90" height="58" rx="4" fill="#EEF4FF" stroke="#1D4ED8" strokeWidth="1" strokeDasharray="3 3" opacity="0.95" />
          <rect x="30" y="135" width="46" height="4.5" rx="1.5" fill="#1D4ED8" opacity="0.55" />
          <text
            x="30"
            y="156"
            fill="#0F1E36"
            fontFamily="IBM Plex Mono, monospace"
            fontSize="12"
            fontWeight="700"
          >
            &lt; 25°C
          </text>
          <rect x="30" y="164" width="64" height="3.5" rx="1.5" fill="#64748B" opacity="0.38" />

          {/* Hairline cobalt scan line inside the label window */}
          <line x1="22" y1="145" x2="112" y2="145" stroke="#1D4ED8" strokeWidth="1.6" opacity="0.5" />

          {/* Outer precision scan bracket corners */}
          <g fill="none" stroke="#1D4ED8" strokeWidth="2.4" strokeLinecap="round">
            <path d="M -2 24 L -2 10 L 12 10" />
            <path d="M 122 10 L 136 10 L 136 24" />
            <path d="M -2 198 L -2 212 L 12 212" />
            <path d="M 122 212 L 136 212 L 136 198" />
          </g>
        </g>

        {/* Quiet lower-right schematic bar ticks */}
        <g transform="translate(226, 256)">
          <line x1="0" y1="22" x2="218" y2="22" stroke="#CBD5E1" strokeWidth="1" />
          {[0, 32, 64, 96, 128, 160, 192].map((x, idx) => (
            <rect
              key={x}
              x={x}
              y={idx === 2 || idx === 3 || idx === 4 || idx === 5 ? 6 : 13}
              width="22"
              height={idx === 2 || idx === 3 || idx === 4 || idx === 5 ? 12 : 5}
              rx="2"
              fill={idx === 2 || idx === 3 || idx === 4 || idx === 5 ? '#C26605' : '#94A3B8'}
              opacity={idx === 2 || idx === 3 || idx === 4 || idx === 5 ? 0.85 : 0.65}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
