"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminTable } from "./admin-shell";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Skeleton } from "./ui/skeleton";
import { formatNaira } from "../_lib/mock-data";
import { checkWithdrawal, getAdminWithdrawals, reviewWithdrawal, type AdminWithdrawal } from "../_lib/api";

const COLUMNS = ["Date", "User", "Bank account", "Amount", "Status", ""];

const TONE: Record<string, string> = {
  success: "border-success/40 text-success",
  pending: "border-gold/50 text-gold",
  processing: "border-primary/40 text-primary",
  failed: "border-destructive/40 text-destructive",
  rejected: "border-destructive/40 text-destructive",
};

const LABEL: Record<string, string> = {
  pending: "Waiting for approval",
  processing: "Being sent",
  success: "Paid",
  failed: "Failed, refunded",
  rejected: "Rejected, refunded",
  old: "Old record",
};

export function Withdrawals() {
  const [rows, setRows] = useState<AdminWithdrawal[] | null>(null);
  const [review, setReview] = useState<{ row: AdminWithdrawal; action: "approve" | "reject" } | null>(null);
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      // Everything waiting comes first, however old it is.
      const [waiting, recent] = await Promise.all([getAdminWithdrawals("pending"), getAdminWithdrawals()]);
      setRows([...waiting, ...recent.filter((r) => r.status !== "pending")]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load withdrawals");
      setRows([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function open(row: AdminWithdrawal, action: "approve" | "reject") {
    setReview({ row, action });
    setPassword("");
    setReason("");
  }

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    if (!review || busy) return;
    setBusy(true);
    try {
      await reviewWithdrawal(review.row.id, review.action, { password, reason: reason || undefined });
      toast.success(review.action === "approve" ? "Approved and sent to Paystack" : "Rejected and refunded");
      setReview(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That did not work");
    } finally {
      setBusy(false);
      load();
    }
  }

  async function check(id: string) {
    setBusy(true);
    try {
      const { status } = await checkWithdrawal(id);
      toast.success(`Status: ${LABEL[status] ?? status}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to check");
    } finally {
      setBusy(false);
      load();
    }
  }

  if (rows === null) return <Skeleton className="h-64 w-full" />;
  if (!rows.length) return <p className="text-sm text-muted-foreground">No withdrawals found.</p>;

  return (
    <>
      {review && (
        <form onSubmit={confirm} className="mb-5 space-y-3 rounded-lg border border-border p-4">
          <p className="text-sm">
            {review.action === "approve" ? "Send" : "Refund"}{" "}
            <span className="font-semibold">{formatNaira(review.row.amount)}</span>{" "}
            {review.action === "approve"
              ? `to ${review.row.accountName}, ${review.row.bankName ?? ""} ${review.row.accountNumber}`
              : `back to the wallet of ${review.row.userName || review.row.userEmail || "this user"}`}
            ?
          </p>
          {review.action === "reject" && (
            <Input placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
          )}
          <Input
            type="password"
            autoComplete="current-password"
            placeholder="Your admin password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" disabled={busy || !password}>
              {busy ? "Please wait" : review.action === "approve" ? "Approve and send" : "Reject and refund"}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => setReview(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <AdminTable columns={COLUMNS}>
        {rows.map((w) => (
          <tr key={w.id} className="border-b border-border last:border-0">
            <td className="px-5 py-3.5 text-muted-foreground">{w.date}</td>
            <td className="px-5 py-3.5">
              <div className="font-medium">{w.userName || "—"}</div>
              <div className="text-xs text-muted-foreground">{w.userEmail}</div>
            </td>
            <td className="px-5 py-3.5">
              {w.accountNumber ? (
                <>
                  <div>{w.accountName}</div>
                  <div className="text-xs text-muted-foreground">{w.bankName} {w.accountNumber}</div>
                </>
              ) : "—"}
            </td>
            <td className="num px-5 py-3.5 font-semibold">{formatNaira(w.amount)}</td>
            <td className="px-5 py-3.5">
              <Badge variant="outline" className={TONE[w.status] ?? ""}>{LABEL[w.status] ?? w.status}</Badge>
              {w.note && <div className="mt-1 max-w-56 text-xs text-muted-foreground">{w.note}</div>}
            </td>
            <td className="px-5 py-3.5">
              {w.status === "pending" && (
                <div className="flex gap-2">
                  <Button size="sm" disabled={busy} onClick={() => open(w, "approve")}>Approve</Button>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => open(w, "reject")}>Reject</Button>
                </div>
              )}
              {w.status === "processing" && (
                <Button size="sm" variant="outline" disabled={busy} onClick={() => check(w.id)}>Check status</Button>
              )}
            </td>
          </tr>
        ))}
      </AdminTable>
    </>
  );
}
