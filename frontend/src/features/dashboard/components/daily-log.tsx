import { useState } from "react";

import { ScoreInput } from "@/components/score-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { DailyLog as Log } from "@/types/api";

import { useSaveLog } from "../hooks";
import { NumberField } from "./number-field";
import { WaterField } from "./water-field";

function Notes({ saved, onSave }: { saved: string; onSave: (notes: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft !== saved) onSave(draft);
    setDraft(null);
  };
  return (
    <div>
      <Label htmlFor="day-notes">Notes</Label>
      <Textarea
        id="day-notes"
        className="mt-2"
        maxLength={3000}
        placeholder="Anything worth remembering about today"
        value={draft ?? saved}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
      />
    </div>
  );
}

export function DailyLog({ log, bodyMetrics }: { log: Log; bodyMetrics: boolean }) {
  const { mutate: save } = useSaveLog(log.date);
  return (
    <section aria-labelledby="daily-log" className="rounded-card border bg-card p-4 sm:p-6">
      <h2 id="daily-log" className="text-2xl">
        How is today going?
      </h2>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">All optional, saved as you go. Your weekly review uses it.</p>
      <div className="grid gap-6">
        <WaterField value={log.water_ml} onChange={(water_ml) => save({ water_ml })} />
        <NumberField
          label="Sleep last night"
          unit="hours"
          value={log.sleep_hours}
          min={0}
          max={24}
          step={0.5}
          onSave={(sleep_hours) => save({ sleep_hours })}
        />
        <ScoreInput label="Energy" value={log.energy} onChange={(energy) => save({ energy })} low="Low" high="High" />
        <ScoreInput
          label="Recovery"
          value={log.recovery}
          onChange={(recovery) => save({ recovery })}
          low="Still tired"
          high="Fresh"
        />
        <Notes saved={log.notes} onSave={(notes) => save({ notes })} />
        {bodyMetrics && (
          <details className="border-t pt-1">
            <summary className="min-h-11 py-2.5 font-semibold">Measurements, if you want them</summary>
            <div className="flex flex-wrap gap-6 pt-3">
              <NumberField
                label="Weight"
                unit="kg"
                value={log.weight_kg}
                min={30}
                max={350}
                step={0.1}
                onSave={(weight_kg) => save({ weight_kg })}
              />
              <NumberField
                label="Waist"
                unit="cm"
                value={log.waist_cm}
                min={40}
                max={250}
                step={0.5}
                onSave={(waist_cm) => save({ waist_cm })}
              />
            </div>
          </details>
        )}
      </div>
    </section>
  );
}
