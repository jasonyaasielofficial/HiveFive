"use client";

import { useActionState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { deleteAccount, type DeleteAccountState } from "./actions";

export default function DeleteAccount() {
  const [state, action, pending] = useActionState<DeleteAccountState, FormData>(deleteAccount, {});

  return (
    <form action={action} className="max-w-md space-y-3">
      <label className="block text-sm font-medium" htmlFor="delete-account-confirmation">
        Type <span className="font-bold">DELETE</span> to confirm
      </label>
      <input
        id="delete-account-confirmation"
        name="confirmation"
        type="text"
        autoComplete="off"
        maxLength={6}
        pattern="DELETE"
        required
        className="block w-full"
        aria-describedby={state.error ? "delete-account-error" : undefined}
      />
      {state.error && <p id="delete-account-error" className="text-sm font-medium text-red-700 dark:text-red-300" role="alert">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? <AlertTriangle size={17} aria-hidden="true" /> : <Trash2 size={17} aria-hidden="true" />}
        {pending ? "Deleting account..." : "Permanently delete account"}
      </button>
    </form>
  );
}