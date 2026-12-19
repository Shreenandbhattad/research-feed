import { featureFor } from "@/lib/feed/opening";

const colors = {
  Space: ["#131939", "#ffda47"],
  Design: ["#043c3c", "#9ef3a7"],
  Work: ["#3e2172", "#ffaacb"],
  Wildlife: ["#382113", "#ffc158"],
  Robotics: ["#132e60", "#92dfff"],
  Archaeology: ["#092f43", "#67ded4"],
  Education: ["#153933", "#fbd56b"],
  Culture: ["#531e30", "#ffac63"],
  Geology: ["#182f56", "#7ed6fb"],
  Architecture: ["#342865", "#f8bca8"],
  History: ["#153d49", "#80e3da"],
  Music: ["#421537", "#facb60"],
  Physics: ["#301238", "#d6b3ff"],
};

type Topic = keyof typeof colors;

function Drawing({ topic }: { topic: Topic }) {
  const [ink, paper] = colors[topic];
  switch (topic) {
    case "Archaeology":
      return <g fill="none" stroke={paper}>
        {[0,1,2].map(i=><path key={i} d={"M8 "+(34+i*10)+"q18 -11 36 0t36 0t36 0t36 0"} opacity={1-i*.24} strokeWidth="3"/>)}
        <path d="M12 127L50 119L93 131L148 116" strokeWidth="4"/>
        <path d="M66 63L96 63L120 118L42 118Z" fill="#e3b775" stroke={ink} strokeWidth="4"/>
        <circle cx="81" cy="81" r="8" fill={ink} stroke="none"/>
      </g>;
    case "Education":
      return <g transform="rotate(-10 80 80)" strokeWidth="3">
        <rect x="19" y="25" width="122" height="107" fill="#f9f7eb" rx="4" stroke={paper}/>
        <path d="M24 49H136M24 65H136M24 81H136M24 97H136M24 113H136" stroke="#bcd3de" strokeWidth="1.5"/>
        <path d="M41 27V130" stroke="#ec8974" strokeWidth="1.5"/>
        <path d="M63 107L69 83L134 18L150 34L85 99Z" fill={paper} stroke={ink}/>
        <path d="M63 107L67 92L77 103Z" fill={ink}/>
      </g>;
    case "Culture":
      return <g transform="rotate(12 80 80)">
        {Array.from({length:11},(_,i)=><g key={i}>
          <path d={"M"+(20+i*12)+" 9v142"} stroke={i%3 ? paper : "#f77172"} strokeWidth="7"/>
          <path d={"M10 "+(19+i*12)+"h140"} stroke="#ffe6ca" strokeWidth="6" strokeDasharray="14 10" strokeDashoffset={i%2?8:20}/>
        </g>)}
      </g>;
    case "Geology":
      return <g fill="none" stroke={paper} strokeWidth="3">
        {[0,1,2,3].map(i=><path key={i} d={"M4 "+(54+i*11)+"q16 -9 32 0t32 0t32 0t32 0"}/>)}
        <path d="M0 92L64 76L84 135L0 151ZM90 96L160 64V150L109 149Z" fill="#ec9967" stroke={ink}/>
        <path d="M117 17V66M104 53L117 66L130 53" stroke="white" strokeWidth="5"/>
      </g>;
    case "Architecture":
      return <g stroke={paper} strokeWidth="2" fill="none">
        <path d="M3 130L47 47L64 75L91 18L156 130ZM47 47L34 130L64 75L98 130L91 18L134 130M3 130L64 75L91 18L110 80L156 130"/>
        <path d="M47 47L34 130L64 75ZM91 18L110 80L98 130Z" fill={paper}/>
        <path d="M24 142H140" stroke="white"/>
      </g>;
    case "History":
      return <g>
        {Array.from({length:100},(_,i)=><circle key={i} cx={17+i%10*14} cy={17+Math.floor(i/10)*14} r="5" fill={i<50?paper:"#f3bc75"}/>)}
      </g>;
    case "Music":
      return <g stroke={paper} strokeWidth="3" strokeLinecap="round">
        {Array.from({length:36},(_,i)=>{
          const h=4+Math.abs(Math.sin(i*.37))*Math.sin(i*Math.PI/36)*60;
          return <path key={i} d={"M"+(8+i*4)+" "+(80-h)+"V"+(80+h)} stroke={i<18?paper:"#ff899c"}/>;
        })}
      </g>;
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
