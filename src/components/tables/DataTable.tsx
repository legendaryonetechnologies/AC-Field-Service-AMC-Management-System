import { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowUpDown, ChevronLeft, ChevronRight, Download, Search, FileSpreadsheet, FileText } from 'lucide-react';
import { Button, Input } from '@/components/ui/primitives';
import { exportToCsv, exportToExcel, exportToPdf, type ExportColumn } from '@/utils/export';
import { toast } from 'sonner';

interface DataTableProps<T extends object> {
  data: T[];
  columns: ColumnDef<T, any>[];
  searchPlaceholder?: string;
  exportFilename?: string;
  exportTitle?: string;
  exportColumns?: ExportColumn<T>[];
  pageSize?: number;
  toolbarExtra?: React.ReactNode;
  onRowClick?: (row: T) => void;
  emptyText?: string;
}

export function DataTable<T extends object>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  exportFilename,
  exportTitle,
  exportColumns,
  pageSize = 12,
  toolbarExtra,
  onRowClick,
  emptyText = 'No matching records found.',
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const memoData = useMemo(() => data, [data]);

  const table = useReactTable({
    data: memoData,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize } },
  });

  const handleExportCsv = () => {
    if (!exportColumns || !exportFilename) return;
    const rows = table.getFilteredRowModel().rows.map((r) => r.original);
    exportToCsv(exportFilename, exportColumns, rows);
    toast.success(`Exported ${rows.length} rows to CSV`);
  };

  const handleExportExcel = async () => {
    if (!exportColumns || !exportFilename) return;
    const rows = table.getFilteredRowModel().rows.map((r) => r.original);
    await exportToExcel(exportFilename, exportTitle || 'Report', exportColumns, rows);
    toast.success(`Exported ${rows.length} rows to Excel`);
  };

  const handleExportPdf = async () => {
    if (!exportColumns || !exportFilename) return;
    const rows = table.getFilteredRowModel().rows.map((r) => r.original);
    await exportToPdf(exportFilename, exportTitle || 'LEO ClimateCare Report', exportColumns, rows, `Records: ${rows.length} (Filtered demonstration dataset)`);
    toast.success(`Exported ${rows.length} rows to PDF`);
  };

  return (
    <div className="panel-card overflow-hidden">
      <div className="p-3.5 border-b border-border flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 bg-surface-secondary/35">
        <div className="flex items-center gap-2 flex-wrap flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8 h-8 text-xs"
            />
          </div>
          {toolbarExtra}
        </div>
        {exportColumns && exportFilename && (
          <div className="flex items-center gap-1.5 shrink-0">
            <Button variant="outline" size="sm" onClick={handleExportCsv} title="Export CSV">
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportExcel} title="Export Excel">
              <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportPdf} title="Export PDF">
              <FileText className="h-3.5 w-3.5" /> PDF
            </Button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-border bg-surface-secondary/60">
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={`px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap ${
                        canSort ? 'cursor-pointer select-none hover:text-foreground' : ''
                      }`}
                    >
                      <div className="inline-flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && <ArrowUpDown className="h-3 w-3 opacity-50" />}
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border text-[13px]">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-muted-foreground">
                  {emptyText}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={`table-row-hover ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3.5 py-2.5 align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="px-3.5 py-2.5 border-t border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-muted-foreground bg-surface-secondary/20">
        <div className="tabular-nums">
          Showing {table.getRowModel().rows.length} of {table.getFilteredRowModel().rows.length} records
        </div>
        <div className="flex items-center gap-2">
          <span className="tabular-nums">
            Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
