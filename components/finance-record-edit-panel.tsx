"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  FinanceChargeRecordForm,
  type FinanceFormValues,
} from "@/components/finance-charge-record-form";

type FinanceRecordEditPanelProps = {
  recordId: string;
  initialValues: FinanceFormValues;
};

export function FinanceRecordEditPanel({
  recordId,
  initialValues,
}: FinanceRecordEditPanelProps) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  return (
    <div className="space-y-4">
      <div className="card card-body">
        <FinanceChargeRecordForm
          recordId={recordId}
          reviewStatus="APPROVED"
          initialValues={initialValues}
          onSuccess={(successMessage) => {
            setMessage(successMessage);
            setError("");
            router.refresh();
          }}
          onError={setError}
        />
      </div>

      {message ? (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <Link href="/review" className="btn-secondary inline-flex">
        返回财务审核
      </Link>
    </div>
  );
}
