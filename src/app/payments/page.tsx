"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminShell, AdminTable } from "../_components/admin-shell";
import { Badge } from "../_components/ui/badge";
import { formatNaira, type Transaction } from "../_lib/mock-data";
import { getAdminTransactions } from "../_lib/api";
import { Withdrawals } from "../_components/withdrawals";

type Tab = "transactions" | "withdrawals";

export default function AdminPayments() {
  const [tab, setTab] = useState<Tab>("transactions");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [txLoading, setTxLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getAdminTransactions()
      .then((data) => {
        if (active) setTransactions(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        toast.error(error instanceof Error ? error.message : "Unable to load transactions");
      })
      .finally(() => {
        if (active) setTxLoading(false);
      });
    return () => { active = false; };
  }, []);

  const tabCls = (t: Tab) =>
    `px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
      tab === t
        ? "border-primary text-primary"
        : "border-transparent text-muted-foreground hover:text-foreground"
    }`;

  return (
    <AdminShell title="Payments" description="All platform transactions and withdrawal requests.">
      {/* Tabs */}
      <div className="flex gap-1 border-b border-border mb-6">
        <button className={tabCls("transactions")} onClick={() => setTab("transactions")}>
          Transactions
        </button>
        <button className={tabCls("withdrawals")} onClick={() => setTab("withdrawals")}>
          Withdrawals
        </button>
      </div>

      {/* Transactions tab */}
      {tab === "transactions" && (
        <section>
          {txLoading ? (
            <AdminTable columns={["Type", "User", "Date", "Amount", "Status"]}>
              {Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-border last:border-0">
                  <td className="px-5 py-3.5"><div className="h-4 w-20 animate-pulse rounded bg-muted" /></td>
                  <td className="px-5 py-3.5"><div className="h-4 w-28 animate-pulse rounded bg-muted" /></td>
                  <td className="px-5 py-3.5"><div className="h-4 w-24 animate-pulse rounded bg-muted" /></td>
                  <td className="px-5 py-3.5"><div className="h-4 w-16 animate-pulse rounded bg-muted" /></td>
                  <td className="px-5 py-3.5"><div className="h-5 w-16 animate-pulse rounded bg-muted" /></td>
                </tr>
              ))}
            </AdminTable>
          ) : transactions.length ? (
            <AdminTable columns={["Type", "User", "Date", "Amount", "Status"]}>
              {transactions.map((t) => (
                <tr key={t.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3.5 font-medium">{t.type}</td>
                  <td className="px-5 py-3.5">
                    <div>{t.userName || "—"}</div>
                    <div className="text-xs text-muted-foreground">{t.userEmail}</div>
                  </td>
                  <td className="px-5 py-3.5 text-muted-foreground">{t.date}</td>
                  <td className="num px-5 py-3.5 font-semibold">{formatNaira(t.amount)}</td>
                  <td className="px-5 py-3.5">
                    <Badge
                      variant="outline"
                      className={
                        t.status === "successful"
                          ? "border-success/40 text-success"
                          : t.status === "pending"
                            ? "border-gold/50 text-gold"
                            : "border-destructive/40 text-destructive"
                      }
                    >
                      {t.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </AdminTable>
          ) : (
            <p className="text-sm text-muted-foreground">No transactions found.</p>
          )}
        </section>
      )}

      {/* Withdrawals tab */}
      {tab === "withdrawals" && <Withdrawals />}
    </AdminShell>
  );
}
