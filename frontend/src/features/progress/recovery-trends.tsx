import { useState } from "react";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ProgressOverview } from "@/types/api";
import { addDays, todayIso } from "@/utils/format";
import { DailyChart } from "./charts/daily-chart";

const SCORE_TICKS = [1, 2, 3, 4, 5];

/** Three small charts side by side, so hours and scores never share an axis. */
export function RecoveryTrends({ recovery }: { recovery: ProgressOverview["recovery"] }) {
  const [range, setRange] = useState<"month" | "all">("month");
  const from = range === "month" ? addDays(todayIso(), -27) : undefined;
  const visible = from ? recovery.filter((day) => day.date >= from) : recovery;
  return (
    <div className="space-y-4">
      <Tabs value={range} onValueChange={(next) => setRange(next === "all" ? "all" : "month")}>
        <TabsList aria-label="Period" className="w-fit">
          <TabsTrigger value="month">Last 4 weeks</TabsTrigger>
          <TabsTrigger value="all">Whole challenge</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="grid gap-4 lg:grid-cols-3">
        <DailyChart
          title="Sleep"
          description="Hours per night."
          unit="hours"
          from={from}
          points={visible.map((day) => ({ date: day.date, value: day.sleep_hours }))}
          domain={[0, 12]}
          ticks={[0, 4, 8, 12]}
        />
        <DailyChart
          title="Energy"
          description="From 1, drained, to 5, full of energy."
          unit="of 5"
          from={from}
          points={visible.map((day) => ({ date: day.date, value: day.energy }))}
          domain={[1, 5]}
          ticks={SCORE_TICKS}
        />
        <DailyChart
          title="Recovery"
          description="From 1, worn out, to 5, fresh."
          unit="of 5"
          from={from}
          points={visible.map((day) => ({ date: day.date, value: day.recovery }))}
          domain={[1, 5]}
          ticks={SCORE_TICKS}
        />
      </div>
    </div>
  );
}
