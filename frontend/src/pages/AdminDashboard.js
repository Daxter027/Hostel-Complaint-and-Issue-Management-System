import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function AdminDashboard() {
  const [complaints, setComplaints] = useState([]);
  const [workers, setWorkers]       = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [activeFilter, setActiveFilter] = useState("All");
  const navigate = useNavigate();

  const user = JSON.parse(sessionStorage.getItem("user") || "{}");

  // Redirect to login if no valid session
  useEffect(() => {
    if (!user.role || (user.role !== "admin" && user.role !== "superadmin")) {
      navigate("/");
    }
  }, []);

  const fetchComplaints = () => {
    if (!user.role) return;
    let url = `http://localhost:5000/complaints?role=${user.role}`;
    if (user.role === "admin" && user.category) url += `&category=${user.category}`;
    fetch(url).then(r => r.json()).then(data => setComplaints(Array.isArray(data) ? data : []));
  };

  const fetchWorkers = () => {
    fetch("http://localhost:5000/workers").then(r => r.json()).then(setWorkers);
  };

  // Fetch on mount + refetch when tab regains focus
  useEffect(() => {
    fetchComplaints();
    fetchWorkers();

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        fetchComplaints();
        fetchWorkers();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const updateStatus = async (id, status) => {
    await fetch(`http://localhost:5000/complaints/${id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    fetchComplaints();
  };

  const updatePriority = async (id, priority) => {
    await fetch(`http://localhost:5000/complaints/${id}/priority`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priority }),
    });
    fetchComplaints();
  };

  const updateCategory = async (id, category) => {
    await fetch(`http://localhost:5000/complaints/${id}/category`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category }),
    });
    fetchComplaints();
  };

  const assignWorker = async (complaintId, workerId) => {
    await fetch(`http://localhost:5000/assign-worker/${complaintId}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workerId }),
    });
    fetchComplaints();
  };

  const addComment = async (id, text) => {
    await fetch(`http://localhost:5000/add-comment/${id}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, author: user.name || "Admin" }),
    });
    fetchComplaints();
  };

  const statusConfig = {
    Pending:      { color: "#fbbf24", bg: "rgba(251,191,36,0.1)",  border: "rgba(251,191,36,0.25)"  },
    "In Progress":{ color: "#60a5fa", bg: "rgba(96,165,250,0.1)",  border: "rgba(96,165,250,0.25)"  },
    Resolved:     { color: "#34d399", bg: "rgba(52,211,153,0.1)",  border: "rgba(52,211,153,0.25)"  },
  };

  const priorityConfig = {
    High:   { color: "#f87171", bg: "rgba(248,113,113,0.1)", border: "rgba(248,113,113,0.25)" },
    Medium: { color: "#fb923c", bg: "rgba(251,146,60,0.1)",  border: "rgba(251,146,60,0.25)"  },
    Low:    { color: "#a3e635", bg: "rgba(163,230,53,0.1)",  border: "rgba(163,230,53,0.25)"  },
  };

  const canEditCategory = user.role === "superadmin";

  const priorityOrder = { High: 0, Medium: 1, Low: 2 };

  const filteredComplaints = (() => {
    let list = complaints;
    if (activeFilter === "High")      list = complaints.filter(c => c.priority === "High");
    if (activeFilter === "Medium")    list = complaints.filter(c => c.priority === "Medium");
    if (activeFilter === "Low")       list = complaints.filter(c => c.priority === "Low");
    if (activeFilter === "Escalated") list = complaints.filter(c => c.escalated);

    return [...list].sort((a, b) => {
      // Escalated first
      if (a.escalated && !b.escalated) return -1;
      if (!a.escalated && b.escalated) return 1;
      // Then by priority
      return (priorityOrder[a.priority] ?? 2) - (priorityOrder[b.priority] ?? 2);
    });
  })();

  const filters = ["All", "High", "Medium", "Low", "Escalated"];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:wght@300;400;500;600&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(24px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes blobFloat {
          0%, 100% { transform: translate(0,0) scale(1); }
          33%       { transform: translate(30px,-20px) scale(1.05); }
          66%       { transform: translate(-20px,15px) scale(0.97); }
        }
        @keyframes pulse { 0%,100% { opacity:.5; } 50% { opacity:.8; } }
        @keyframes cardIn {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .adm-page {
          min-height: 100vh;
          background: #0d0f14;
          font-family: 'DM Sans', sans-serif;
          position: relative;
          overflow-x: hidden;
          padding: 40px 24px 60px;
        }
        .dot-grid {
          position: fixed; inset: 0;
          background-image: radial-gradient(circle, rgba(255,255,255,0.055) 1px, transparent 1px);
          background-size: 32px 32px;
          pointer-events: none; z-index: 0;
        }
        .blob {
          position: fixed; border-radius: 50%; filter: blur(80px);
          pointer-events: none; z-index: 0;
          animation: blobFloat 9s ease-in-out infinite, pulse 4s ease-in-out infinite;
        }
        .blob-1 {
          width:480px; height:480px;
          background: radial-gradient(circle, rgba(99,102,241,0.22) 0%, transparent 70%);
          top:-100px; left:-120px;
        }
        .blob-2 {
          width:380px; height:380px;
          background: radial-gradient(circle, rgba(168,85,247,0.16) 0%, transparent 70%);
          bottom:-80px; right:-80px; animation-delay:-3s;
        }
        .blob-3 {
          width:220px; height:220px;
          background: radial-gradient(circle, rgba(34,211,238,0.1) 0%, transparent 70%);
          top:40%; right:15%; animation-delay:-5.5s;
        }

        .adm-inner {
          position: relative; z-index: 10;
          max-width: 900px; margin: 0 auto;
        }

        .adm-header {
          display: flex; align-items: center; gap: 14px;
          margin-bottom: 36px;
          animation: fadeUp 0.6s cubic-bezier(0.22,1,0.36,1) both;
        }
        .adm-logo-icon {
          width:44px; height:44px;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          border-radius:12px;
          display:flex; align-items:center; justify-content:center;
          font-size:20px;
          box-shadow: 0 4px 18px rgba(99,102,241,0.4);
          flex-shrink:0;
        }
        .adm-logo-name {
          font-family:'DM Serif Display',serif;
          font-size:14px; color:rgba(255,255,255,0.5); letter-spacing:0.03em;
        }
        .adm-title {
          font-family:'DM Serif Display',serif;
          font-size:28px; color:#fff; line-height:1.15;
        }

        .stats-row {
          display:grid; grid-template-columns:repeat(4,1fr);
          gap:14px; margin-bottom:28px;
        }
        .stat-card {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.07);
          border-radius:16px; padding:18px 20px;
          backdrop-filter:blur(16px);
          animation: fadeUp 0.6s cubic-bezier(0.22,1,0.36,1) both;
        }
        .stat-card:nth-child(1){animation-delay:.08s}
        .stat-card:nth-child(2){animation-delay:.14s}
        .stat-card:nth-child(3){animation-delay:.20s}
        .stat-card:nth-child(4){animation-delay:.26s}
        .stat-label {
          font-size:11px; font-weight:500; letter-spacing:0.08em;
          text-transform:uppercase; color:rgba(255,255,255,0.3); margin-bottom:6px;
        }
        .stat-value { font-family:'DM Serif Display',serif; font-size:28px; color:#fff; }

        .section-label {
          font-size:11px; font-weight:500; letter-spacing:0.1em;
          text-transform:uppercase; color:rgba(255,255,255,0.25);
          margin-bottom:14px;
          animation: fadeUp 0.6s 0.22s cubic-bezier(0.22,1,0.36,1) both;
        }

        .empty-state {
          text-align:center; padding:60px 20px;
          color:rgba(255,255,255,0.25); font-size:14px;
          background:rgba(255,255,255,0.03);
          border:1px solid rgba(255,255,255,0.06); border-radius:18px;
        }
        .empty-icon { font-size:36px; margin-bottom:12px; }

        .complaint-card {
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius:18px; padding:20px 22px; margin-bottom:14px;
          backdrop-filter:blur(18px);
          box-shadow:0 8px 32px rgba(0,0,0,0.25);
          transition:border-color 0.25s, box-shadow 0.25s;
          animation: cardIn 0.45s cubic-bezier(0.22,1,0.36,1) both;
        }
        .complaint-card:hover {
          border-color:rgba(99,102,241,0.28);
          box-shadow:0 8px 40px rgba(99,102,241,0.1);
        }

        .card-top {
          display:flex; justify-content:space-between;
          align-items:flex-start; gap:12px; cursor:pointer;
        }
        .card-title { font-size:15px; font-weight:600; color:#fff; flex:1; }
        .card-badges {
          display:flex; gap:8px; flex-shrink:0; align-items:center; flex-wrap:wrap;
        }

        .pill-select {
          border-radius:99px;
          padding:5px 22px 5px 11px;
          border:1px solid;
          font-size:11.5px; font-weight:600;
          font-family:'DM Sans',sans-serif;
          cursor:pointer; outline:none;
          appearance:none; -webkit-appearance:none;
          background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='rgba(255,255,255,0.4)'/%3E%3C/svg%3E");
          background-repeat:no-repeat;
          background-position:right 8px center;
          transition:box-shadow 0.2s;
        }
        .pill-select:hover { box-shadow:0 0 0 3px rgba(255,255,255,0.06); }

        .card-body {
          margin-top:14px;
          border-top:1px solid rgba(255,255,255,0.06);
          padding-top:14px;
          animation:fadeUp 0.3s ease both;
        }
        .card-desc {
          font-size:13.5px; color:rgba(255,255,255,0.55);
          line-height:1.6; margin-bottom:14px;
        }

        .edit-row {
          display:grid; grid-template-columns:1fr 1fr;
          gap:10px; margin-bottom:14px;
        }
        .edit-label {
          font-size:10.5px; font-weight:600;
          letter-spacing:0.08em; text-transform:uppercase;
          color:rgba(255,255,255,0.25); margin-bottom:6px; display:block;
        }
        .edit-select {
          width:100%; padding:9px 14px;
          background:rgba(255,255,255,0.05);
          border:1px solid rgba(255,255,255,0.1);
          border-radius:10px;
          color:rgba(255,255,255,0.75);
          font-family:'DM Sans',sans-serif; font-size:13px;
          outline:none; cursor:pointer;
          appearance:none; -webkit-appearance:none;
          background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='rgba(255,255,255,0.3)'/%3E%3C/svg%3E");
          background-repeat:no-repeat;
          background-position:right 12px center;
          transition:border-color 0.2s, box-shadow 0.2s;
        }
        .edit-select:focus {
          border-color:rgba(99,102,241,0.5);
          box-shadow:0 0 0 3px rgba(99,102,241,0.1);
        }
        .edit-select option { background:#1a1d27; color:#fff; }
        .edit-select:disabled { opacity:0.35; cursor:not-allowed; }

        /* Only shown when backend says categoryChanged === true */
        .reroute-notice {
          display:inline-flex; align-items:center; gap:6px;
          padding:6px 12px;
          background:rgba(251,146,60,0.1);
          border:1px solid rgba(251,146,60,0.25);
          border-radius:8px;
          font-size:11.5px; color:#fb923c;
          margin-bottom:14px;
        }

        .meta-grid {
          display:grid; grid-template-columns:1fr 1fr;
          gap:8px; margin-bottom:14px;
        }
        .meta-item { font-size:12px; color:rgba(255,255,255,0.35); }
        .meta-item span { color:rgba(255,255,255,0.65); font-weight:500; }

        .assign-select {
          width:100%; padding:10px 14px;
          background:rgba(255,255,255,0.05);
          border:1px solid rgba(255,255,255,0.1);
          border-radius:10px;
          color:rgba(255,255,255,0.7);
          font-family:'DM Sans',sans-serif; font-size:13px;
          outline:none; cursor:pointer; margin-bottom:10px;
          transition:border-color 0.2s, box-shadow 0.2s;
          appearance:none; -webkit-appearance:none;
          background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='rgba(255,255,255,0.3)'/%3E%3C/svg%3E");
          background-repeat:no-repeat;
          background-position:right 12px center;
        }
        .assign-select:focus {
          border-color:rgba(99,102,241,0.5);
          box-shadow:0 0 0 3px rgba(99,102,241,0.1);
        }
        .assign-select option { background:#1a1d27; color:#fff; }

        .comment-input {
          width:100%; padding:10px 14px;
          background:rgba(255,255,255,0.05);
          border:1px solid rgba(255,255,255,0.08);
          border-radius:10px; color:#fff;
          font-family:'DM Sans',sans-serif; font-size:13px;
          outline:none; margin-bottom:12px;
          transition:border-color 0.2s, box-shadow 0.2s;
        }
        .comment-input::placeholder { color:rgba(255,255,255,0.2); }
        .comment-input:focus {
          border-color:rgba(99,102,241,0.5);
          box-shadow:0 0 0 3px rgba(99,102,241,0.1);
        }

        .comments-wrap {
          background:rgba(99,102,241,0.05);
          border:1px solid rgba(99,102,241,0.12);
          border-radius:10px; padding:10px 12px;
        }
        .comments-label {
          font-size:10.5px; font-weight:600; letter-spacing:0.08em;
          text-transform:uppercase; color:rgba(255,255,255,0.25); margin-bottom:8px;
        }
        .comment-item {
          font-size:12.5px; color:rgba(255,255,255,0.5);
          padding:5px 0; border-bottom:1px solid rgba(255,255,255,0.05); line-height:1.5;
        }
        .comment-item:last-child { border-bottom:none; }
        .comment-author { color:rgba(139,92,246,0.9); font-weight:600; margin-right:5px; }

        .card-footer {
          display:flex; justify-content:space-between; margin-top:12px;
          font-size:11.5px; color:rgba(255,255,255,0.25);
          border-top:1px solid rgba(255,255,255,0.05); padding-top:10px;
        }
        .expand-btn {
          background:none; border:none;
          color:rgba(255,255,255,0.25); font-size:12px;
          font-family:'DM Sans',sans-serif;
          cursor:pointer; margin-top:10px; padding:0;
          transition:color 0.2s;
        }
        .expand-btn:hover { color:rgba(255,255,255,0.55); }

        .adm-filters {
          display:flex; gap:4px;
          background:rgba(255,255,255,0.03);
          border:1px solid rgba(255,255,255,0.06);
          border-radius:12px; padding:4px; margin-bottom:18px;
          animation:fadeUp 0.6s 0.26s cubic-bezier(0.22,1,0.36,1) both;
        }
        .adm-filter-btn {
          flex:1; padding:8px 10px; border-radius:8px; border:none;
          background:transparent; color:rgba(255,255,255,0.35);
          font-family:'DM Sans',sans-serif; font-size:12px; font-weight:500;
          cursor:pointer; transition:all 0.2s; text-align:center;
        }
        .adm-filter-btn:hover { color:rgba(255,255,255,0.6); }
        .adm-filter-btn.active {
          background:rgba(99,102,241,0.15); color:#a5b4fc;
          border:1px solid rgba(99,102,241,0.2);
        }
        .adm-filter-btn.active-escalated {
          background:rgba(239,68,68,0.12); color:#f87171;
          border:1px solid rgba(239,68,68,0.25);
        }
        .adm-filter-count {
          display:inline-block; min-width:18px; height:18px;
          line-height:18px; text-align:center;
          background:rgba(255,255,255,0.08);
          border-radius:99px; font-size:10px; font-weight:600;
          margin-left:5px;
        }

        @keyframes escalatePulse {
          0%, 100% { box-shadow:0 0 0 0 rgba(239,68,68,0.3); }
          50% { box-shadow:0 0 0 6px rgba(239,68,68,0); }
        }
        .adm-escalated-badge {
          display:inline-flex; align-items:center; gap:5px;
          padding:4px 10px; border-radius:99px;
          background:rgba(239,68,68,0.12);
          border:1px solid rgba(239,68,68,0.25);
          color:#f87171; font-size:11px; font-weight:600;
          animation:escalatePulse 2s ease-in-out infinite;
        }
        .adm-escalated-dot {
          width:6px; height:6px; border-radius:50%;
          background:#f87171;
          animation:pulse 1.5s ease-in-out infinite;
        }
        .adm-escalate-banner {
          display:flex; align-items:center; gap:8px;
          padding:10px 14px;
          background:rgba(239,68,68,0.08);
          border:1px solid rgba(239,68,68,0.2);
          border-radius:10px;
          font-size:12px; color:#fca5a5;
          margin-bottom:14px;
          animation:fadeUp 0.3s ease both;
        }
        .adm-images-row {
          display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;
        }
        .adm-img-thumb {
          width:80px; height:80px; border-radius:10px;
          object-fit:cover; cursor:pointer;
          border:1px solid rgba(255,255,255,0.1);
          transition:transform 0.2s, border-color 0.2s;
        }
        .adm-img-thumb:hover {
          transform:scale(1.08);
          border-color:rgba(99,102,241,0.4);
        }

        @media (max-width:600px) {
          .stats-row { grid-template-columns:1fr 1fr; }
          .edit-row, .meta-grid { grid-template-columns:1fr; }
          .adm-title { font-size:22px; }
        }
      `}</style>

      <div className="adm-page">
        <div className="dot-grid" />
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="blob blob-3" />

        <div className="adm-inner">
          <div className="adm-header">
            <div className="adm-logo-icon">🏠</div>
            <div>
              <div className="adm-logo-name">Hostel IMS</div>
              <div className="adm-title">
                {user.role === "superadmin" ? "Super Admin" : `${user.category} Admin`} Dashboard
              </div>
            </div>
          </div>

          <div className="stats-row">
            <div className="stat-card">
              <div className="stat-label">Total</div>
              <div className="stat-value">{complaints.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Pending</div>
              <div className="stat-value" style={{ color: "#fbbf24" }}>
                {complaints.filter(c => c.status === "Pending").length}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Resolved</div>
              <div className="stat-value" style={{ color: "#34d399" }}>
                {complaints.filter(c => c.status === "Resolved").length}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Escalated</div>
              <div className="stat-value" style={{ color: "#f87171" }}>
                {complaints.filter(c => c.escalated).length}
              </div>
            </div>
          </div>

          <div className="section-label">Complaints</div>

          <div className="adm-filters">
            {filters.map(f => {
              const count = f === "All" ? complaints.length
                : f === "Escalated" ? complaints.filter(c => c.escalated).length
                : complaints.filter(c => c.priority === f).length;
              const isEsc = f === "Escalated" && activeFilter === f;
              return (
                <button key={f}
                  className={`adm-filter-btn${activeFilter === f ? (isEsc ? " active-escalated" : " active") : ""}`}
                  onClick={() => setActiveFilter(f)}>
                  {f}
                  <span className="adm-filter-count">{count}</span>
                </button>
              );
            })}
          </div>

          {filteredComplaints.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              No complaints found
            </div>
          ) : (
            filteredComplaints.map((c, i) => {
              const st = statusConfig[c.status] || statusConfig["Pending"];
              const pr = priorityConfig[c.priority] || priorityConfig["Medium"];
              const isExpanded = expandedId === c.id;
              const filteredWorkers = workers.filter(w => w.category === c.category);

              return (
                <div key={c.id} className="complaint-card"
                  style={{ animationDelay: `${0.05 * i}s` }}>

                  <div className="card-top" onClick={() => setExpandedId(isExpanded ? null : c.id)}>
                    <div className="card-title">{c.title}</div>
                    <div className="card-badges">
                      {c.escalated && (
                        <span className="adm-escalated-badge">
                          <span className="adm-escalated-dot" /> Escalated
                        </span>
                      )}
                      <select
                        className="pill-select"
                        value={c.priority}
                        onClick={e => e.stopPropagation()}
                        onChange={e => { e.stopPropagation(); updatePriority(c.id, e.target.value); }}
                        style={{ color: pr.color, background: pr.bg, borderColor: pr.border }}
                        title="Change priority"
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                      </select>

                      <select
                        className="pill-select"
                        value={c.status}
                        onClick={e => e.stopPropagation()}
                        onChange={e => { e.stopPropagation(); updateStatus(c.id, e.target.value); }}
                        style={{ color: st.color, background: st.bg, borderColor: st.border }}
                        title="Change status"
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </div>
                  </div>

                  <button className="expand-btn"
                    onClick={() => setExpandedId(isExpanded ? null : c.id)}>
                    {isExpanded ? "▲ Collapse" : "▼ View details"}
                  </button>

                  {isExpanded && (
                    <div className="card-body">
                      <p className="card-desc">{c.description}</p>

                      {c.escalated && (
                        <div className="adm-escalate-banner">
                          🚨 This complaint has been escalated — unresolved for over 2 minutes
                        </div>
                      )}

                      {c.images && c.images.length > 0 && (
                        <div className="adm-images-row">
                          {c.images.map((img, idx) => (
                            <img
                              key={idx}
                              className="adm-img-thumb"
                              src={`http://localhost:5000/uploads/${img}`}
                              alt={`Attachment ${idx + 1}`}
                              onClick={() => window.open(`http://localhost:5000/uploads/${img}`, "_blank")}
                            />
                          ))}
                        </div>
                      )}

                      <div className="edit-row">
                        <div>
                          <label className="edit-label">Priority</label>
                          <select className="edit-select" value={c.priority}
                            onChange={e => updatePriority(c.id, e.target.value)}>
                            <option value="Low">🟢 Low</option>
                            <option value="Medium">🟠 Medium</option>
                            <option value="High">🔴 High</option>
                          </select>
                        </div>

                        <div>
                          <label className="edit-label">
                            Category{!canEditCategory &&
                              <span style={{ color: "rgba(255,255,255,0.2)", fontWeight: 400 }}> (superadmin only)</span>}
                          </label>
                          <select className="edit-select" value={c.category}
                            disabled={!canEditCategory}
                            onChange={e => updateCategory(c.id, e.target.value)}>
                            {["Plumbing","Electrical","Cleaning","Carpentry","Internet"].map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* ✅ Only shows when backend explicitly flagged categoryChanged */}
                      {c.categoryChanged && (
                        <div className="reroute-notice">
                          ⚠️ Category was changed — please reassign a worker
                        </div>
                      )}

                      <div className="meta-grid">
                        <div className="meta-item">Room: <span>{c.roomNumber}</span></div>
                        <div className="meta-item">Filed: <span>{new Date(c.createdAt).toLocaleDateString()}</span></div>
                        {c.assignedWorker && (
                          <div className="meta-item">
                            Worker: <span>{c.assignedWorker.name} · {c.assignedWorker.phone}</span>
                          </div>
                        )}
                      </div>

                      <select className="assign-select"
                        value={c.assignedWorker?.id || ""}
                        onChange={e => assignWorker(c.id, Number(e.target.value))}>
                        <option value="" disabled>
                          {filteredWorkers.length === 0
                            ? "No workers for this category"
                            : "Assign a worker…"}
                        </option>
                        {filteredWorkers.map(w => (
                          <option key={w.id} value={w.id}>{w.name}</option>
                        ))}
                      </select>

                      <input className="comment-input" type="text"
                        placeholder="Add a comment and press Enter…"
                        onKeyDown={e => {
                          if (e.key === "Enter" && e.target.value.trim()) {
                            addComment(c.id, e.target.value);
                            e.target.value = "";
                          }
                        }}
                      />

                      {c.comments?.length > 0 && (
                        <div className="comments-wrap">
                          <div className="comments-label">Comments</div>
                          {c.comments.map((cm, idx) => (
                            <div key={idx} className="comment-item">
                              <span className="comment-author">{cm.author}</span>{cm.text}
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="card-footer">
                        <span>Room {c.roomNumber}</span>
                        <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
}

export default AdminDashboard;