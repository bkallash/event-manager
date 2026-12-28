import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError } from "@/lib/callApi";
import { notifyError } from "@/lib/notify";

export function showFormError<Values extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<Values>,
) {
  const details = error instanceof ApiError ? error.details : [];
  details.forEach(({ path, message }) => setError(path as Path<Values>, { message }));
  if (details.length === 0) {
    notifyError(error instanceof Error ? error.message : "Something went wrong");
  }
}
