import { useEffect, useMemo, useState, type ReactNode } from "react"
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export interface DataTableColumn<T> {
  key: string
  header: ReactNode
  align?: "left" | "center" | "right"
  headerClassName?: string
  cellClassName?: string
  render: (row: T, index: number) => ReactNode
}

export interface DataTableServerPagination {
  page: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[]
  data: T[]
  getRowKey: (row: T, index: number) => string | number
  loading?: boolean
  loadingText?: string
  emptyIcon?: ReactNode
  emptyTitle?: string
  emptyDescription?: string
  paginate?: boolean
  initialPageSize?: number
  pageSizeOptions?: number[]
  itemLabel?: string
  pagination?: DataTableServerPagination
}

function getVisiblePages(
  currentPage: number,
  totalPages: number
): Array<number | "ellipsis"> {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const pages: Array<number | "ellipsis"> = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)

  if (start > 2) pages.push("ellipsis")
  for (let p = start; p <= end; p++) pages.push(p)
  if (end < totalPages - 1) pages.push("ellipsis")

  pages.push(totalPages)
  return pages
}

export function DataTable<T>({
  columns,
  data,
  getRowKey,
  loading = false,
  loadingText = "Memuat data...",
  emptyIcon,
  emptyTitle = "Belum ada data",
  emptyDescription,
  paginate = true,
  initialPageSize = 10,
  pageSizeOptions = [5, 10, 25, 50],
  itemLabel = "data",
  pagination,
}: DataTableProps<T>) {
  const [internalPage, setInternalPage] = useState(1)
  const [internalPageSize, setInternalPageSize] = useState(initialPageSize)

  const isServerPaginated = Boolean(pagination)
  const activePageSize = pagination?.pageSize ?? internalPageSize
  const totalItems = pagination?.totalItems ?? data.length
  const totalPages = Math.max(1, Math.ceil(totalItems / activePageSize))
  const currentPage = Math.min(
    Math.max(1, pagination?.page ?? internalPage),
    totalPages
  )

  // Keep client-side page clamped cleanly whenever filtered data changes
  useEffect(() => {
    if (!isServerPaginated && internalPage > totalPages) {
      setInternalPage(totalPages)
    }
  }, [isServerPaginated, internalPage, totalPages])

  const startIndex = paginate ? (currentPage - 1) * activePageSize : 0

  const visibleRows = useMemo(() => {
    if (!paginate || isServerPaginated) return data
    return data.slice(startIndex, startIndex + activePageSize)
  }, [data, paginate, isServerPaginated, startIndex, activePageSize])

  const rangeStart = totalItems === 0 ? 0 : startIndex + 1
  const rangeEnd = Math.min(startIndex + visibleRows.length, totalItems)
  const pageButtons = useMemo(
    () => getVisiblePages(currentPage, totalPages),
    [currentPage, totalPages]
  )

  const handlePageChange = (nextPage: number) => {
    const safePage = Math.min(Math.max(1, nextPage), totalPages)
    if (pagination) {
      pagination.onPageChange(safePage)
    } else {
      setInternalPage(safePage)
    }
  }

  const handlePageSizeChange = (nextSize: number) => {
    if (pagination?.onPageSizeChange) {
      pagination.onPageSizeChange(nextSize)
    } else {
      setInternalPageSize(nextSize)
      setInternalPage(1)
    }
  }

  const alignClass = (align?: "left" | "center" | "right") => {
    if (align === "right") return "text-right"
    if (align === "center") return "text-center"
    return "text-left"
  }

  return (
    <Card className="rounded-2xl border-[#E5DDD5] overflow-hidden shadow-2xs">
      <CardContent className="p-0">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#6B5B4E] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#C89B57]" />
            <span>{loadingText}</span>
          </div>
        ) : visibleRows.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            {emptyIcon && (
              <div className="w-11 h-11 rounded-2xl bg-[#FAF6F1] border border-[#E5DDD5] text-[#A8763E] mx-auto grid place-items-center">
                {emptyIcon}
              </div>
            )}
            <p className="text-sm font-semibold text-[#2C2018]">{emptyTitle}</p>
            {emptyDescription && (
              <p className="text-xs text-[#6B5B4E]">{emptyDescription}</p>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF6F1] border-b border-[#E5DDD5] text-[11px] uppercase tracking-wider text-[#6B5B4E]">
                    {columns.map((col) => (
                      <th
                        key={col.key}
                        className={cn(
                          "py-3 px-4 font-semibold whitespace-nowrap",
                          alignClass(col.align),
                          col.headerClassName
                        )}
                      >
                        {col.header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0E8DF]">
                  {visibleRows.map((row, idx) => {
                    const globalIdx = startIndex + idx
                    return (
                      <tr
                        key={getRowKey(row, globalIdx)}
                        className="hover:bg-[#FAF6F1]/75 transition-colors"
                      >
                        {columns.map((col) => (
                          <td
                            key={col.key}
                            className={cn(
                              "py-3.5 px-4 align-middle",
                              alignClass(col.align),
                              col.cellClassName
                            )}
                          >
                            {col.render(row, globalIdx)}
                          </td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {paginate && totalItems > 0 && (
              <div className="border-t border-[#E5DDD5] bg-[#FAF6F1]/75 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Summary + Page Size Selector */}
                <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3 text-xs text-[#6B5B4E]">
                  <span>
                    Menampilkan{" "}
                    <strong className="text-[#2C2018]">
                      {rangeStart}–{rangeEnd}
                    </strong>{" "}
                    dari <strong className="text-[#2C2018]">{totalItems}</strong>{" "}
                    {itemLabel}
                  </span>

                  {(!isServerPaginated || pagination?.onPageSizeChange) && (
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#6B5B4E]">
                      <span className="hidden sm:inline">Baris:</span>
                      <select
                        aria-label="Jumlah baris per halaman"
                        value={activePageSize}
                        onChange={(e) =>
                          handlePageSizeChange(Number(e.target.value))
                        }
                        className="h-8 rounded-lg border border-[#E5DDD5] bg-white px-2 text-xs font-semibold text-[#2C2018] outline-none focus:border-[#C89B57] cursor-pointer"
                      >
                        {pageSizeOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt} / hal
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>

                {/* Page Navigation Controls */}
                <div className="flex items-center justify-center sm:justify-end gap-1">
                  <button
                    type="button"
                    aria-label="Halaman sebelumnya"
                    disabled={currentPage <= 1}
                    onClick={() => handlePageChange(currentPage - 1)}
                    className="h-8 px-2.5 rounded-lg border border-[#E5DDD5] bg-white text-xs font-semibold text-[#2C2018] hover:border-[#C89B57] disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1 transition cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Prev</span>
                  </button>

                  {pageButtons.map((item, i) =>
                    item === "ellipsis" ? (
                      <span
                        key={`ellipsis-${i}`}
                        className="px-1.5 text-xs text-[#8C7868] select-none"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        aria-label={`Halaman ${item}`}
                        aria-current={item === currentPage ? "page" : undefined}
                        onClick={() => handlePageChange(item)}
                        className={cn(
                          "min-w-8 h-8 px-2 rounded-lg border text-xs font-semibold transition cursor-pointer",
                          item === currentPage
                            ? "bg-[#2C2018] text-[#E5C27A] border-[#2C2018] shadow-2xs"
                            : "bg-white text-[#6B5B4E] border-[#E5DDD5] hover:border-[#C89B57] hover:text-[#2C2018]"
                        )}
                      >
                        {item}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    aria-label="Halaman berikutnya"
                    disabled={currentPage >= totalPages}
                    onClick={() => handlePageChange(currentPage + 1)}
                    className="h-8 px-2.5 rounded-lg border border-[#E5DDD5] bg-white text-xs font-semibold text-[#2C2018] hover:border-[#C89B57] disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1 transition cursor-pointer"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
