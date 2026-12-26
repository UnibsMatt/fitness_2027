import { useState } from "react";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ProgressOverview } from "@/types/api";
import { addDays, todayIso } from "@/utils/format";
import { DailyChart } from "./charts/daily-chart";
import { progressText } from "./messages";

const SCORE_TICKS = [1, 2, 3, 4, 5];

const t = progressText.trends;

/** Three small charts side by side, so hours and scores never share an axis. */
export function RecoveryTrends({ recovery }: { recovery: ProgressOverview["recovery"] }) {
  const [range, setRange] = useState<"month" | "all">("month");
  const from = range === "month" ? addDays(todayIso(), -27) : undefined;
  const visible = from ? recovery.filter((day) => day.date >= from) : recovery;
  return (
    <div className="space-y-4">
      <Tabs value={range} onValueChange={(next) => setRange(next === "all" ? "all" : "month")}>
        <TabsList aria-label={t.period} className="w-fit">
          <TabsTrigger value="month">{t.month}</TabsTrigger>
          <TabsTrigger value="all">{t.all}</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="grid gap-4 lg:grid-cols-3">
        <DailyChart
          title={t.sleep}
          description={t.sleepNote}
          unit={t.hours}
          from={from}
          points={visible.map((day) => ({ date: day.date, value: day.sleep_hours }))}
          domain={[0, 12]}
          ticks={[0, 4, 8, 12]}
        />
        <DailyChart
          title={t.energy}
          description={t.energyNote}
          unit={t.ofFive}
          from={from}
          points={visible.map((day) => ({ date: day.date, value: day.energy }))}
          domain={[1, 5]}
          ticks={SCORE_TICKS}
        />
        <DailyChart
          title={t.recovery}
          description={t.recoveryNote}
          unit={t.ofFive}
          from={from}
          points={visible.map((day) => ({ date: day.date, value: day.recovery }))}
          domain={[1, 5]}
          ticks={SCORE_TICKS}
        />
      </div>
    </div>
  );
}
