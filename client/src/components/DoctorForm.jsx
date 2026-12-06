import { useState } from "react";
import Button from "./Button.jsx";

const EMPTY_DOCTOR = {
  name: "",
  specialization: "",
  phone: "",
  email: "",
  availability: "",
  is_active: true,
};

export default function DoctorForm({ initialValues, submitting, serverError, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    ...EMPTY_DOCTOR,
    ...(initialValues || {}),
  });
  const [fieldErrors, setFieldErrors] = useState({});

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate() {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = "Doctor name is required.";
    if (form.specialization.trim().length < 2) errs.specialization = "Specialization is required.";
    if (form.phone.trim().length < 7) errs.phone = "Valid phone number is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = "Valid email is required.";
    if (form.availability.trim().length < 3) errs.availability = "Availability is required.";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    onSubmit(form);
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit} noValidate>
      {serverError ? <div className="alert-banner alert-error">{serverError}</div> : null}

      <div className="field-group">
        <label htmlFor="doc-name">Full Name *</label>
        <input
          id="doc-name"
          type="text"
          value={form.name}
          onChange={(e) => updateField("name", e.target.value)}
          placeholder="Dr. Ayesha Siddiqui"
          required
        />
        {fieldErrors.name ? <span className="field-error">{fieldErrors.name}</span> : null}
      </div>

      <div className="field-group">
        <label htmlFor="doc-spec">Specialization *</label>
        <input
          id="doc-spec"
          type="text"
          value={form.specialization}
          onChange={(e) => updateField("specialization", e.target.value)}
          placeholder="Orthodontics, Endodontics, Pediatric Dentistry..."
          required
        />
        {fieldErrors.specialization ? <span className="field-error">{fieldErrors.specialization}</span> : null}
      </div>

      <div className="form-row-2">
        <div className="field-group">
          <label htmlFor="doc-phone">Phone *</label>
          <input
            id="doc-phone"
            type="tel"
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            placeholder="+92 300 1234567"
            required
          />
          {fieldErrors.phone ? <span className="field-error">{fieldErrors.phone}</span> : null}
        </div>

        <div className="field-group">
          <label htmlFor="doc-email">Email *</label>
          <input
            id="doc-email"
            type="email"
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            placeholder="doctor@brightsmile.clinic"
            required
          />
          {fieldErrors.email ? <span className="field-error">{fieldErrors.email}</span> : null}
        </div>
      </div>

      <div className="field-group">
        <label htmlFor="doc-avail">Availability Schedule *</label>
        <input
          id="doc-avail"
          type="text"
          value={form.availability}
          onChange={(e) => updateField("availability", e.target.value)}
          placeholder="Mon–Fri, 09:00–17:00"
          required
        />
        {fieldErrors.availability ? <span className="field-error">{fieldErrors.availability}</span> : null}
      </div>

      <label className="checkbox-field">
        <input
          type="checkbox"
          checked={Boolean(form.is_active)}
          onChange={(e) => updateField("is_active", e.target.checked)}
        />
        <span>Active (available to receive new appointments)</span>
      </label>

      <div className="modal-actions">
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? "Saving..." : initialValues?.id ? "Save Changes" : "Add Doctor"}
        </Button>
      </div>
    </form>
  );
}
