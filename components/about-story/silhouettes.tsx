// Backlit silhouettes for the story strip: the horse on the farm, and the
// three travellers on the road. One colour (currentColor), jointed legs and
// wheels. Movement comes from .story-* in app/globals.css, driven by scroll.

const FORE_LEG =
  "M-9 -14C-11 6 -7 22 -5 34L-4.5 50C-6 56 -4 60 -3.5 66L-3 72L-5 78H8L6 71L3.5 60C4 54 4 50 4 46L6 32C10 18 12 4 10 -12Z";
const HIND_LEG =
  "M-12 -20C-18 0 -10 12 -9 24C-10 32 -15 36 -13 42C-10 50 -11 58 -10 66L-11 76H2L0 69L-4 62C-4 54 -3 46 -1 40C6 30 14 14 15 -8Z";

function Leg({
  d,
  x,
  back = false,
}: {
  d: string;
  x: number;
  /** Swings opposite to the others. */
  back?: boolean;
}) {
  return (
    <g transform={`translate(${x} 98)`}>
      <path className={back ? "story-leg story-leg-back" : "story-leg"} d={d} />
    </g>
  );
}

function HorseShape() {
  return (
    <>
      <g opacity="0.78">
        <Leg d={HIND_LEG} x={72} back />
        <Leg d={FORE_LEG} x={142} />
      </g>
      <g className="story-bob">
        <path d="M54 72C38 72 30 84 28 98C26 112 20 122 14 128C24 128 34 120 38 108C40 100 46 94 54 92Z" />
        <path d="M48 80C50 64 64 58 82 60C98 62 112 63 126 58C140 50 148 38 156 26C160 19 166 14 173 12L175 3L181 11C190 15 197 24 205 34C210 39 211 44 207 48C203 51 198 50 194 47C188 45 183 44 178 42C174 50 170 60 167 70C165 84 160 96 150 103C136 109 118 108 104 106C92 105 82 106 74 108C58 108 46 98 48 80Z" />
        <path d="M170 9C158 14 146 28 138 42C132 50 126 55 118 60L130 62C142 56 150 46 156 34C160 26 166 18 174 14Z" />
      </g>
      <Leg d={HIND_LEG} x={62} />
      <Leg d={FORE_LEG} x={152} back />
    </>
  );
}

export function Horse({ className }: { className?: string }) {
  return (
    <svg
      viewBox="10 0 204 178"
      aria-hidden="true"
      fill="currentColor"
      className={className}
    >
      <HorseShape />
    </svg>
  );
}

function HorseRider() {
  return (
    <svg viewBox="8 -20 206 198" aria-hidden="true" fill="currentColor">
      <g className="story-bob">
        <path d="M92 60C90 38 92 22 104 17L108 10H115L115 18C120 24 120 30 119 38L117 62Z" />
        <path
          d="M112 26L128 40L150 42"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <ellipse cx="112" cy="3" rx="7.5" ry="9" />
        <path d="M103 9C97 4 99 -8 108 -11C118 -13 124 -7 121 -2C117 -4 113 -3 111 1C110 6 107 10 103 9Z" />
        <path d="M150 42L196 40" stroke="currentColor" strokeWidth="1.5" />
      </g>
      <HorseShape />
    </svg>
  );
}

const THIGH = "M-7 -4C-8 14 -6 26 -5 32H6C8 20 8 8 7 -4Z";
const SHIN = "M-5 -3C-6 12 -5 22 -4 30L-5 35H11L10 31L4 28C6 18 6 8 5 -3Z";

function Walker() {
  return (
    <svg viewBox="8 0 90 162" aria-hidden="true" fill="currentColor">
      <g transform="translate(60 88)" opacity="0.8">
        <g className="story-stride story-stride-back">
          <path d={THIGH} />
          <path transform="translate(0 31) rotate(14)" d={SHIN} />
        </g>
      </g>
      <g transform="translate(60 88)">
        <g className="story-stride">
          <path d={THIGH} />
          <path transform="translate(0 31) rotate(8)" d={SHIN} />
        </g>
      </g>
      <g className="story-bob">
        <path d="M47 90C46 70 44 50 52 42C60 37 70 40 73 48C75 62 74 78 74 90Z" />
        <path
          d="M66 48L74 68L86 78"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M58 32H67V44H58Z" />
        <ellipse cx="64" cy="26" rx="8" ry="10.5" />
        <path d="M54 34C46 30 46 12 56 9C64 5 76 9 74 18C69 16 65 18 63 23C62 30 60 36 54 34Z" />
        {/* Guitar, slung on the back. */}
        <g transform="translate(42 66) rotate(-24)">
          <path d="M-3 -58H3V-18H-3ZM-5 -70H5L4 -57H-4Z" />
          <path d="M0 -22C10 -22 14 -14 11 -7C9 -2 11 1 14 6C19 17 11 28 0 28C-11 28 -19 17 -14 6C-11 1 -9 -2 -11 -7C-14 -14 -10 -22 0 -22Z" />
        </g>
      </g>
    </svg>
  );
}

function Wheel({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 112)`}>
      <g className="story-wheel">
        <circle r="27" fill="none" stroke="currentColor" strokeWidth="7" />
        <circle r="5" />
        <path
          stroke="currentColor"
          strokeWidth="1.2"
          d="M0-26V26M-26 0H26M-18-18L18 18M18-18L-18 18M-10-24L10 24M10-24L-10 24M-24-10L24 10M24-10L-24 10"
        />
      </g>
    </g>
  );
}

export function BikeRider({ className }: { className?: string }) {
  return (
    <svg
      viewBox="8 -14 194 158"
      aria-hidden="true"
      fill="currentColor"
      className={className}
    >
      <Wheel x={42} />
      <Wheel x={170} />
      <g stroke="currentColor" fill="none" strokeLinecap="round">
        <path strokeWidth="6" d="M170 112L146 56" />
        <path strokeWidth="5" d="M42 112L84 104M58 82L42 112" />
        <path strokeWidth="4.5" d="M146 58L136 42L126 41" />
        <path strokeWidth="2.5" d="M146 46L152 32" />
      </g>
      <path d="M40 78C52 74 66 78 76 90L72 94C62 84 52 82 42 84ZM146 82C160 76 178 78 192 88L190 92C178 84 162 82 148 88Z" />
      <path d="M82 78H128L138 104L128 118H86L78 104Z" />
      <path d="M100 118L40 124C32 125 26 122 20 118L44 113L96 110Z" />
      <path d="M88 74C88 58 98 53 114 53C130 53 140 58 146 70L138 80H92Z" />
      <path d="M34 66C52 62 74 64 92 66V77C72 78 50 78 36 74Z" />
      <circle cx="157" cy="60" r="10" />
      <ellipse cx="153" cy="29" rx="5" ry="3.5" />
      <path d="M58 66C56 44 70 22 92 14L100 8H112L108 20C110 26 108 30 106 34L88 66Z" />
      <path
        d="M96 22L112 38L132 43"
        fill="none"
        stroke="currentColor"
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M62 60C78 54 98 56 114 66L112 78L106 106L118 113H92L96 82L70 76Z" />
      <path d="M96 -2C98 -13 118 -14 122 -2C124 4 122 10 118 13H102C97 10 95 4 96 -2Z" />
    </svg>
  );
}

// One traveller per chapter: Lucknow on a horse, Goa on foot with the guitar,
// Bangalore on the bike.
export const TRAVELLERS = [HorseRider, Walker, BikeRider];
