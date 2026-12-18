import { featureFor } from "@/lib/feed/opening";

const colors = {
  Space: ["#131939", "#ffda47"],
  Design: ["#043c3c", "#9ef3a7"],
  Work: ["#3e2172", "#ffaacb"],
  Wildlife: ["#382113", "#ffc158"],
  Robotics: ["#132e60", "#92dfff"],
  Physics: ["#301238", "#d6b3ff"],
};

type Topic = keyof typeof colors;

function Drawing({ topic }: { topic: Topic }) {
  const [ink, paper] = colors[topic];
  switch (topic) {
    case "Space":
      return <g transform="rotate(-20 80 80)">
        <ellipse cx="80" cy="80" rx="78" ry="21" fill="none" stroke={paper} strokeWidth="3" />
        <path fill={paper} d="M24 76L36 39L72 19L111 35L132 65L126 110L93 135L44 120Z" />
        <path fill={ink} opacity=".34" d="M24 76L67 85L111 35L132 65L126 110L93 135L44 120Z" />
        <path d="M2 80a78 21 0 0 0 156 0" fill="none" stroke="white" strokeWidth="3"/>
        <g fill={ink}><circle cx="57" cy="54" r="12"/><circle cx="102" cy="73" r="16"/><circle cx="76" cy="112" r="6"/></g>
        <circle cx="13" cy="92" r="6" fill="#ff715b"/>
      </g>;
    case "Design":
      return <g fill="none" stroke={paper}>
        {Array.from({length: 20}, (_, i) => <path key={i} d={`M${10+i*2} 129 Q67 ${13+i*4} ${95+i*2} 34 L${143-i*2} 127Z`} />)}
        <path d="M12 130H148M12 137H148" strokeWidth="4"/>
      </g>;
    case "Work":
      return <g stroke={ink} strokeWidth="4" fill={paper}>
        {[0,1,2].map(i => <g key={i} transform={`translate(${15+i*17} ${19+i*24})`}>
          <rect width="96" height="70"/><path d="M0 17H96M8 9H16M13 33H77M13 47H59" />
        </g>)}
        <path d="M96 106v39l11-10 7 16 11-5-7-16h16Z" fill="white"/>
      </g>;
    case "Wildlife":
      return <g fill={paper}>
        <path d="M6 25L65 51L80 61L95 51L154 25L129 99L80 145L31 99Z"/>
        <path d="M6 25L80 84L154 25L98 107L80 145L62 107Z" fill="#f66936"/>
        <path d="M32 83L73 99L58 107ZM128 83L87 99L102 107Z" fill={ink}/>
        <path d="M67 134H93L80 147Z" fill="white"/>
      </g>;
    case "Robotics":
      return <g fill="none" stroke={paper}>
        <path d="M8 45L57 23L102 42L147 24V113L102 135L57 116L8 138ZM57 23V116M102 42V135" strokeWidth="4"/>
        <path d="M28 108L70 91L48 65L103 68" strokeWidth="4" strokeDasharray="6 5"/>
        <path d="M103 89Q58 26 103 26Q148 26 103 89" fill="#ff755e" strokeWidth="3"/>
        <circle cx="103" cy="48" r="9" fill="white"/>
      </g>;
    case "Physics":
      return <g fill="none" stroke={paper} strokeWidth="2">
        {Array.from({length: 12}, (_, i) => <ellipse key={i} cx="80" cy="80" rx="71" ry="28" transform={`rotate(${i*15} 80 80)`}/>)}
        <circle cx="80" cy="80" r="14" fill="white"/>
      </g>;
  }
}

export function FeatureCover({ feature }: { feature: NonNullable<ReturnType<typeof featureFor>> }) {
  const [backgroundColor, color] = colors[feature.topic];
  return (
    <div className="relative flex h-full items-center gap-2 overflow-hidden px-4" style={{ backgroundColor }}>
      <div className="relative z-10 min-w-0 flex-1">
        <span className="font-mono text-xs font-bold tracking-widest uppercase" style={{ color }}>{feature.topic}</span>
        <h2 className="mt-1 text-[19px] leading-[1.08] font-bold text-balance text-white sm:text-[24px]">{feature.hook}</h2>
      </div>
      <svg viewBox="0 0 160 160" aria-hidden="true" className="w-[30%] max-w-36 shrink-0">
        <Drawing topic={feature.topic} />
      </svg>
    </div>
  );
}
