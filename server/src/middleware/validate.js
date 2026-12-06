const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}(:\d{2})?$/;
export const VALID_APPOINTMENT_STATUSES = ["Pending", "Confirmed", "Completed", "Cancelled"];

export function validateDoctorPayload(body = {}) {
  const errors = {};
  const name = String(body.name || "").trim();
  const specialization = String(body.specialization || "").trim();
  const phone = String(body.phone || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const availability = String(body.availability || "").trim();
  const is_active = body.is_active !== undefined ? Boolean(body.is_active) : true;

  if (name.length < 2) errors.name = "Doctor name is required (at least 2 characters).";
  if (specialization.length < 2) errors.specialization = "Specialization is required.";
  if (phone.length < 7) errors.phone = "Valid phone number is required.";
  if (!EMAIL_RE.test(email)) errors.email = "A valid email address is required.";
  if (availability.length < 3) errors.availability = "Availability schedule is required.";

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { name, specialization, phone, email, availability, is_active },
  };
}

export function validateAppointmentPayload(body = {}) {
  const errors = {};
  const patient_name = String(body.patient_name || "").trim();
  const patient_contact = String(body.patient_contact || "").trim();
  const doctor_id = Number(body.doctor_id);
  const appointment_date = String(body.appointment_date || "").trim();
  const appointment_time = String(body.appointment_time || "").trim().slice(0, 5);
  const reason = String(body.reason || "").trim();
  const status = String(body.status || "Pending").trim();

  if (patient_name.length < 2) errors.patient_name = "Patient name is required.";
  if (patient_contact.length < 5) errors.patient_contact = "Patient phone or email is required.";
  if (!Number.isInteger(doctor_id) || doctor_id <= 0) errors.doctor_id = "Please select a valid doctor.";
  if (!DATE_RE.test(appointment_date)) errors.appointment_date = "Valid appointment date (YYYY-MM-DD) is required.";
  if (!TIME_RE.test(appointment_time)) errors.appointment_time = "Valid appointment time (HH:MM) is required.";
  if (reason.length < 3) errors.reason = "Reason for visit is required.";
  if (!VALID_APPOINTMENT_STATUSES.includes(status)) {
    errors.status = `Status must be one of: ${VALID_APPOINTMENT_STATUSES.join(", ")}.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      patient_name,
      patient_contact,
      doctor_id,
      appointment_date,
      appointment_time,
      reason,
      status,
    },
  };
}
