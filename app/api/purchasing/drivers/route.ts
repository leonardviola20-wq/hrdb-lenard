import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { isPurchasingDeliveryDriver } from "@/lib/purchasingDelivery";
import { prisma } from "@/lib/prisma";

async function requireAccess(request: NextRequest) {
  const session = getAuthenticatedSession(request);
  if (!session) return false;
  if (session.role === "ADMIN") return true;
  if (typeof session.id !== "number") return false;
  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { accessiblePages: true } });
  return Boolean(user?.accessiblePages.includes("/purchasing"));
}

export async function GET(request: NextRequest) {
  if (!(await requireAccess(request))) return NextResponse.json({ error: "Purchasing access required" }, { status: 403 });
  try {
    const [employees, deliveryDefaults] = await Promise.all([
      prisma.employee.findMany({
        where: { position: "Driver" },
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
        select: { id: true, firstName: true, middleName: true, lastName: true, position: true, status: true },
      }),
      prisma.purchasingDeliveryDefaults.findUnique({
        where: { id: 1 },
        include: {
          defaultDriver: {
            select: { id: true, firstName: true, middleName: true, lastName: true, position: true, status: true },
          },
        },
      }),
    ]);
    const defaultEmployee = deliveryDefaults?.defaultDriver;
    const defaultDriver = defaultEmployee && isPurchasingDeliveryDriver(defaultEmployee)
      ? {
        id: defaultEmployee.id,
        name: [defaultEmployee.firstName, defaultEmployee.middleName, defaultEmployee.lastName].filter(Boolean).join(" "),
      }
      : null;
    const drivers = employees
      .filter((employee) => isPurchasingDeliveryDriver(employee) && employee.id !== defaultDriver?.id)
      .map((employee) => ({
        id: employee.id,
        name: [employee.firstName, employee.middleName, employee.lastName].filter(Boolean).join(" "),
      }));
    return NextResponse.json({
      drivers,
      defaults: {
        driver: defaultDriver,
        motorcycleDriverName: deliveryDefaults?.motorcycleDriverName || "",
      },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Load purchasing delivery drivers error:", error);
    return NextResponse.json({ error: "Unable to load drivers" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!(await requireAccess(request))) return NextResponse.json({ error: "Purchasing access required" }, { status: 403 });
  const body = await request.json().catch(() => null) as { driverEmployeeId?: unknown } | null;
  const driverEmployeeId = body?.driverEmployeeId;
  if (!Number.isSafeInteger(driverEmployeeId) || Number(driverEmployeeId) < 1) {
    return NextResponse.json({ error: "Select a valid Driver employee" }, { status: 400 });
  }

  try {
    const employee = await prisma.employee.findUnique({
      where: { id: Number(driverEmployeeId) },
      select: { id: true, firstName: true, middleName: true, lastName: true, position: true, status: true },
    });
    if (!employee || !isPurchasingDeliveryDriver(employee)) {
      return NextResponse.json({ error: "Select an active employee with the Driver position" }, { status: 400 });
    }

    await prisma.purchasingDeliveryDefaults.upsert({
      where: { id: 1 },
      create: { id: 1, defaultDriverEmployeeId: employee.id },
      update: { defaultDriverEmployeeId: employee.id },
    });
    return NextResponse.json({
      driver: {
        id: employee.id,
        name: [employee.firstName, employee.middleName, employee.lastName].filter(Boolean).join(" "),
      },
    });
  } catch (error) {
    console.error("Save purchasing delivery driver default error:", error);
    return NextResponse.json({ error: "Unable to save the default driver" }, { status: 500 });
  }
}
