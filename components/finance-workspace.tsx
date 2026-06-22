"use client";

import { useState } from "react";
import { FinanceReviewPanel } from "@/components/finance-review-panel";
import { FinanceRecordsList } from "@/components/finance-records-list";

type Tab = "pending" | "all";

export function FinanceWorkspace() {
  const [tab, setTab] = useState<Tab>("pending");

  return (
    <div className="space-y-6">
      <div className="segment-tabs">
        <button
          type="button"
          onClick={() => setTab("pending")}
          className={`segment-tab ${
            tab === "pending" ? "segment-tab-active" : "segment-tab-inactive"
          }`}
        >
          待审核
        </button>
        <button
          type="button"
          onClick={() => setTab("all")}
          className={`segment-tab ${
            tab === "all" ? "segment-tab-active" : "segment-tab-inactive"
          }`}
        >
          全部记录
        </button>
      </div>

      {tab === "pending" ? <FinanceReviewPanel /> : <FinanceRecordsList />}
    </div>
  );
}
