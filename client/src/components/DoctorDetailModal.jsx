import Modal from "./Modal.jsx";
import Badge from "./Badge.jsx";
import Button from "./Button.jsx";

export default function DoctorDetailModal({ doctor, loading, onClose }) {
  return (
    <Modal isOpen={Boolean(doctor) || loading} title={doctor?.name || "Doctor Details"} onClose={onClose} maxWidth={600}>
      {loading ? (
        <p className="muted-text">Loading doctor profile...</p>
      ) : doctor ? (
        <div className="detail-stack">
          <div className="detail-row">
            <span className="detail-label">Specialization</span>
            <span className="detail-value">{doctor.specialization}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Status</span>
            <Badge label={doctor.is_active ? "Active" : "Inactive"} />
          </div>
          <div className="detail-row">
            <span className="detail-label">Phone</span>
            <span className="detail-value">{doctor.phone}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Email</span>
            <span className="detail-value">{doctor.email}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Availability</span>
            <span className="detail-value">{doctor.availability}</span>
          </div>

          <div className="detail-section">
            <h3>Assigned Appointments ({doctor.appointments?.length || 0})</h3>
            {doctor.appointments && doctor.appointments.length > 0 ? (
              <ul className="mini-list">
                {doctor.appointments.map((a) => (
                  <li key={a.id} className="mini-list-item">
                    <div>
                      <strong>{a.patient_name}</strong>
                      <span className="muted-text">
                        {" "}
                        · {a.appointment_date} at {a.appointment_time} — {a.reason}
                      </span>
                    </div>
                    <Badge label={a.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted-text">No appointments scheduled for this doctor yet.</p>
            )}
          </div>

          <div className="modal-actions">
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
