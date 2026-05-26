const express = require('express');
const path = require('path');
const mysql = require('mysql2/promise');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'student-management-system' });
});

const requiredEnv = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];

function getEnvConfig() {
  const missing = requiredEnv.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. Set DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, and optionally DB_PORT.`
    );
  }

  return {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT || 3306),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  };
}

let pool;

async function initializeDatabase() {
  const config = getEnvConfig();

  pool = mysql.createPool(config);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS students (
      student_id VARCHAR(20) PRIMARY KEY,
      full_name VARCHAR(100) NOT NULL,
      course VARCHAR(80) NOT NULL,
      year_level VARCHAR(20) NOT NULL,
      email_address VARCHAR(120) NOT NULL
    )
  `);

  console.log('Database connection established and students table is ready.');
}

function validateStudentPayload(payload) {
  const requiredFields = ['student_id', 'full_name', 'course', 'year_level', 'email_address'];
  const missing = requiredFields.filter((field) => !payload[field] || String(payload[field]).trim() === '');

  if (missing.length > 0) {
    const error = new Error(`Missing required fields: ${missing.join(', ')}`);
    error.statusCode = 400;
    throw error;
  }

  const email = String(payload.email_address).trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    const error = new Error('Invalid email address format.');
    error.statusCode = 400;
    throw error;
  }

  return {
    student_id: String(payload.student_id).trim(),
    full_name: String(payload.full_name).trim(),
    course: String(payload.course).trim(),
    year_level: String(payload.year_level).trim(),
    email_address: email,
  };
}

app.get('/api/students', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT student_id, full_name, course, year_level, email_address FROM students ORDER BY full_name ASC'
    );

    res.json(rows);
  } catch (error) {
    console.error('Failed to fetch students:', error);
    res.status(500).json({ error: 'Unable to retrieve student records.' });
  }
});

app.post('/api/students', async (req, res) => {
  try {
    const student = validateStudentPayload(req.body);

    await pool.query(
      'INSERT INTO students (student_id, full_name, course, year_level, email_address) VALUES (?, ?, ?, ?, ?)',
      [student.student_id, student.full_name, student.course, student.year_level, student.email_address]
    );

    res.status(201).json({ message: 'Student record created successfully.', student });
  } catch (error) {
    if (error.statusCode === 400) {
      return res.status(400).json({ error: error.message });
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Student ID already exists.' });
    }

    console.error('Failed to create student:', error);
    res.status(500).json({ error: 'Unable to create student record.' });
  }
});

app.put('/api/students/:student_id', async (req, res) => {
  try {
    const student = validateStudentPayload(req.body);
    const { student_id } = req.params;

    const [result] = await pool.query(
      'UPDATE students SET full_name = ?, course = ?, year_level = ?, email_address = ? WHERE student_id = ?',
      [student.full_name, student.course, student.year_level, student.email_address, student_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Student record not found.' });
    }

    res.json({ message: 'Student record updated successfully.', student });
  } catch (error) {
    if (error.statusCode === 400) {
      return res.status(400).json({ error: error.message });
    }

    console.error('Failed to update student:', error);
    res.status(500).json({ error: 'Unable to update student record.' });
  }
});

app.delete('/api/students/:student_id', async (req, res) => {
  try {
    const { student_id } = req.params;

    const [result] = await pool.query('DELETE FROM students WHERE student_id = ?', [student_id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Student record not found.' });
    }

    res.json({ message: 'Student record deleted successfully.' });
  } catch (error) {
    console.error('Failed to delete student:', error);
    res.status(500).json({ error: 'Unable to delete student record.' });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

async function startServer() {
  try {
    await initializeDatabase();
    app.listen(PORT, () => {
      console.log(`Student Management app is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Startup failed:', error.message);
    process.exit(1);
  }
}

startServer();
