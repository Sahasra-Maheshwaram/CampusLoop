/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);

  // When the app opens, ask the server: "am I already logged in?"
  useEffect(() => {
    api
      .get("/auth/me")
      .then((data) => setStudent(data.student))
      .catch(() => setStudent(null))
      .finally(() => setLoading(false));
  }, []);

  async function register(form) {
    const data = await api.post("/auth/register", form);
    setStudent(data.student);
  }

  async function login(email, password) {
    const data = await api.post("/auth/login", { email, password });
    setStudent(data.student);
  }

  async function logout() {
    await api.post("/auth/logout", {});
    setStudent(null);
  }

  async function updateName(fullName) {
    const data = await api.put("/account/profile", { fullName });
    setStudent(data.student);
  }

  return (
    <AuthContext.Provider value={{ student, loading, register, login, logout, updateName }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}