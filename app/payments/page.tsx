import PaymentsLanding from "@/components/payments/landing/PaymentsLanding";

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ employerId?: string | string[] }>;
}) {
  const { employerId } = await searchParams;
  const selectedEmployerId = typeof employerId === "string" && /^\d+$/.test(employerId) && Number(employerId) > 0
    ? employerId
    : undefined;
  return <PaymentsLanding initialEmployerId={selectedEmployerId} />;
}
