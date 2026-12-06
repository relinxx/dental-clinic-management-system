import { pool, initDatabase } from "./pool.js";

const SEED_DOCTORS = [
  {
    name: "Dr. Ayesha Siddiqui",
    specialization: "Orthodontics",
    phone: "+92 300 4128890",
    email: "ayesha.siddiqui@brightsmile.clinic",
    availability: "Mon–Fri, 09:00–17:00",
    is_active: true,
  },
  {
    name: "Dr. Bilal Mahmood",
    specialization: "Endodontics (Root Canal)",
    phone: "+92 321 5509123",
    email: "bilal.mahmood@brightsmile.clinic",
    availability: "Mon–Sat, 10:00–18:00",
    is_active: true,
  },
  {
    name: "Dr. Sana Tariq",
    specialization: "Pediatric Dentistry",
    phone: "+92 333 7781204",
    email: "sana.tariq@brightsmile.clinic",
    availability: "Tue–Sat, 09:30–16:30",
    is_active: true,
  },
  {
    name: "Dr. Omar Farooq",
    specialization: "Oral & Maxillofacial Surgery",
    phone: "+92 345 9901122",
    email: "omar.farooq@brightsmile.clinic",
    availability: "Mon, Wed, Fri, 11:00–19:00",
    is_active: true,
  },
  {
    name: "Dr. Hina Qureshi",
    specialization: "Cosmetic & Restorative Dentistry",
    phone: "+92 312 6640981",
    email: "hina.qureshi@brightsmile.clinic",
    availability: "Mon–Thu, 10:00–17:00",
    is_active: false,
  },
];

function offsetDateISO(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

export async function seedIfEmpty() {
  await initDatabase();
  const { rows } = await pool.query("SELECT COUNT(*)::int AS count FROM doctors");
  if (rows[0].count > 0) {
    return { seeded: false, reason: "Database already contains records" };
  }

  const insertedDoctorIds = [];
  for (const doc of SEED_DOCTORS) {
    const res = await pool.query(
      `INSERT INTO doctors (name, specialization, phone, email, availability, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [doc.name, doc.specialization, doc.phone, doc.email, doc.availability, doc.is_active]
    );
    insertedDoctorIds.push(res.rows[0].id);
  }

  const seedAppointments = [
    {
      patient_name: "Hamza Riaz",
      patient_contact: "+92 301 8845120",
      doctor_id: insertedDoctorIds[0],
      appointment_date: offsetDateISO(0),
      appointment_time: "10:00",
      reason: "Braces tightening and alignment check",
      status: "Confirmed",
    },
    {
      patient_name: "Fatima Noor",
      patient_contact: "fatima.noor@example.com",
      doctor_id: insertedDoctorIds[1],
      appointment_date: offsetDateISO(0),
      appointment_time: "11:30",
      reason: "Molar sensitivity evaluation & X-ray",
      status: "Pending",
    },
    {
      patient_name: "Zainab Kamran",
      patient_contact: "+92 334 5519087",
      doctor_id: insertedDoctorIds[2],
      appointment_date: offsetDateISO(0),
      appointment_time: "14:00",
      reason: "Routine pediatric dental checkup & fluoride",
      status: "Confirmed",
    },
    {
      patient_name: "Usman Ghani",
      patient_contact: "+92 300 7623411",
      doctor_id: insertedDoctorIds[3],
      appointment_date: offsetDateISO(1),
      appointment_time: "12:00",
      reason: "Impacted wisdom tooth consultation",
      status: "Pending",
    },
    {
      patient_name: "Mariam Asif",
      patient_contact: "mariam.asif@example.com",
      doctor_id: insertedDoctorIds[0],
      appointment_date: offsetDateISO(2),
      appointment_time: "15:30",
      reason: "Clear aligner scan and treatment plan",
      status: "Confirmed",
    },
    {
      patient_name: "Ali Raza",
      patient_contact: "+92 322 4401992",
      doctor_id: insertedDoctorIds[1],
      appointment_date: offsetDateISO(-1),
      appointment_time: "13:00",
      reason: "Root canal follow-up & permanent crown",
      status: "Completed",
    },
    {
      patient_name: "Nadia Javed",
      patient_contact: "+92 331 9087123",
      doctor_id: insertedDoctorIds[2],
      appointment_date: offsetDateISO(3),
      appointment_time: "10:30",
      reason: "Dental scaling and preventive polishing",
      status: "Pending",
    },
    {
      patient_name: "Saad Malik",
      patient_contact: "saad.malik@example.com",
      doctor_id: insertedDoctorIds[3],
      appointment_date: offsetDateISO(-2),
      appointment_time: "16:00",
      reason: "Post-extraction suture check",
      status: "Cancelled",
    },
  ];

  for (const appt of seedAppointments) {
    await pool.query(
      `INSERT INTO appointments
        (patient_name, patient_contact, doctor_id, appointment_date, appointment_time, reason, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        appt.patient_name,
        appt.patient_contact,
        appt.doctor_id,
        appt.appointment_date,
        appt.appointment_time,
        appt.reason,
        appt.status,
      ]
    );
  }

  return { seeded: true, doctors: insertedDoctorIds.length, appointments: seedAppointments.length };
}

if (process.argv[1] && process.argv[1].endsWith("seed.js")) {
  seedIfEmpty()
    .then((info) => {
      console.log("Seed result:", info);
      return pool.end();
    })
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
