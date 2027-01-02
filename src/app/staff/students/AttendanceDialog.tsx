"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { X, CalendarCheck, Loader2 } from "lucide-react";
import {
  getStudentAttendance,
  saveStudentAttendance,
  type AttendanceRecord,
  type AttendanceStatus,
} from "@/actions/attendance";

interface AttendanceStudent {
  databaseId: string;
  id: string;
  name: string;
  className: string;
}

interface AttendanceDialogProps {
  students: AttendanceStudent[];
  initialStudentId?: string;
  onClose: () => void;
  onSaved?: (studentId: string) => void;
}

const attendanceOptions: {
  value: AttendanceStatus;
  label: string;
  color: string;
}[] = [
  {
    value: "present",
    label: "Present",
    color: "bg-[#DDF2E9] text-[#187055]",
  },
  {
    value: "late",
    label: "Late",
    color: "bg-amber-100 text-amber-800",
  },
  {
    value: "absent",
    label: "Absent",
    color: "bg-red-100 text-red-700",
  },
];

function getToday(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

interface AttendanceEditorProps {
  studentId: string;
  date: string;
  onBusyChange: (busy: boolean) => void;
  onReload: () => void;
  onSaved?: (studentId: string) => void;
}

function AttendanceEditor({
  studentId,
  date,
  onBusyChange,
  onReload,
  onSaved,
}: AttendanceEditorProps) {
  const [record, setRecord] = useState<AttendanceRecord | null>(null);
  const [status, setStatus] = useState<AttendanceStatus | "">("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [success, setSuccess] = useState("");

  const submitLock = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    let active = true;
    mounted.current = true;

    async function loadAttendance() {
      try {
        const result = await getStudentAttendance(studentId, date);

        if (!active) return;

        if (!result.success) {
          setLoadError(result.error);
          return;
        }

        setRecord(result.data);
        setStatus(result.data?.status ?? "");
      } catch {
        if (active) {
          setLoadError("Unable to load attendance.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadAttendance();

    return () => {
      active = false;
      mounted.current = false;
    };
  }, [studentId, date]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!status || submitLock.current || loading || loadError) return;

    submitLock.current = true;
    onBusyChange(true);
    setSaving(true);
    setSaveError("");
    setSuccess("");

    try {
      const result = await saveStudentAttendance({
        studentId,
        attendanceDate: date,
        status,
        revision: record?.revision ?? null,
      });

      if (!mounted.current) return;

      if (!result.success) {
        setSaveError(result.error);
        return;
      }

      setRecord(result.data);
      setStatus(result.data.status);
      setSuccess("Attendance saved successfully.");
      onSaved?.(studentId);
    } catch {
      if (mounted.current) {
        setSaveError("Unable to save attendance. Please try again.");
      }
    } finally {
      submitLock.current = false;

      if (mounted.current) {
        setSaving(false);
        onBusyChange(false);
      }
    }
  }

  if (loading) {
    return (
      <div
        role="status"
        className="flex items-center gap-2 py-6 text-sm text-gray-500"
      >
        <Loader2 size={18} className="animate-spin" />
        Loading attendance...
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
        <p role="alert">{loadError}</p>
        <button
          type="button"
          onClick={onReload}
          className="mt-3 font-semibold underline"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <fieldset disabled={saving}>
        <legend className="mb-3 text-sm font-medium text-[#374151]">
          Attendance status
        </legend>

        <div className="grid gap-3 sm:grid-cols-3">
          {attendanceOptions.map((option) => (
            <label
              key={option.value}
              className={`flex cursor-pointer items-center gap-2 rounded-xl border p-4 text-sm font-semibold transition-colors ${
                status === option.value
                  ? "border-[#187055] ring-2 ring-[#187055]/20"
                  : "border-[#D8E4DF]"
              } ${option.color}`}
            >
              <input
                type="radio"
                name="attendance-status"
                value={option.value}
                checked={status === option.value}
                onChange={() => {
                  setStatus(option.value);
                  setSuccess("");
                }}
                className="accent-[#187055]"
                required
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      {saveError && (
        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          <p role="alert">{saveError}</p>
          <button
            type="button"
            onClick={onReload}
            className="mt-2 font-semibold underline"
          >
            Reload record
          </button>
        </div>
      )}

      {success && (
        <p
          role="status"
          className="rounded-xl bg-[#DDF2E9] p-4 text-sm text-[#187055]"
        >
          {success}
        </p>
      )}

      <div className="flex justify-end border-t border-[#D8E4DF] pt-5">
        <button
          type="submit"
          disabled={!status || saving || Boolean(saveError)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#187055] px-6 py-3 text-sm font-semibold text-white hover:bg-[#145C46] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving && <Loader2 size={17} className="animate-spin" />}
          {saving
            ? "Saving..."
            : record
              ? "Update attendance"
              : "Save attendance"}
        </button>
      </div>
    </form>
  );
}

export default function AttendanceDialog({
  students,
  initialStudentId,
  onClose,
  onSaved,
}: AttendanceDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const busyRef = useRef(false);

  const [studentId, setStudentId] = useState(initialStudentId ?? "");
  const [date, setDate] = useState(getToday);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  const selectedStudent = students.find(
    (student) => student.databaseId === studentId
  );

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  function handleClose() {
    if (!busyRef.current) onClose();
  }

  function handleBusyChange(value: boolean) {
    busyRef.current = value;
    setBusy(value);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="attendance-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[92%] max-w-[775px] overflow-y-auto rounded-[22px] bg-white p-7 text-[#111827] shadow-2xl backdrop:bg-[#082F27]/70 backdrop:backdrop-blur-sm sm:p-9"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <CalendarCheck size={26} className="mb-3 text-[#187055]" />

          <h2
            id="attendance-title"
            className="text-2xl font-semibold text-[#082F27]"
          >
            Record student attendance
          </h2>

          <p className="mt-2 text-sm text-[#72839A]">
            {selectedStudent?.className ?? "Select a student"}
          </p>
        </div>

        <button
          type="button"
          onClick={handleClose}
          disabled={busy}
          aria-label="Close attendance form"
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
        >
          <X size={22} />
        </button>
      </div>

      <div className="mt-7 space-y-5">
        <div>
          <label
            htmlFor="attendance-student"
            className="mb-2 block text-sm font-medium"
          >
            Student
          </label>

          <select
            id="attendance-student"
            value={studentId}
            disabled={busy}
            onChange={(event) => setStudentId(event.target.value)}
            className="w-full rounded-xl border border-[#D8E4DF] bg-white px-4 py-3 text-sm"
          >
            <option value="">Select a student</option>

            {students.map((student) => (
              <option
                key={student.databaseId}
                value={student.databaseId}
              >
                {student.name} ({student.id})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="attendance-date"
            className="mb-2 block text-sm font-medium"
          >
            Attendance date
          </label>

          <input
            id="attendance-date"
            type="date"
            value={date}
            max={getToday()}
            disabled={busy}
            onChange={(event) => setDate(event.target.value)}
            className="w-full rounded-xl border border-[#D8E4DF] bg-white px-4 py-3 text-sm"
          />
        </div>

        {studentId && date && (
          <AttendanceEditor
            key={`${studentId}-${date}-${reload}`}
            studentId={studentId}
            date={date}
            onBusyChange={handleBusyChange}
            onReload={() => setReload((previous) => previous + 1)}
            onSaved={onSaved}
          />
        )}
      </div>
    </dialog>
  );
}