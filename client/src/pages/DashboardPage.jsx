import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { appointmentsApi, doctorsApi } from "../services/api.js";
import StatCard from "../components/StatCard.jsx";
import Badge from "../components/Badge.jsx";
import Button from "../components/Button.jsx";
import { EmptyState, ErrorBanner, LoadingState } from "../components/StatusStates.jsx";

function getTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function DashboardPage() {
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [docsRes, apptsRes] = await Promise.all([
        doctorsApi.list(),
        appointmentsApi.list(),
      ]);
      setDoctors(docsRes.data || []);
      setAppointments(apptsRes.data || []);
    } catch (err) {
      setError(err.message || "Failed to load dashboard summary.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const today = getTodayISO();

  const metrics = useMemo(() => {
    const activeDoctors = doctors.filter((d) => d.is_active).length;
    const todayAppts = appointments.filter(
      (a) => a.appointment_date === today && a.status !== "Cancelled"
    );
    const upcomingAppts = appointments.filter(
      (a) => a.appointment_date >= today && a.status !== "Cancelled" && a.status !== "Completed"
    );
    const pendingAppts = appointments.filter((a) => a.status === "Pending");
    return {
      totalDoctors: doctors.length,
      activeDoctors,
      todayCount: todayAppts.length,
      upcomingCount: upcomingAppts.length,
      pendingCount: pendingAppts.length,
    };
  }, [doctors, appointments, today]);

  const recentAndUpcoming = useMemo(() => {
    return [...appointments]
      .sort((a, b) =>
        `${a.appointment_date} ${a.appointment_time}`.localeCompare(
          `${b.appointment_date} ${b.appointment_time}`
        )
      )
      .slice(0, 8);
  }, [appointments]);

  if (loading) return <LoadingState message="Loading clinic overview..." />;

  return (
    <section className="page-stack">
      <div className="page-header">
        <div>
          <h1>Clinic Dashboard</h1>
          <p className="muted-text">Daily operational snapshot across doctors and scheduled appointments.</p>
        </div>
        <div className="header-actions">
          <Link to="/doctors" className="btn btn-secondary btn-md">
            Manage Doctors
          </Link>
          <Link to="/appointments" className="btn btn-primary btn-md">
            Manage Appointments
          </Link>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={loadData} />

      <div className="stats-grid">
        <StatCard
          label="Total Doctors"
          value={metrics.totalDoctors}
          caption={`${metrics.activeDoctors} active on schedule`}
        />
        <StatCard
          label="Upcoming Appointments"
          value={metrics.upcomingCount}
          caption="Today & future active visits"
          tone="info"
        />
        <StatCard
          label="Today's Appointments"
          value={metrics.todayCount}
          caption={`Scheduled for ${today}`}
          tone="success"
        />
        <StatCard
          label="Pending Confirmation"
          value={metrics.pendingCount}
          caption="Awaiting clinic confirmation"
          tone="warning"
        />
      </div>

      <div className="surface-card">
        <div className="card-header">
          <h2>Recent &amp; Upcoming Appointments</h2>
          <Button variant="ghost" size="sm" onClick={loadData}>
            Refresh
          </Button>
        </div>

        {recentAndUpcoming.length === 0 ? (
          <EmptyState
            title="No appointments scheduled yet"
            description="Create your first appointment from the Appointments tab to see upcoming clinic visits here."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Reason</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentAndUpcoming.map((appt) => (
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
                      <Badge label={appt.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
