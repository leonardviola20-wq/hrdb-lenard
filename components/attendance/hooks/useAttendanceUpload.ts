"use client";

import { type ChangeEvent, useCallback, useState } from "react";
import { errorMessage, requestJson, type AttendanceNotice } from "./useAttendanceReport";

/**
 * Sequential multi-file attendance upload. Each file is its own request/
 * transaction, so counts are summed and per-file failures are reported without
 * discarding the successful ones. After the batch, the caller's reload runs so
 * both the daily and any open range report reflect the new punches.
 */
export function useAttendanceUpload(reload: () => Promise<void>) {
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState<AttendanceNotice | null>(null);

  const uploadFiles = useCallback(async (files: File[]) => {
    if (files.length === 0) return;
    setUploading(true);
    setMessage("");
    setNotice(null);
    let imported = 0;
    let duplicates = 0;
    let unmatched = 0;
    let skipped = 0;
    const unmatchedBiometricNos = new Set<string>();
    const failures: string[] = [];
    try {
      for (const file of files) {
        const formData = new FormData();
        formData.set("file", file);
        try {
          const data = await requestJson("/api/attendance", { method: "POST", body: formData });
          imported += Number(data.importedRows) || 0;
          duplicates += Number(data.duplicateRows) || 0;
          unmatched += Number(data.unmatchedRows) || 0;
          for (const biometricNo of (data.unmatchedBiometricNos as string[] | undefined) ?? []) {
            unmatchedBiometricNos.add(biometricNo);
          }
          skipped += Number(data.skippedRows) || 0;
        } catch (error) {
          failures.push(`${file.name}: ${errorMessage(error, "upload failed")}`);
        }
      }

      try {
        await reload();
      } catch (refreshError) {
        setMessage(errorMessage(refreshError, "Unable to refresh the attendance report"));
      }

      if (failures.length === files.length) {
        setMessage(`Upload failed. ${failures.join(" · ")}`);
        return;
      }

      const unmatchedList = [...unmatchedBiometricNos];
      const unmatchedDetail = unmatchedList.length > 0
        ? ` (${unmatchedList.slice(0, 10).join(", ")}${unmatchedList.length > 10 ? ", ..." : ""})`
        : "";
      const summary = files.length === 1
        ? `${files[0].name}: ${imported} punches imported, ${duplicates} duplicates skipped, ${unmatched} unmatched biometric numbers${unmatchedDetail}, and ${skipped} invalid rows skipped.`
        : `${files.length} files processed: ${imported} punches imported, ${duplicates} duplicates skipped, ${unmatched} unmatched biometric numbers${unmatchedDetail}, and ${skipped} invalid rows skipped.`;
      setNotice({
        title: "Upload complete",
        message: failures.length > 0 ? `${summary} Failed: ${failures.join(" · ")}` : summary,
      });
    } catch (error) {
      setMessage(errorMessage(error, "Unable to upload attendance records"));
    } finally {
      setUploading(false);
    }
  }, [reload]);

  const handleFileInput = useCallback(async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    const input = event.currentTarget;
    await uploadFiles(files);
    // Clear the input so selecting the same file again re-triggers onChange.
    if (input) input.value = "";
  }, [uploadFiles]);

  return { uploading, message, notice, setNotice, uploadFiles, handleFileInput };
}
