"use client";

import type { FormEvent } from "react";
import { changeTrackedEventStatus } from "./actions";
import type { EventStatus } from "@/lib/events";

const confirmChange =
  (message: string) =>
  (event: FormEvent<HTMLFormElement>) => {
    if (!window.confirm(message)) event.preventDefault();
  };

const inputClass = "hf-input text-sm";

export default function EventStatusManager({
  eventId,
  currentStatus,
}: {
  eventId: string;
  currentStatus: EventStatus;
}) {
  const markSubmitted = changeTrackedEventStatus.bind(null, eventId, "submitted");
  const markCompleted = changeTrackedEventStatus.bind(null, eventId, "completed");
  const cancelEvent = changeTrackedEventStatus.bind(null, eventId, "cancelled");
  const postponeEvent = changeTrackedEventStatus.bind(null, eventId, "postponed");
  const restoreUpcoming = changeTrackedEventStatus.bind(null, eventId, "upcoming");

  return (
    <section className="hf-card space-y-4 p-5 sm:p-6">
      <div>
        <h2 className="font-display text-lg font-bold">Event status management</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Status changes are recorded in the activity history and notify relevant event members.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <form action={markSubmitted} onSubmit={confirmChange("Mark this event as Submitted?")}>
          <details className="rounded-xl border border-[var(--line)] p-3">
            <summary className="cursor-pointer text-sm font-semibold">Optional submission details</summary>
            <div className="mt-3 grid gap-2">
              <input className={inputClass} name="submission_reference" maxLength={500} placeholder="Submission reference" />
              <textarea className={inputClass} name="submission_note" maxLength={2000} rows={2} placeholder="Confirmation note" />
              <label className="grid gap-1 text-xs font-medium text-[var(--muted)]">
                Submission date
                <input className={inputClass} type="date" name="submission_date" />
              </label>
              <textarea className={inputClass} name="submission_remarks" maxLength={2000} rows={2} placeholder="Additional remarks" />
            </div>
          </details>
          <button type="submit" className="hf-btn-secondary mt-2 w-full" disabled={currentStatus === "submitted"}>
            Mark as Submitted
          </button>
        </form>

        <form action={markCompleted} onSubmit={confirmChange("Mark this event as Completed?")}>
          <details className="rounded-xl border border-[var(--line)] p-3">
            <summary className="cursor-pointer text-sm font-semibold">Optional completion details</summary>
            <div className="mt-3 grid gap-2">
              <label className="grid gap-1 text-xs font-medium text-[var(--muted)]">
                Completion date
                <input className={inputClass} type="date" name="completion_date" />
              </label>
              <textarea className={inputClass} name="completion_remarks" maxLength={2000} rows={2} placeholder="Final remarks" />
              <textarea className={inputClass} name="outcome" maxLength={2000} rows={2} placeholder="Result or outcome" />
              <input className={inputClass} name="evidence_url" type="url" maxLength={2000} placeholder="Evidence or reference link" />
            </div>
          </details>
          <button type="submit" className="hf-btn-primary mt-2 w-full" disabled={currentStatus === "completed"}>
            Mark as Completed
          </button>
        </form>

        <form action={cancelEvent} onSubmit={confirmChange("Cancel this event?")}>
          <textarea className={`${inputClass} mb-2`} name="remarks" maxLength={2000} rows={2} placeholder="Cancellation remarks (optional)" />
          <button type="submit" className="hf-btn-danger w-full" disabled={currentStatus === "cancelled"}>
            Cancel Event
          </button>
        </form>

        <form action={postponeEvent} onSubmit={confirmChange("Postpone this event?")}>
          <div className="mb-2 grid gap-2">
            <label className="grid gap-1 text-xs font-medium text-[var(--muted)]">
              New date, if known
              <input className={inputClass} type="date" name="new_date" />
            </label>
            <textarea className={inputClass} name="remarks" maxLength={2000} rows={2} placeholder="Postponement remarks (optional)" />
          </div>
          <button type="submit" className="hf-btn-secondary w-full" disabled={currentStatus === "postponed"}>
            Postpone Event
          </button>
        </form>
      </div>

      {currentStatus !== "upcoming" && currentStatus !== "ongoing" && (
        <form action={restoreUpcoming} onSubmit={confirmChange("Restore this event to Upcoming?")}>
          <textarea className={`${inputClass} mb-2`} name="remarks" maxLength={2000} rows={2} placeholder="Restoration remarks (optional)" />
          <button type="submit" className="hf-btn-secondary">Restore to Upcoming</button>
        </form>
      )}
    </section>
  );
}
