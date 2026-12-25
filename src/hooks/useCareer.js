import { useEffect, useState } from "react";
import { careerAt, startTime } from "../data/resume";

// Update tabs left open over the start date, including suspended or restored tabs.
export default function useCareer() {
  const [career, setCareer] = useState(() => careerAt(Date.now()));
  useEffect(() => {
    let timer;
    function refresh() {
      clearTimeout(timer);
      const now = Date.now();
      if (now >= startTime) {
        setCareer(careerAt(now));
        window.removeEventListener("pageshow", refresh);
        return;
      }
      timer = setTimeout(refresh, Math.min(startTime - now, 2147483647));
    }
    if (career.started) return;
    window.addEventListener("pageshow", refresh);
    refresh();
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pageshow", refresh);
    };
  }, [career.started]);
  return career;
}
