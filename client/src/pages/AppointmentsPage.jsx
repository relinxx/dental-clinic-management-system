import { useCallback, useEffect, useState } from "react";
import { appointmentsApi, doctorsApi } from "../services/api.js";
import Button from "../components/Button.jsx";
import Badge from "../components/Badge.jsx";
import Modal from "../components/Modal.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import AppointmentForm from "../components/AppointmentForm.jsx";
import { EmptyState, ErrorBanner, LoadingState, Toast } from "../components/StatusStates.jsx";

const STATUS_OPTIONS = ["Pending", "Confirmed", "Completed", "Cancelled"];

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [doctorFilter, setDoctorFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ message: "", tone: "success" });

  // Form modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingAppt, setEditingAppt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Delete confirmation
  const [deletingAppt, setDeletingAppt] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadDoctors = useCallback(async () => {
    try {
      const res = await doctorsApi.list();
      setDoctors(res.data || []);
    } catch {
      // Handled by main error banner if API is offline
    }
  }, []);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await appointmentsApi.list({
        search,
        status: statusFilter,
        doctor_id: doctorFilter,
        date: dateFilter,
      });
      setAppointments(res.data || []);
    } catch (err) {
      setError(err.message || "Failed to load appointments.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, doctorFilter, dateFilter]);

  useEffect(() => {
    loadDoctors();
  }, [loadDoctors]);

  useEffect(() => {
    const timer = setTimeout(loadAppointments, 180);
    return () => clearTimeout(timer);
  }, [loadAppointments]);

  function showToast(message, tone = "success") {
    setToast({ message, tone });
    setTimeout(() => setToast({ message: "", tone: "success" }), 3500);
  }

  function openNewModal() {
    setEditingAppt(null);
    setFormError("");
    setFormOpen(true);
  }

  function openEditModal(appt) {
    setEditingAppt(appt);
    setFormError("");
    setFormOpen(true);
  }

  async function handleSave(payload) {
    setSubmitting(true);
    setFormError("");
    try {
      if (editingAppt?.id) {
        await appointmentsApi.update(editingAppt.id, payload);
        showToast(`Updated appointment for ${payload.patient_name}.`);
      } else {
        await appointmentsApi.create(payload);
        showToast(`Booked appointment for ${payload.patient_name}.`);
      }
      setFormOpen(false);
      await loadAppointments();
    } catch (err) {
      setFormError(err.message || "Could not save appointment.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickStatusChange(appt, nextStatus) {
    try {
      await appointmentsApi.update(appt.id, {
        patient_name: appt.patient_name,
        patient_contact: appt.patient_contact,
        doctor_id: appt.doctor_id,
        appointment_date: appt.appointment_date,
        appointment_time: appt.appointment_time,
        reason: appt.reason,
        status: nextStatus,
      });
      showToast(`Status updated to ${nextStatus} for ${appt.patient_name}.`);
      await loadAppointments();
    } catch (err) {
      showToast(err.message || "Failed to update status.", "error");
    }
  }

  async function handleConfirmDelete() {
    if (!deletingAppt) return;
    setDeleteBusy(true);
    try {
      await appointmentsApi.remove(deletingAppt.id);
      showToast(`Deleted appointment for ${deletingAppt.patient_name}.`);
      setDeletingAppt(null);
      await loadAppointments();
    } catch (err) {
      showToast(err.message || "Failed to delete appointment.", "error");
      setDeletingAppt(null);
    } finally {
      setDeleteBusy(false);
    }
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("");
    setDoctorFilter("");
    setDateFilter("");
  }

  const hasFilters = Boolean(search || statusFilter || doctorFilter || dateFilter);

  return (
    <section className="page-stack">
      <div className="page-header">
        <div>
          <h1>Appointments</h1>
          <p className="muted-text">Schedule, filter, update statuses, and prevent double-booked doctor slots.</p>
        </div>
        <Button variant="primary" onClick={openNewModal}>
          + Book Appointment
        </Button>
      </div>

      <Toast
        message={toast.message}
        tone={toast.tone}
        onDismiss={() => setToast({ message: "", tone: "success" })}
      />

      <div className="toolbar toolbar-wrap surface-card">
        <input
          type="search"
          className="search-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search patient, doctor, or reason..."
          aria-label="Search appointments"
        />
        <select
          className="filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          className="filter-select"
          value={doctorFilter}
          onChange={(e) => setDoctorFilter(e.target.value)}
          aria-label="Filter by doctor"
        >
          <option value="">All Doctors</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          className="filter-select"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter by date"
        />
        {hasFilters ? (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Reset
          </Button>
        ) : null}
      </div>

      <ErrorBanner message={error} onRetry={loadAppointments} />

      {loading ? (
        <LoadingState message="Loading appointments..." />
      ) : appointments.length === 0 ? (
        <EmptyState
          title="No appointments match this view"
          description={
            hasFilters
              ? "Try adjusting or resetting your filters."
              : "Book a new patient appointment to populate the clinic schedule."
          }
          actionLabel={hasFilters ? "Reset Filters" : "+ Book Appointment"}
          onAction={hasFilters ? clearFilters : openNewModal}
        />
      ) : (
        <div className="surface-card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => (
                  <tr key={appt.id}>
                    <td>
                      <strong>{appt.appointment_date}</strong>
                      <div className="muted-text">{appt.appointment_time}</div>
                    </td>
                    <td>
                      <strong>{appt.patient_name}</strong>
                      <div className="muted-text">{appt.patient_contact}</div>
                    </td>
                    <td>
                      <strong>{appt.doctor_name}</strong>
                      <div className="muted-text">{appt.doctor_specialization}</div>
                    </td>
                    <td>{appt.reason}</td>
                    <td>
                      <div className="status-cell">
                        <Badge label={appt.status} />
                        <select
                          className="inline-status-select"
                          value={appt.status}
                          aria-label={`Change status for ${appt.patient_name}`}
                          onChange={(e) => handleQuickStatusChange(appt, e.target.value)}
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td>
                      <div className="row-actions">
                        <Button variant="secondary" size="sm" onClick={() => openEditModal(appt)}>
                          Edit
                        </Button>
                        <Button variant="danger-soft" size="sm" onClick={() => setDeletingAppt(appt)}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={formOpen}
        title={editingAppt ? `Edit Appointment — ${editingAppt.patient_name}` : "Book New Appointment"}
        onClose={() => setFormOpen(false)}
      >
        <AppointmentForm
          key={editingAppt?.id || "new-appointment"}
          doctors={doctors}
          initialValues={editingAppt}
          submitting={submitting}
          serverError={formError}
          onSubmit={handleSave}
          onCancel={() => setFormOpen(false)}
        />
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deletingAppt)}
        title="Delete Appointment"
        message={
          deletingAppt
            ? `Permanently delete ${deletingAppt.patient_name}'s appointment with ${deletingAppt.doctor_name} on ${deletingAppt.appointment_date} at ${deletingAppt.appointment_time}?`
            : ""
        }
        busy={deleteBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingAppt(null)}
      />
    </section>
  );
}
