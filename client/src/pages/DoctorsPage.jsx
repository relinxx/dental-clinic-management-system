import { useCallback, useEffect, useState } from "react";
import { doctorsApi } from "../services/api.js";
import Button from "../components/Button.jsx";
import Badge from "../components/Badge.jsx";
import Modal from "../components/Modal.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import DoctorForm from "../components/DoctorForm.jsx";
import DoctorDetailModal from "../components/DoctorDetailModal.jsx";
import { EmptyState, ErrorBanner, LoadingState, Toast } from "../components/StatusStates.jsx";

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ message: "", tone: "success" });

  // Form modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Detail modal state
  const [detailDoctor, setDetailDoctor] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Delete dialog state
  const [deletingDoctor, setDeletingDoctor] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadDoctors = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await doctorsApi.list({ search, status: statusFilter });
      setDoctors(res.data || []);
    } catch (err) {
      setError(err.message || "Failed to load doctors.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(loadDoctors, 180);
    return () => clearTimeout(timer);
  }, [loadDoctors]);

  function showToast(message, tone = "success") {
    setToast({ message, tone });
    setTimeout(() => setToast({ message: "", tone: "success" }), 3500);
  }

  function openAddModal() {
    setEditingDoctor(null);
    setFormError("");
    setFormOpen(true);
  }

  function openEditModal(doc) {
    setEditingDoctor(doc);
    setFormError("");
    setFormOpen(true);
  }

  async function openDetailModal(docId) {
    setDetailLoading(true);
    setDetailDoctor(null);
    try {
      const res = await doctorsApi.getById(docId);
      setDetailDoctor(res.data);
    } catch (err) {
      showToast(err.message || "Could not load doctor details.", "error");
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleSave(payload) {
    setSubmitting(true);
    setFormError("");
    try {
      if (editingDoctor?.id) {
        await doctorsApi.update(editingDoctor.id, payload);
        showToast(`Updated ${payload.name}.`);
      } else {
        await doctorsApi.create(payload);
        showToast(`Added ${payload.name} to clinic roster.`);
      }
      setFormOpen(false);
      await loadDoctors();
    } catch (err) {
      setFormError(err.message || "Could not save doctor.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingDoctor) return;
    setDeleteBusy(true);
    try {
      await doctorsApi.remove(deletingDoctor.id);
      showToast(`Deleted ${deletingDoctor.name}.`);
      setDeletingDoctor(null);
      await loadDoctors();
    } catch (err) {
      showToast(err.message || "Could not delete doctor.", "error");
      setDeletingDoctor(null);
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <section className="page-stack">
      <div className="page-header">
        <div>
          <h1>Doctors</h1>
          <p className="muted-text">Manage clinic specialists, schedules, contact details, and active status.</p>
        </div>
        <Button variant="primary" onClick={openAddModal}>
          + Add Doctor
        </Button>
      </div>

      <Toast
        message={toast.message}
        tone={toast.tone}
        onDismiss={() => setToast({ message: "", tone: "success" })}
      />

      <div className="toolbar surface-card">
        <input
          type="search"
          className="search-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search doctors by name, specialization, or email..."
          aria-label="Search doctors"
        />
        <select
          className="filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Inactive Only</option>
        </select>
      </div>

      <ErrorBanner message={error} onRetry={loadDoctors} />

      {loading ? (
        <LoadingState message="Loading doctors..." />
      ) : doctors.length === 0 ? (
        <EmptyState
          title="No doctors found"
          description={
            search || statusFilter
              ? "Try clearing your search or status filter to view all clinic doctors."
              : "Add your first dentist or specialist to start scheduling appointments."
          }
          actionLabel="+ Add Doctor"
          onAction={openAddModal}
        />
      ) : (
        <div className="surface-card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Doctor</th>
                  <th>Specialization</th>
                  <th>Contact</th>
                  <th>Availability</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <strong>{doc.name}</strong>
                      <div className="muted-text">{doc.appointment_count || 0} active visit(s)</div>
                    </td>
                    <td>{doc.specialization}</td>
                    <td>
                      <div>{doc.phone}</div>
                      <div className="muted-text">{doc.email}</div>
                    </td>
                    <td>{doc.availability}</td>
                    <td>
                      <Badge label={doc.is_active ? "Active" : "Inactive"} />
                    </td>
                    <td>
                      <div className="row-actions">
                        <Button variant="ghost" size="sm" onClick={() => openDetailModal(doc.id)}>
                          View
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => openEditModal(doc)}>
                          Edit
                        </Button>
                        <Button variant="danger-soft" size="sm" onClick={() => setDeletingDoctor(doc)}>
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
        title={editingDoctor ? `Edit ${editingDoctor.name}` : "Add New Doctor"}
        onClose={() => setFormOpen(false)}
      >
        <DoctorForm
          key={editingDoctor?.id || "new-doctor"}
          initialValues={editingDoctor}
          submitting={submitting}
          serverError={formError}
          onSubmit={handleSave}
          onCancel={() => setFormOpen(false)}
        />
      </Modal>

      <DoctorDetailModal
        doctor={detailDoctor}
        loading={detailLoading}
        onClose={() => {
          setDetailDoctor(null);
          setDetailLoading(false);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingDoctor)}
        title="Delete Doctor"
        message={
          deletingDoctor
            ? `Are you sure you want to permanently delete ${deletingDoctor.name}? Doctors with existing appointments cannot be deleted until their appointments are reassigned or removed.`
            : ""
        }
        busy={deleteBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingDoctor(null)}
      />
    </section>
  );
}
