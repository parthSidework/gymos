import { Suspense } from "react";
import ReceiptClient from "./receipt-client";

export default function ReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#080b12] text-gray-300">
          Loading receipt...
        </div>
      }
    >
      <ReceiptPageContent params={params} />
    </Suspense>
  );
}

async function ReceiptPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <ReceiptClient paymentId={id} />;
}