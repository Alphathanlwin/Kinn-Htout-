import { api } from "@/services/apiClient";

export async function getAllReportRecords() {
  const reports = new Map();
  let expectedTotal = null;
  for (let page = 0; ; page++) {
    const { data } = await api.get("/reports", { params: { page, size: 100 } });
    if (!Array.isArray(data?.content) || !Number.isInteger(data.totalPages) || !Number.isInteger(data.totalElements)) {
      throw new Error("Report data is incomplete. Refresh to retry.");
    }
    if (expectedTotal != null && data.totalElements !== expectedTotal) {
      throw new Error("Reports changed while loading. Refresh to get a complete snapshot.");
    }
    expectedTotal = data.totalElements;
    data.content.forEach((report) => reports.set(String(report.id), report));
    if (page + 1 >= data.totalPages) break;
    if (data.content.length === 0) throw new Error("A report page could not be loaded.");
  }
  if (reports.size !== expectedTotal) throw new Error("Report snapshot is incomplete. Refresh to retry.");
  return [...reports.values()];
}

