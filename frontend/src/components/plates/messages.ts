import { messages, plural } from "@/i18n";

export const platesText = messages(
  {
    position: (week: number, of: number, month: number, name: string | undefined, lighter: boolean) =>
      `Week ${week} of ${of}, month ${month}: ${name}${lighter ? ", a lighter week" : ""}.`,
    weeks: (count: number) => `${count} weeks.`,
    done: (count: number) => `${count} done.`,
    monthShort: (month: number) => `Mo. ${month}`,
  },
  {
    position: (week, of, month, name, lighter) =>
      `Settimana ${week} di ${of}, mese ${month}: ${name}${lighter ? ", settimana di scarico" : ""}.`,
    weeks: (count) => `${plural(count, "settimana", "settimane")}.`,
    done: (count) => `Concluse: ${count}.`,
    monthShort: (month) => `Mese ${month}`,
  },
);
