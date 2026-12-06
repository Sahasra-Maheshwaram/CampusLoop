import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";

// ---------- Change my name ----------
export async function updateProfile(req, res) {
  try {
    const fullName = typeof req.body.fullName === "string" ? req.body.fullName.trim() : "";
    if (fullName.length < 2 || fullName.length > 100) {
      return res.status(400).json({ message: "Name must be between 2 and 100 characters." });
    }

    await pool.query("UPDATE students SET full_name = ? WHERE id = ?", [
      fullName,
      req.session.studentId,
    ]);

    const [rows] = await pool.query(
      "SELECT id, full_name, roll_number, email FROM students WHERE id = ?",
      [req.session.studentId]
    );
    const s = rows[0];
    res.json({
      student: { id: s.id, fullName: s.full_name, rollNumber: s.roll_number, email: s.email },
    });
  } catch (error) {
    console.error("Update profile error:", error.message);
    res.status(500).json({ message: "Could not update your profile." });
  }
}

// ---------- Change my password ----------
export async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;

    if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
      return res.status(400).json({ message: "Both passwords are required." });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: "New password must be at least 8 characters long." });
    }

    const [rows] = await pool.query("SELECT password_hash FROM students WHERE id = ?", [
      req.session.studentId,
    ]);
    if (!rows[0]) {
      return res.status(401).json({ message: "Please log in first." });
    }

    const correct = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!correct) {
      return res.status(400).json({ message: "Current password is incorrect." });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE students SET password_hash = ? WHERE id = ?", [
      newHash,
      req.session.studentId,
    ]);

    res.json({ message: "Password changed." });
  } catch (error) {
    console.error("Change password error:", error.message);
    res.status(500).json({ message: "Could not change the password." });
  }
}