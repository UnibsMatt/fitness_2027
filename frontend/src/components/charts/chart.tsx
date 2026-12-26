import { Table2, ChartLine } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { formatNumber, messages } from "@/i18n";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { chartTheme, phaseColor } from "./theme";

export { chartTheme, phaseColor };

const t = messages(
  {
    showChart: (title: string) => `Show chart: ${title}`,
    showTable: (title: string) => `Show table: ${title}`,
    chart: "Chart",
    table: "Table",
    tableName: (title: string) => `${title}, table`,
    notLogged: "Not logged",
  },
  {
    showChart: (title) => `Mostra il grafico: ${title}`,
    showTable: (title) => `Mostra la tabella: ${title}`,
    chart: "Grafico",
    table: "Tabella",
    tableName: (title) => `${title}, tabella`,
    notLogged: "Non registrato",
  },
);

export interface ChartTable {
  columns: string[];
  rows: (string | number | null)[][];
}

interface ChartFrameProps {
  title: string;
  description?: ReactNode;
  table: ChartTable;
  children: ReactNode;
}

/** A card around one chart. The same data is always available as a table. */
export function ChartFrame({ title, description, table, children }: ChartFrameProps) {
  const [showTable, setShowTable] = useState(false);
  return (
    <Card>
      <div className="flex items-start justify-between gap-3 p-4 pb-0 sm:p-5 sm:pb-0">
        <div className="min-w-0 space-y-1">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        <Button variant="ghost" size="sm" onClick={() => setShowTable(!showTable)} aria-label={showTable ? t.showChart(title) : t.showTable(title)}>
          {showTable ? <ChartLine aria-hidden /> : <Table2 aria-hidden />}
          <span className="hidden sm:inline">{showTable ? t.chart : t.table}</span>
        </Button>
      </div>
      <CardContent>{showTable ? <DataTable title={title} table={table} /> : children}</CardContent>
    </Card>
  );
}

function DataTable({ title, table }: { title: string; table: ChartTable }) {
  return (
    <div className="max-h-80 overflow-auto" tabIndex={0} role="region" aria-label={t.tableName(title)}>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-input">
            {table.columns.map((column) => <th key={column} scope="col" className="py-2 pr-4 font-semibold">{column}</th>)}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, index) => (
            <tr key={index} className="border-b last:border-0">
              {row.map((cell, cellIndex) => <td key={cellIndex} className="py-2 pr-4">{typeof cell === "number" ? formatNumber(cell) : (cell ?? t.notLogged)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
