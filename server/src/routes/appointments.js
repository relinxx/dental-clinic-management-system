import { Router } from "express";
import { pool } from "../db/pool.js";
import { validateAppointmentPayload } from "../middleware/validate.js";

const router = Router();

const SELECT_APPOINTMENT_SQL = `
  SELECT a.id,
         a.patient_name,
         a.patient_contact,
         a.doctor_id,
         d.name AS doctor_name,
         d.specialization AS doctor_specialization,
         TO_CHAR(a.appointment_date, 'YYYY-MM-DD') AS appointment_date,
         TO_CHAR(a.appointment_time, 'HH24:MI') AS appointment_time,
         a.reason,
         a.status,
         a.created_at,
         a.updated_at
    FROM appointments a
    JOIN doctors d ON d.id = a.doctor_id
`;

async function assertDoctorAndNoOverlap({ doctor_id, appointment_date, appointment_time, status, excludeId = null }) {
  const doc = await pool.query("SELECT id, name, is_active FROM doctors WHERE id = $1", [doctor_id]);
  if (doc.rowCount === 0) {
    const err = new Error("Selected doctor does not exist.");
    err.status = 404;
    throw err;
  }
  if (!doc.rows[0].is_active && status !== "Cancelled" && status !== "Completed") {
    const err = new Error(`${doc.rows[0].name} is currently inactive and cannot accept new active appointments.`);
    err.status = 400;
    throw err;
  }

  // Prevent overlapping appointments within a 30-minute window for the same doctor on the same date
  if (status !== "Cancelled") {
    const params = [doctor_id, appointment_date, appointment_time];
    let excludeClause = "";
    if (excludeId !== null) {
      params.push(excludeId);
      excludeClause = `AND id <> $${params.length}`;
    }

    const conflict = await pool.query(
      `SELECT id, patient_name, TO_CHAR(appointment_time, 'HH24:MI') AS appointment_time
         FROM appointments
        WHERE doctor_id = $1
          AND appointment_date = $2::date
          AND status <> 'Cancelled'
          AND ABS(EXTRACT(EPOCH FROM (appointment_time - $3::time))) < 1800
          ${excludeClause}
        LIMIT 1`,
      params
    );

    if (conflict.rowCount > 0) {
      const c = conflict.rows[0];
      const err = new Error(
        `Scheduling conflict: ${doc.rows[0].name} already has an appointment with ${c.patient_name} at ${c.appointment_time} on ${appointment_date} (minimum 30-minute slot required).`
      );
      err.status = 409;
      throw err;
    }
  }
}

// GET /api/appointments?search=&status=&doctor_id=&date=
router.get("/", async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim().toLowerCase();
    const status = String(req.query.status || "").trim();
    const doctorId = req.query.doctor_id ? Number(req.query.doctor_id) : null;
    const date = String(req.query.date || "").trim();

    const conditions = [];
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(`(LOWER(a.patient_name) LIKE $${idx} OR LOWER(a.reason) LIKE $${idx} OR LOWER(d.name) LIKE $${idx})`);
    }
    if (status) {
      params.push(status);
      conditions.push(`a.status = $${params.length}`);
    }
    if (doctorId && Number.isInteger(doctorId)) {
      params.push(doctorId);
      conditions.push(`a.doctor_id = $${params.length}`);
    }
    if (date) {
      params.push(date);
      conditions.push(`a.appointment_date = $${params.length}::date`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const { rows } = await pool.query(
      `${SELECT_APPOINTMENT_SQL}
       ${where}
       ORDER BY a.appointment_date ASC, a.appointment_time ASC`,
      params
    );

    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/appointments/:id
router.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid appointment ID." });
    }

    const { rows } = await pool.query(`${SELECT_APPOINTMENT_SQL} WHERE a.id = $1`, [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Appointment not found." });
    }

    res.json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// POST /api/appointments
router.post("/", async (req, res, next) => {
  try {
    const { valid, errors, data } = validateAppointmentPayload(req.body);
    if (!valid) {
      return res.status(400).json({ error: "Validation failed.", details: errors });
    }

    await assertDoctorAndNoOverlap(data);

    const inserted = await pool.query(
      `INSERT INTO appointments
        (patient_name, patient_contact, doctor_id, appointment_date, appointment_time, reason, status)
       VALUES ($1, $2, $3, $4::date, $5::time, $6, $7)
       RETURNING id`,
      [
        data.patient_name,
        data.patient_contact,
        data.doctor_id,
        data.appointment_date,
        data.appointment_time,
        data.reason,
        data.status,
      ]
    );

    const { rows } = await pool.query(`${SELECT_APPOINTMENT_SQL} WHERE a.id = $1`, [inserted.rows[0].id]);
    res.status(201).json({ data: rows[0], message: "Appointment booked successfully." });
  } catch (err) {
    next(err);
  }
});

// PUT /api/appointments/:id
router.put("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid appointment ID." });
    }

    const existing = await pool.query("SELECT id FROM appointments WHERE id = $1", [id]);
    if (existing.rowCount === 0) {
      return res.status(404).json({ error: "Appointment not found." });
    }

    const { valid, errors, data } = validateAppointmentPayload(req.body);
    if (!valid) {
      return res.status(400).json({ error: "Validation failed.", details: errors });
    }

    await assertDoctorAndNoOverlap({ ...data, excludeId: id });

    await pool.query(
      `UPDATE appointments
          SET patient_name = $1,
              patient_contact = $2,
              doctor_id = $3,
              appointment_date = $4::date,
              appointment_time = $5::time,
              reason = $6,
              status = $7,
              updated_at = NOW()
        WHERE id = $8`,
      [
        data.patient_name,
        data.patient_contact,
        data.doctor_id,
        data.appointment_date,
        data.appointment_time,
        data.reason,
        data.status,
        id,
      ]
    );

    const { rows } = await pool.query(`${SELECT_APPOINTMENT_SQL} WHERE a.id = $1`, [id]);
    res.json({ data: rows[0], message: "Appointment updated successfully." });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/appointments/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid appointment ID." });
    }

    const result = await pool.query("DELETE FROM appointments WHERE id = $1 RETURNING id", [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Appointment not found." });
    }

    res.json({ message: "Appointment deleted successfully.", id });
  } catch (err) {
    next(err);
  }
});

export default router;
