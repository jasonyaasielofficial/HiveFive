"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { resetChallengeParticipant } from "./actions";

export default function ResetForm({ userId, name }: { userId: string; name: string }) {
  const [confirmed, setConfirmed] = useState(false);

  return (
    <form
      action={resetChallengeParticipant.bind(null, userId)}
      onSubmit={(event) => {
        if (!confirmed) {
          event.preventDefault();
          setConfirmed(true);
          return;
        }
        if (!window.confirm(`Reset ${name}'s challenge progress, achievements, and activity? Their private notes will be kept.`)) {
          event.preventDefault();
        }
      }}
    >
      <button type="submit" className={confirmed ? "hf-btn-danger py-1.5 text-xs" : "hf-btn-secondary py-1.5 text-xs"}>
        <RotateCcw size={13} />
        {confirmed ? "Confirm reset" : "Reset participant"}
      </button>
      {confirmed && (
        <button type="button" onClick={() => setConfirmed(false)} className="ml-2 text-xs text-[var(--muted)] hover:underline">
          Cancel
        </button>
      )}
    </form>
  );
}
