import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from '../services/api';
import { Eye, EyeOff, Lock, LogIn, User } from "lucide-react";
import {
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  persistStoredAuth,
} from "../utils/storage";

const roles = ["SuperAdmin", "Admin", "Employee"];

const Login = () => {
  const navigate = useNavigate();
  const [role, setRole] = useState("Admin");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = getStoredToken();
    const user = getStoredUser();
    // If stale token without user, clear it; otherwise do nothing to avoid redirect loops
    if (token && !user) clearStoredAuth();
  }, []);

  const placeholder =
    role === "Employee" ? "Employee Code / Mobile Number" : "Username";

  const redirectByRole = (r) =>
    r === "SUPERADMIN"
      ? "/superadmin"
      : r === "ADMIN"
      ? "/admin"
      : "/attendance";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      toast.error("Please fill all fields");
      return;
    }
    setLoading(true);
    try {
    const res = await api.post("/auth/login", { username: username.trim(), password, role });
      const { success, token, user } = res.data;
      if (!success || !token || !user) throw new Error("Login failed");
      persistStoredAuth({ token, user });
      toast.success("Welcome back!");
      const r = (user.role || role || "").toUpperCase();
      navigate(redirectByRole(r), { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f1f46] text-white flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-5xl bg-white/5 backdrop-blur-md rounded-[28px] overflow-hidden shadow-2xl border border-white/10 grid grid-cols-1 lg:grid-cols-[420px_1fr]">
        {/* Left panel (form) */}
        <div className="bg-white text-gray-900 p-8 lg:p-10 flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-[#0f1f46] flex items-center justify-center text-white font-black">
              WZ
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-gray-400 tracking-[0.2em]">
                WorkZen
              </p>
              <p className="text-sm font-semibold text-gray-700">
                Smart Workforce Management
              </p>
            </div>
          </div>

          <div className="mx-auto h-20 w-20 rounded-full bg-[#0f1f46]/10 border border-[#0f1f46]/20 flex items-center justify-center text-[#0f1f46]">
            <User size={34} />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-600">
                Role
              </label>
              <select
                className="w-full h-12 rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold focus:ring-2 focus:ring-[#0f1f46]/30"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                {roles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-600">
                Username
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 h-12 focus-within:ring-2 focus-within:ring-[#0f1f46]/30">
                <User size={18} className="text-gray-400" />
                <input
                  className="flex-1 bg-transparent outline-none text-sm font-semibold"
                  placeholder={placeholder}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-600">
                Password
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 h-12 focus-within:ring-2 focus-within:ring-[#0f1f46]/30">
                <Lock size={18} className="text-gray-400" />
                <input
                  className="flex-1 bg-transparent outline-none text-sm font-semibold"
                  type={show ? "text" : "password"}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  className="text-gray-400"
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-[#0f1f46] text-white font-black uppercase tracking-[0.15em] shadow-[0_12px_32px_-10px_rgba(15,31,70,0.6)] flex items-center justify-center gap-2 hover:-translate-y-[1px] active:scale-[0.99] disabled:opacity-70 transition-all"
            >
              <LogIn size={18} />
              {loading ? "Signing in..." : "Login"}
            </button>
          </form>
        </div>

        {/* Right hero */}
        <div className="relative bg-gradient-to-br from-[#0f1f46] via-[#1c3f7a] to-[#0f1f46] hidden lg:flex items-center justify-center">
          <img
            src="https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?auto=format&fit=crop&w=1600&q=80"
            alt="Hero"
            className="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-screen"
          />
          <div className="relative text-left px-12 max-w-xl space-y-4">
            <p className="text-white/70 uppercase tracking-[0.3em] text-xs font-semibold">
              Welcome
            </p>
            <h1 className="text-4xl font-black text-white leading-tight">
              Manage your workforce with confidence.
            </h1>
            <p className="text-white/80 text-sm">
              Secure, role-based access for SuperAdmins, Admins, and Employees.
            </p>
          </div>
        </div>
      </div>
      <footer className="mt-6 text-center text-xs text-white/80">
        Powered by XTOWN TECHNOLOGIES PVT LTD
      </footer>
    </div>
  );
};

export default Login;
