import type { Mood } from "@/lib/types";

const MOOD_LABEL: Record<Mood, string> = {
  neutral: "Deadpan",
  smug: "Smug",
  suspicious: "Suspicious",
  amused: "Amused",
  annoyed: "Annoyed",
  shocked: "Shocked",
  pleased: "Pleased",
  deal: "Deal",
};

export function moodLabel(mood: Mood): string {
  return MOOD_LABEL[mood];
}

const INK = "#2a1a12";
const SKIN = "#d79a66";

function Brows({ mood }: { mood: Mood }) {
  const paths: Record<Mood, [string, string]> = {
    neutral: ["M73 99 Q82 96 91 99", "M109 99 Q118 96 127 99"],
    smug: ["M73 99 Q82 96 91 99", "M109 93 Q118 89 127 93"],
    suspicious: ["M73 95 Q82 100 91 104", "M109 104 Q118 100 127 95"],
    amused: ["M73 94 Q82 90 91 94", "M109 94 Q118 90 127 94"],
    annoyed: ["M73 94 Q82 101 91 105", "M109 105 Q118 101 127 94"],
    shocked: ["M73 91 Q82 86 91 91", "M109 91 Q118 86 127 91"],
    pleased: ["M73 95 Q82 91 91 95", "M109 95 Q118 91 127 95"],
    deal: ["M73 99 Q82 96 91 99", "M109 92 Q118 88 127 92"],
  };
  const [left, right] = paths[mood];
  return (
    <g stroke="#3a2418" strokeWidth="4.5" strokeLinecap="round" fill="none">
      <path d={left} />
      <path d={right} />
    </g>
  );
}

function Eyes({ mood }: { mood: Mood }) {
  const happy = (x: number) => `M${x - 6} 112 Q${x} 105 ${x + 6} 112`;
  switch (mood) {
    case "smug":
      return (
        <g>
          <path d="M78 111 Q84 107 90 111" stroke={INK} strokeWidth="2.2" fill="none" />
          <path d="M110 111 Q116 107 122 111" stroke={INK} strokeWidth="2.2" fill="none" />
          <circle cx="84" cy="114" r="2.7" fill={INK} />
          <circle cx="116" cy="114" r="2.7" fill={INK} />
        </g>
      );
    case "suspicious":
    case "annoyed":
      return (
        <g>
          <path d="M78 110 L90 111" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M110 111 L122 110" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="84" cy="113.5" r="2.6" fill={INK} />
          <circle cx="116" cy="113.5" r="2.6" fill={INK} />
        </g>
      );
    case "amused":
    case "pleased":
      return (
        <g stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round">
          <path d={happy(84)} />
          <path d={happy(116)} />
        </g>
      );
    case "shocked":
      return (
        <g>
          <circle cx="84" cy="111" r="5.4" fill="#fbf3e2" stroke={INK} strokeWidth="1.8" />
          <circle cx="116" cy="111" r="5.4" fill="#fbf3e2" stroke={INK} strokeWidth="1.8" />
          <circle cx="84" cy="112" r="2.4" fill={INK} />
          <circle cx="116" cy="112" r="2.4" fill={INK} />
        </g>
      );
    case "deal":
      return (
        <g>
          <path d={happy(84)} stroke={INK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M110 111 Q116 107 122 111" stroke={INK} strokeWidth="2.2" fill="none" />
          <circle cx="116" cy="114" r="2.7" fill={INK} />
        </g>
      );
    default:
      return (
        <g className="animate-blink" style={{ transformOrigin: "100px 111px" }}>
          <ellipse cx="84" cy="111" rx="3.3" ry="4" fill={INK} />
          <ellipse cx="116" cy="111" rx="3.3" ry="4" fill={INK} />
          <circle cx="85.2" cy="109.6" r="0.9" fill="#fbf3e2" />
          <circle cx="117.2" cy="109.6" r="0.9" fill="#fbf3e2" />
        </g>
      );
  }
}

function Mouth({ mood }: { mood: Mood }) {
  switch (mood) {
    case "smug":
      return (
        <path
          d="M87 148 Q100 159 113 145"
          stroke={INK}
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
        />
      );
    case "suspicious":
      return <path d="M89 150 L111 150" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />;
    case "annoyed":
      return (
        <path
          d="M89 153 Q100 145 111 153"
          stroke={INK}
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
        />
      );
    case "amused":
    case "pleased":
    case "deal":
      return (
        <g>
          <path
            d="M87 146 Q100 157 113 146 Z"
            fill="#4d1c18"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M91 147 Q100 151 109 147" stroke="#fbf3e2" strokeWidth="2.2" fill="none" />
        </g>
      );
    case "shocked":
      return (
        <ellipse cx="100" cy="150" rx="5.6" ry="5.2" fill="#4d1c18" stroke={INK} strokeWidth="2" />
      );
    default:
      return (
        <path
          d="M89 149 Q100 153 111 148"
          stroke={INK}
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
        />
      );
  }
}

export function ShopkeeperAvatar({
  mood = "neutral",
  className = "",
}: {
  mood?: Mood;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 200 220"
      role="img"
      aria-label={`Solly Grift, looking ${MOOD_LABEL[mood].toLowerCase()}`}
      className={className}
    >
      <defs>
        <radialGradient id="pawn-skin" cx="38%" cy="28%" r="85%">
          <stop offset="0%" stopColor="#eec392" />
          <stop offset="100%" stopColor="#cf8f5c" />
        </radialGradient>
        <linearGradient id="pawn-vest" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7d332c" />
          <stop offset="100%" stopColor="#571f1b" />
        </linearGradient>
        <pattern
          id="pawn-pinstripe"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="6" stroke="#f4e7cd" strokeOpacity="0.13" strokeWidth="1.5" />
        </pattern>
      </defs>

      <ellipse cx="100" cy="212" rx="66" ry="7" fill={INK} opacity="0.1" />

      {/* neck */}
      <rect x="86" y="134" width="28" height="38" rx="12" fill={SKIN} />
      <path d="M86 146 Q100 158 114 146 L114 172 L86 172 Z" fill="#c98a58" opacity="0.55" />

      {/* head */}
      <path
        d="M100 62 C124 62 142 80 142 108 C142 136 124 156 100 156 C76 156 58 136 58 108 C58 80 76 62 100 62 Z"
        fill="url(#pawn-skin)"
        stroke={INK}
        strokeWidth="2.5"
      />
      {/* ears */}
      <ellipse cx="58" cy="112" rx="9" ry="12" fill={SKIN} stroke={INK} strokeWidth="2" />
      <ellipse cx="142" cy="112" rx="9" ry="12" fill={SKIN} stroke={INK} strokeWidth="2" />
      {/* cheeks */}
      <ellipse cx="74" cy="127" rx="8" ry="4" fill="#c2664a" opacity="0.22" />
      <ellipse cx="126" cy="127" rx="8" ry="4" fill="#c2664a" opacity="0.22" />

      {/* shoulders + vest */}
      <path
        d="M24 220 Q30 174 68 164 L132 164 Q170 174 176 220 Z"
        fill="url(#pawn-vest)"
        stroke={INK}
        strokeWidth="2.5"
      />
      <path d="M24 220 Q30 174 68 164 L132 164 Q170 174 176 220 Z" fill="url(#pawn-pinstripe)" />

      {/* shirt + collar + bow tie */}
      <path
        d="M78 166 L100 204 L122 166 Q110 178 100 178 Q90 178 78 166 Z"
        fill="#f4e7cd"
        stroke={INK}
        strokeWidth="2"
      />
      <path d="M78 166 L88 184 L100 170 Z" fill="#fbf3e2" stroke={INK} strokeWidth="1.6" />
      <path d="M122 166 L112 184 L100 170 Z" fill="#fbf3e2" stroke={INK} strokeWidth="1.6" />
      <path d="M100 178 L84 170 L84 186 Z" fill="#2f5d50" stroke={INK} strokeWidth="1.6" />
      <path d="M100 178 L116 170 L116 186 Z" fill="#2f5d50" stroke={INK} strokeWidth="1.6" />
      <circle cx="100" cy="178" r="4" fill="#24463d" stroke={INK} strokeWidth="1.4" />

      {/* flat cap */}
      <path
        d="M62 84 C62 54 78 42 100 42 C122 42 138 54 138 84 Z"
        fill="#5b3a29"
        stroke={INK}
        strokeWidth="2.5"
      />
      <path
        d="M56 84 Q100 66 144 84 Q146 92 138 95 Q100 79 62 95 Q54 92 56 84 Z"
        fill="#4a2e20"
        stroke={INK}
        strokeWidth="2.2"
      />
      <circle cx="100" cy="45" r="3.6" fill="#4a2e20" stroke={INK} strokeWidth="1.4" />
      <path d="M97 42 Q100 34 103 42" fill="none" stroke={INK} strokeWidth="1.4" />

      {/* face */}
      <Brows mood={mood} />
      <Eyes mood={mood} />

      {/* glasses */}
      <g fill="rgba(251,243,226,0.10)" stroke={INK} strokeWidth="2.5">
        <circle cx="84" cy="111" r="14" />
        <circle cx="116" cy="111" r="14" />
        <path d="M98 110 Q100 106 102 110" fill="none" />
        <path d="M70 110 L59 107" fill="none" />
        <path d="M130 110 L141 107" fill="none" />
      </g>

      {/* nose */}
      <path
        d="M100 113 Q95 123 102 126 Q106 126 104 120"
        stroke="#a8683c"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />

      {/* moustache */}
      <path
        d="M76 134 C84 126 92 126 100 131 C108 126 116 126 124 134 C116 144 108 141 100 137 C92 141 84 144 76 134 Z"
        fill="#3a2418"
        stroke={INK}
        strokeWidth="1.4"
      />
      <path
        d="M76 134 Q70 132 68 137"
        stroke="#3a2418"
        strokeWidth="3.6"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M124 134 Q130 132 132 137"
        stroke="#3a2418"
        strokeWidth="3.6"
        fill="none"
        strokeLinecap="round"
      />

      <Mouth mood={mood} />
    </svg>
  );
}
