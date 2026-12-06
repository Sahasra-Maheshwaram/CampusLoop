import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../services/api.js";

function AccountSettings() {
  const { student, updateName } = useAuth();

  const [fullName, setFullName] = useState(student.fullName);
  const [nameMessage, setNameMessage] = useState("");
  const [nameError, setNameError] = useState("");

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passMessage, setPassMessage] = useState("");
  const [passError, setPassError] = useState("");

  async function saveName(e) {
    e.preventDefault();
    setNameMessage("");
    setNameError("");
    try {
      await updateName(fullName);
      setNameMessage("Name updated.");
    } catch (err) {
      setNameError(err.message);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setPassMessage("");
    setPassError("");

    if (passwords.newPassword !== passwords.confirmPassword) {
      setPassError("New passwords do not match.");
      return;
    }
    try {
      await api.put("/account/password", {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPassMessage("Password changed.");
    } catch (err) {
      setPassError(err.message);
    }
  }

  function handlePasswordChange(e) {
    setPasswords({ ...passwords, [e.target.name]: e.target.value });
  }

  return (
    <>
      <h2 className="section-title">Account settings</h2>

      <form className="panel" onSubmit={saveName}>
        <h3>Your name</h3>
        {nameError && <div className="form-error">{nameError}</div>}
        {nameMessage && <div className="notice">{nameMessage}</div>}
        <div className="form-group">
          <label htmlFor="settingsName">Full name</label>
          <input
            id="settingsName"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            maxLength={100}
            required
          />
          <div className="form-hint">Your email and roll number can't be changed.</div>
        </div>
        <button type="submit" className="btn btn-outline">Save name</button>
      </form>

      <form className="panel" onSubmit={savePassword}>
        <h3>Change password</h3>
        {passError && <div className="form-error">{passError}</div>}
        {passMessage && <div className="notice">{passMessage}</div>}
        <div className="form-group">
          <label htmlFor="currentPassword">Current password</label>
          <input
            id="currentPassword"
            name="currentPassword"
            type="password"
            value={passwords.currentPassword}
            onChange={handlePasswordChange}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="newPassword">New password</label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            value={passwords.newPassword}
            onChange={handlePasswordChange}
            placeholder="At least 8 characters"
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="confirmPassword">Confirm new password</label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            value={passwords.confirmPassword}
            onChange={handlePasswordChange}
            required
          />
        </div>
        <button type="submit" className="btn btn-outline">Change password</button>
      </form>
    </>
  );
}

export default AccountSettings;