import { Router } from "express";
import { pool } from "../db/pool.js";
import { validateDoctorPayload } from "../middleware/validate.js";

const router = Router();

// GET /api/doctors?search=&status=active|inactive
router.get("/", async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim().toLowerCase();
    const status = String(req.query.status || "").trim().toLowerCase();

    const conditions = [];
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(`(LOWER(d.name) LIKE $${idx} OR LOWER(d.specialization) LIKE $${idx} OR LOWER(d.email) LIKE $${idx})`);
    }
    if (status === "active") {
      conditions.push("d.is_active = TRUE");
    } else if (status === "inactive") {
      conditions.push("d.is_active = FALSE");
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const { rows } = await pool.query(
      `SELECT d.*,
              COUNT(a.id)::int AS appointment_count
         FROM doctors d
         LEFT JOIN appointments a ON a.doctor_id = d.id AND a.status <> 'Cancelled'
         ${where}
        GROUP BY d.id
        ORDER BY d.is_active DESC, d.name ASC`,
      params
    );

    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/doctors/:id
router.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid doctor ID." });
    }

    const docRes = await pool.query("SELECT * FROM doctors WHERE id = $1", [id]);
    if (docRes.rowCount === 0) {
      return res.status(404).json({ error: "Doctor not found." });
    }

    const apptRes = await pool.query(
      `SELECT id, patient_name, patient_contact,
              TO_CHAR(appointment_date, 'YYYY-MM-DD') AS appointment_date,
              TO_CHAR(appointment_time, 'HH24:MI') AS appointment_time,
              reason, status
         FROM appointments
        WHERE doctor_id = $1
        ORDER BY appointment_date ASC, appointment_time ASC`,
      [id]
    );

    res.json({ data: { ...docRes.rows[0], appointments: apptRes.rows } });
  } catch (err) {
    next(err);
  }
});

// POST /api/doctors
router.post("/", async (req, res, next) => {
  try {
    const { valid, errors, data } = validateDoctorPayload(req.body);
    if (!valid) {
      return res.status(400).json({ error: "Validation failed.", details: errors });
    }

    const { rows } = await pool.query(
      `INSERT INTO doctors (name, specialization, phone, email, availability, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [data.name, data.specialization, data.phone, data.email, data.availability, data.is_active]
    );

    res.status(201).json({ data: rows[0], message: "Doctor created successfully." });
  } catch (err) {
    next(err);
  }
});

// PUT /api/doctors/:id
router.put("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid doctor ID." });
    }

    const { valid, errors, data } = validateDoctorPayload(req.body);
    if (!valid) {
      return res.status(400).json({ error: "Validation failed.", details: errors });
    }

    const { rows } = await pool.query(
      `UPDATE doctors
          SET name = $1,
              specialization = $2,
              phone = $3,
              email = $4,
              availability = $5,
              is_active = $6,
              updated_at = NOW()
        WHERE id = $7
        RETURNING *`,
      [data.name, data.specialization, data.phone, data.email, data.availability, data.is_active, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Doctor not found." });
    }

    res.json({ data: rows[0], message: "Doctor updated successfully." });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/doctors/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid doctor ID." });
    }

    const linked = await pool.query(
      "SELECT COUNT(*)::int AS count FROM appointments WHERE doctor_id = $1",
      [id]
    );
    if (linked.rows[0].count > 0) {
      return res.status(409).json({
        error: `Cannot delete doctor with ${linked.rows[0].count} linked appointment(s). Reassign or delete their appointments first, or mark the doctor as Inactive.`,
      });
    }

    const result = await pool.query("DELETE FROM doctors WHERE id = $1 RETURNING id", [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Doctor not found." });
    }

    res.json({ message: "Doctor deleted successfully.", id });
  } catch (err) {
    next(err);
  }
});

export default router;
