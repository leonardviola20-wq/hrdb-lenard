// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/reports/contributions/analytics/route";

const routeMocks = vi.hoisted(() => ({
  authorizeReports: vi.fn(),
  sssGroupBy: vi.fn(),
  pagibigGroupBy: vi.fn(),
  queryRaw: vi.fn(),
}));

vi.mock("@/lib/sssReportAccess", () => ({
  authorizeReports: routeMocks.authorizeReports,
}));

vi.mock("@/lib/sssContributionAnalyticsPrisma", () => ({
  getSssContributionAnalyticsPrisma: () => ({
    sssReport: { groupBy: routeMocks.sssGroupBy },
  }),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    pagibigReport: { groupBy: routeMocks.pagibigGroupBy },
    $queryRaw: routeMocks.queryRaw,
  },
}));

vi.mock("@prisma/client", () => ({
  Prisma: {
    Decimal: class Decimal {
      value: number | string;
      constructor(value: number | string = 0) {
        this.value = value;
      }
      plus(other: { value: number | string }) {
        return new Decimal(Number(this.value) + Number(other.value));
      }
      toFixed(digits: number) {
        return Number(this.value).toFixed(digits);
      }
    },
    empty: { empty: true },
    sql(strings: TemplateStringsArray, ...values: unknown[]) {
      return { strings: [...strings], values };
    },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  routeMocks.authorizeReports.mockResolvedValue({});
  routeMocks.sssGroupBy.mockResolvedValue([]);
  routeMocks.pagibigGroupBy.mockResolvedValue([]);
  routeMocks.queryRaw.mockResolvedValue([]);
});

describe("GET /api/reports/contributions/analytics", () => {
  it("filters SSS, Pag-IBIG, and PhilHealth aggregates by employer", async () => {
    const response = await GET(new NextRequest(
      "http://localhost/api/reports/contributions/analytics?employerId=17",
    ));

    expect(response.status).toBe(200);
    for (const groupBy of [routeMocks.sssGroupBy, routeMocks.pagibigGroupBy]) {
      expect(groupBy).toHaveBeenCalledWith(expect.objectContaining({
        where: expect.objectContaining({ employerId: 17 }),
      }));
    }

    const philhealthQuery = JSON.stringify(routeMocks.queryRaw.mock.calls[0]?.[0]);
    expect(philhealthQuery).toContain("employerId");
    expect(philhealthQuery).toContain("17");
  });

  it("keeps all employers when the filter is absent and rejects invalid employer IDs", async () => {
    const unfilteredResponse = await GET(new NextRequest(
      "http://localhost/api/reports/contributions/analytics",
    ));

    expect(unfilteredResponse.status).toBe(200);
    for (const groupBy of [routeMocks.sssGroupBy, routeMocks.pagibigGroupBy]) {
      expect(groupBy.mock.calls[0]?.[0].where).not.toHaveProperty("employerId");
    }
    expect(JSON.stringify(routeMocks.queryRaw.mock.calls[0]?.[0])).not.toContain('report."employerId"');

    const invalidResponse = await GET(new NextRequest(
      "http://localhost/api/reports/contributions/analytics?employerId=invalid",
    ));
    expect(invalidResponse.status).toBe(400);
    expect(routeMocks.sssGroupBy).toHaveBeenCalledTimes(1);
    expect(routeMocks.pagibigGroupBy).toHaveBeenCalledTimes(1);
    expect(routeMocks.queryRaw).toHaveBeenCalledTimes(1);
  });
});
