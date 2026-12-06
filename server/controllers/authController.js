import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";

const COLLEGE_DOMAIN = "@gnits.ac.in";

// ---------- Register ----------
export async function register(req, res) {
  try {
    const { fullName, rollNumber, email, password } = req.body;

    // 1. Validate input (never trust the frontend alone)
    if (!fullName || !rollNumber || !email || !password) {
      return res.status(400).json({ message: "All fields are required." });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanRoll = rollNumber.trim().toUpperCase();
    const cleanName = fullName.trim();

    if (!cleanEmail.endsWith(COLLEGE_DOMAIN)) {
      return res
        .status(400)
        .json({ message: "Please use your college email ending in @gnits.ac.in" });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters long." });
    }

    // 2. Hash the password (the plain password is never stored)
    const passwordHash = await bcrypt.hash(password, 10);

    // 3. Save to MySQL with a parameterized query (the ? marks prevent SQL injection)
    const [result] = await pool.query(
      "INSERT INTO students (full_name, roll_number, email, password_hash) VALUES (?, ?, ?, ?)",
      [cleanName, cleanRoll, cleanEmail, passwordHash]
    );

    // 4. Log the new student in
    req.session.studentId = result.insertId;

    res.status(201).json({
      student: {
        id: result.insertId,
        fullName: cleanName,
        rollNumber: cleanRoll,
        email: cleanEmail,
      },
    });
  } catch (error) {
    // MySQL error code for "duplicate value in a UNIQUE column"
    if (error.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ message: "An account with this email or roll number already exists." });
    }
    console.error("Register error:", error.message);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
}

// ---------- Login ----------
export async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const [rows] = await pool.query(
      "SELECT id, full_name, roll_number, email, password_hash FROM students WHERE email = ?",
      [email.trim().toLowerCase()]
    );

    const student = rows[0];
    // Same message for "no such email" and "wrong password", so attackers learn nothing
    const passwordOk = student
      ? await bcrypt.compare(password, student.password_hash)
      : false;

    if (!passwordOk) {
      return res.status(401).json({ message: "Incorrect email or password." });
    }

    req.session.studentId = student.id;

    res.json({
      student: {
        id: student.id,
        fullName: student.full_name,
        rollNumber: student.roll_number,
        email: student.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
}

// ---------- Logout ----------
export function logout(req, res) {
  req.session.destroy((error) => {
    if (error) {
      console.error("Logout error:", error.message);
      return res.status(500).json({ message: "Could not log out." });
    }
    res.clearCookie("connect.sid");
    res.json({ message: "Logged out." });
  });
}

// ---------- Who am I? ----------
export async function me(req, res) {
  try {
    const [rows] = await pool.query(
      "SELECT id, full_name, roll_number, email FROM students WHERE id = ?",
      [req.session.studentId]
    );
    const student = rows[0];
    if (!student) {
      return res.status(401).json({ message: "Not logged in." });
    }
    res.json({
      student: {
        id: student.id,
        fullName: student.full_name,
        rollNumber: student.roll_number,
        email: student.email,
      },
    });
  } catch (error) {
    console.error("Me error:", error.message);
    res.status(500).json({ message: "Something went wrong." });
  }
}