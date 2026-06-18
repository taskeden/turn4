import { countdownParts } from "@/lib/turn4";
import { useEffect, useState } from "react";

function Cell({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="font-score text-3xl sm:text-4xl text-primary tabular-nums leading-none">
        {String(value).padStart(2, "0")}
      </div>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">{label}</div>
    </div>
  );
}

export default function Countdown({ target }: { target: Date | string | number }) {
  const [parts, setParts] = useState(() => countdownParts(target));

  useEffect(() => {
    const id = setInterval(() => setParts(countdownParts(target)), 1000);
    return () => clearInterval(id);
  }, [target]);

  if (parts.done) {
    return <span className="font-display text-2xl text-track-green tracking-wide">RACE TIME</span>;
  }

  return (
    <div className="flex items-center gap-3 sm:gap-5">
      <Cell value={parts.days} label="Days" />
      <span className="font-score text-2xl text-muted-foreground">:</span>
      <Cell value={parts.hours} label="Hrs" />
      <span className="font-score text-2xl text-muted-foreground">:</span>
      <Cell value={parts.minutes} label="Min" />
      <span className="font-score text-2xl text-muted-foreground">:</span>
      <Cell value={parts.seconds} label="Sec" />
    </div>
  );
}
