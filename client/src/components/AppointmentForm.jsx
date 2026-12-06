import { useState } from "react";
import Button from "./Button.jsx";

const STATUSES = ["Pending", "Confirmed", "Completed", "Cancelled"];

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function AppointmentForm({
  doctors = [],
  initialValues,
  submitting,
  serverError,
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState({
    patient_name: initialValues?.patient_name || "",
    patient_contact: initialValues?.patient_contact || "",
    doctor_id: initialValues?.doctor_id ? String(initialValues.doctor_id) : "",
    appointment_date: initialValues?.appointment_date || todayISO(),
    appointment_time: initialValues?.appointment_time || "10:00",
    reason: initialValues?.reason || "",
    status: initialValues?.status || "Pending",
  });
  const [fieldErrors, setFieldErrors] = useState({});

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate() {
    const errs = {};
    if (form.patient_name.trim().length < 2) errs.patient_name = "Patient name is required.";
    if (form.patient_contact.trim().length < 5) errs.patient_contact = "Patient phone or email is required.";
    if (!form.doctor_id) errs.doctor_id = "Please select a doctor.";
    if (!form.appointment_date) errs.appointment_date = "Date is required.";
    if (!form.appointment_time) errs.appointment_time = "Time is required.";
    if (form.reason.trim().length < 3) errs.reason = "Reason for visit is required.";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      ...form,
      doctor_id: Number(form.doctor_id),
    });
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit} noValidate>
      {serverError ? <div className="alert-banner alert-error">{serverError}</div> : null}

      <div className="form-row-2">
        <div className="field-group">
          <label htmlFor="appt-patient">Patient Name *</label>
          <input
            id="appt-patient"
            type="text"
            value={form.patient_name}
            onChange={(e) => updateField("patient_name", e.target.value)}
            placeholder="Hamza Riaz"
            required
          />
          {fieldErrors.patient_name ? <span className="field-error">{fieldErrors.patient_name}</span> : null}
        </div>

        <div className="field-group">
          <label htmlFor="appt-contact">Patient Contact (Phone or Email) *</label>
          <input
            id="appt-contact"
            type="text"
            value={form.patient_contact}
            onChange={(e) => updateField("patient_contact", e.target.value)}
            placeholder="+92 301 8845120"
            required
          />
          {fieldErrors.patient_contact ? <span className="field-error">{fieldErrors.patient_contact}</span> : null}
        </div>
      </div>

      <div className="field-group">
        <label htmlFor="appt-doctor">Doctor *</label>
        <select
          id="appt-doctor"
          value={form.doctor_id}
          onChange={(e) => updateField("doctor_id", e.target.value)}
          required
        >
          <option value="">Select a doctor...</option>
          {doctors.map((doc) => (
            <option key={doc.id} value={doc.id}>
              {doc.name} — {doc.specialization} {doc.is_active ? "" : "(Inactive)"}
            </option>
          ))}
        </select>
        {fieldErrors.doctor_id ? <span className="field-error">{fieldErrors.doctor_id}</span> : null}
      </div>

      <div className="form-row-3">
        <div className="field-group">
          <label htmlFor="appt-date">Date *</label>
          <input
            id="appt-date"
            type="date"
            value={form.appointment_date}
            onChange={(e) => updateField("appointment_date", e.target.value)}
            required
          />
          {fieldErrors.appointment_date ? <span className="field-error">{fieldErrors.appointment_date}</span> : null}
        </div>

        <div className="field-group">
          <label htmlFor="appt-time">Time *</label>
          <input
            id="appt-time"
            type="time"
            value={form.appointment_time}
            onChange={(e) => updateField("appointment_time", e.target.value)}
            required
          />
          {fieldErrors.appointment_time ? <span className="field-error">{fieldErrors.appointment_time}</span> : null}
        </div>

        <div className="field-group">
          <label htmlFor="appt-status">Status *</label>
          <select
            id="appt-status"
            value={form.status}
            onChange={(e) => updateField("status", e.target.value)}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field-group">
        <label htmlFor="appt-reason">Reason for Visit *</label>
        <textarea
          id="appt-reason"
          rows={3}
          value={form.reason}
          onChange={(e) => updateField("reason", e.target.value)}
          placeholder="Routine dental checkup, root canal follow-up, orthodontics..."
          required
        />
        {fieldErrors.reason ? <span className="field-error">{fieldErrors.reason}</span> : null}
      </div>

      <div className="modal-actions">
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? "Saving..." : initialValues?.id ? "Update Appointment" : "Book Appointment"}
        </Button>
      </div>
    </form>
  );
}
