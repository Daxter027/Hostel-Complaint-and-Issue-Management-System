import { useState } from "react";
import { useNavigate } from "react-router-dom";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("http://localhost:5000/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Login failed");
      sessionStorage.setItem("user", JSON.stringify(data));
      if (data.role === "student") navigate("/student");
      else if (data.role === "admin") navigate("/admin");
      else if (data.role === "superadmin") navigate("/admin");
    } catch (err) {
      setError("Invalid email or password");
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500;600&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(28px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes shimmer {
          0%   { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20%       { transform: translateX(-8px); }
          40%       { transform: translateX(8px); }
          60%       { transform: translateX(-5px); }
          80%       { transform: translateX(5px); }
        }
        @keyframes blobFloat {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33%       { transform: translate(30px, -20px) scale(1.05); }
          66%       { transform: translate(-20px, 15px) scale(0.97); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.5; }
          50%       { opacity: 0.8; }
        }

        .login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #0d0f14;
          font-family: 'DM Sans', sans-serif;
          position: relative;
          overflow: hidden;
        }

        .blob {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          animation: blobFloat 8s ease-in-out infinite, pulse 4s ease-in-out infinite;
        }
        .blob-1 {
          width: 420px; height: 420px;
          background: radial-gradient(circle, rgba(99,102,241,0.25) 0%, transparent 70%);
          top: -80px; left: -100px;
          animation-delay: 0s;
        }
        .blob-2 {
          width: 360px; height: 360px;
          background: radial-gradient(circle, rgba(168,85,247,0.18) 0%, transparent 70%);
          bottom: -60px; right: -80px;
          animation-delay: -3s;
        }
        .blob-3 {
          width: 200px; height: 200px;
          background: radial-gradient(circle, rgba(34,211,238,0.12) 0%, transparent 70%);
          top: 50%; right: 20%;
          animation-delay: -5s;
        }

        .dot-grid {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px);
          background-size: 32px 32px;
          animation: fadeIn 1.5s ease forwards;
        }

        .login-card {
          position: relative;
          z-index: 10;
          width: 420px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 24px;
          padding: 48px 40px 40px;
          backdrop-filter: blur(24px);
          box-shadow:
            0 0 0 1px rgba(255,255,255,0.04),
            0 32px 64px rgba(0,0,0,0.5),
            0 0 80px rgba(99,102,241,0.08);
          animation: fadeUp 0.7s cubic-bezier(0.22,1,0.36,1) forwards;
        }

        .logo-badge {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 32px;
          animation: fadeUp 0.7s 0.1s cubic-bezier(0.22,1,0.36,1) both;
        }
        .logo-icon {
          width: 40px; height: 40px;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          font-size: 18px;
          box-shadow: 0 4px 16px rgba(99,102,241,0.4);
        }
        .logo-text {
          font-family: 'DM Serif Display', serif;
          font-size: 15px;
          color: rgba(255,255,255,0.9);
          letter-spacing: 0.02em;
        }
        .logo-sub {
          font-size: 11px;
          color: rgba(255,255,255,0.35);
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .login-title {
          font-family: 'DM Serif Display', serif;
          font-size: 32px;
          color: #fff;
          line-height: 1.15;
          margin-bottom: 6px;
          animation: fadeUp 0.7s 0.15s cubic-bezier(0.22,1,0.36,1) both;
        }
        .login-subtitle {
          font-size: 13.5px;
          color: rgba(255,255,255,0.4);
          margin-bottom: 32px;
          animation: fadeUp 0.7s 0.2s cubic-bezier(0.22,1,0.36,1) both;
        }

        .field {
          margin-bottom: 16px;
          animation: fadeUp 0.7s cubic-bezier(0.22,1,0.36,1) both;
        }
        .field:nth-child(1) { animation-delay: 0.25s; }
        .field:nth-child(2) { animation-delay: 0.3s; }

        .field-label {
          font-size: 11.5px;
          font-weight: 500;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: rgba(255,255,255,0.35);
          margin-bottom: 8px;
          display: block;
          transition: color 0.2s;
        }
        .field.focused .field-label {
          color: #818cf8;
        }

        .input-wrap {
          position: relative;
        }
        .input-icon {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          font-size: 15px;
          opacity: 0.35;
          pointer-events: none;
          transition: opacity 0.2s;
        }
        .field.focused .input-icon {
          opacity: 0.8;
        }

        .login-input {
          width: 100%;
          padding: 13px 14px 13px 40px;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 12px;
          color: #fff;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          outline: none;
          transition: border-color 0.25s, background 0.25s, box-shadow 0.25s;
        }
        .login-input::placeholder { color: rgba(255,255,255,0.2); }
        .login-input:focus {
          border-color: rgba(99,102,241,0.6);
          background: rgba(99,102,241,0.06);
          box-shadow: 0 0 0 3px rgba(99,102,241,0.12);
        }

        .login-btn {
          width: 100%;
          margin-top: 8px;
          padding: 14px;
          border: none;
          border-radius: 12px;
          background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
          background-size: 200%;
          color: #fff;
          font-family: 'DM Sans', sans-serif;
          font-size: 14.5px;
          font-weight: 600;
          letter-spacing: 0.02em;
          cursor: pointer;
          position: relative;
          overflow: hidden;
          transition: transform 0.15s, box-shadow 0.2s, opacity 0.2s;
          box-shadow: 0 4px 24px rgba(99,102,241,0.35);
          animation: fadeUp 0.7s 0.35s cubic-bezier(0.22,1,0.36,1) both;
        }
        .login-btn::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent);
          background-size: 200% 100%;
          animation: shimmer 2.5s infinite;
        }
        .login-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 32px rgba(99,102,241,0.5);
        }
        .login-btn:active:not(:disabled) {
          transform: translateY(0px);
        }
        .login-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .spinner {
          display: inline-block;
          width: 16px; height: 16px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
          vertical-align: middle;
          margin-right: 8px;
        }

        .error-msg {
          margin-top: 16px;
          padding: 12px 14px;
          background: rgba(239,68,68,0.08);
          border: 1px solid rgba(239,68,68,0.2);
          border-radius: 10px;
          color: #fca5a5;
          font-size: 13px;
          text-align: center;
          animation: fadeUp 0.35s ease, shake 0.4s ease;
        }

        .divider {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 24px 0 0;
          animation: fadeUp 0.7s 0.4s cubic-bezier(0.22,1,0.36,1) both;
        }
        .divider-line {
          flex: 1;
          height: 1px;
          background: rgba(255,255,255,0.07);
        }
        .divider-text {
          font-size: 11px;
          color: rgba(255,255,255,0.2);
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .role-pills {
          display: flex;
          gap: 8px;
          margin-top: 12px;
          justify-content: center;
          animation: fadeUp 0.7s 0.45s cubic-bezier(0.22,1,0.36,1) both;
        }
        .pill {
          padding: 4px 12px;
          border-radius: 99px;
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.04em;
          border: 1px solid rgba(255,255,255,0.08);
          color: rgba(255,255,255,0.3);
          background: rgba(255,255,255,0.03);
        }
      `}</style>

      <div className="login-page">
        <div className="dot-grid" />
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />

        <div className={`login-card${error ? " has-error" : ""}`}>
          <div className="logo-badge">
            <div className="logo-icon">🏠</div>
            <div>
              <div className="logo-text">Hostel IMS</div>
              <div className="logo-sub">Issue Management</div>
            </div>
          </div>

          <h1 className="login-title">Welcome back</h1>
          <p className="login-subtitle">Sign in to your account to continue</p>

          <form onSubmit={handleLogin}>
            <div className={`field${focusedField === "email" ? " focused" : ""}`}>
              <label className="field-label">Email address</label>
              <div className="input-wrap">
                <span className="input-icon">✉️</span>
                <input
                  className="login-input"
                  type="email"
                  placeholder="you@hostel.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onFocus={() => setFocusedField("email")}
                  onBlur={() => setFocusedField(null)}
                  required
                />
              </div>
            </div>

            <div className={`field${focusedField === "password" ? " focused" : ""}`}>
              <label className="field-label">Password</label>
              <div className="input-wrap">
                <span className="input-icon">🔒</span>
                <input
                  className="login-input"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocusedField("password")}
                  onBlur={() => setFocusedField(null)}
                  required
                />
              </div>
            </div>

            <button className="login-btn" type="submit" disabled={loading}>
              {loading ? (
                <><span className="spinner" />Signing in...</>
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          {error && <div className="error-msg">⚠️ {error}</div>}

          <div className="divider">
            <div className="divider-line" />
            <span className="divider-text">Access levels</span>
            <div className="divider-line" />
          </div>
          <div className="role-pills">
            <span className="pill">Student</span>
            <span className="pill">Admin</span>
            <span className="pill">Super Admin</span>
          </div>
        </div>
      </div>
    </>
  );
}

export default Login;