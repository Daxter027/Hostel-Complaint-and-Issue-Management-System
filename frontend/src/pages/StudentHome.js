import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const STATUS_CONFIG = {
  Pending: { color: "#f59e0b", bg: "rgba(245,158,11,0.12)", border: "rgba(245,158,11,0.25)", dot: "#f59e0b" },
  "In Progress": { color: "#60a5fa", bg: "rgba(96,165,250,0.12)", border: "rgba(96,165,250,0.25)", dot: "#60a5fa" },
  Resolved: { color: "#34d399", bg: "rgba(52,211,153,0.12)", border: "rgba(52,211,153,0.25)", dot: "#34d399" },
};

const PRIORITY_CONFIG = {
  Low: { color: "#94a3b8", bg: "rgba(148,163,184,0.1)" },
  Medium: { color: "#fb923c", bg: "rgba(251,146,60,0.12)" },
  High: { color: "#f87171", bg: "rgba(248,113,113,0.12)" },
};

const CATEGORY_ICONS = {
  Plumbing: "🔧",
  Electrical: "⚡",
  Cleaning: "🧹",
  Carpentry: "🔨",
  Internet: "📡",
};

function StarDisplay({ rating, size = 13 }) {
  if (!rating) return null;
  return (
    <span style={{ display: "inline-flex", gap: "1px", alignItems: "center" }}>
      {[1, 2, 3, 4, 5].map(i => {
        const filled = rating >= i;
        const half = !filled && rating >= i - 0.5;
        return (
          <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill="none">
            {half ? (
              <>
                <defs>
                  <linearGradient id={`h${i}`}>
                    <stop offset="50%" stopColor="#fbbf24" />
                    <stop offset="50%" stopColor="rgba(255,255,255,0.15)" />
                  </linearGradient>
                </defs>
                <polygon
                  points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
                  fill={`url(#h${i})`} stroke="#fbbf24" strokeWidth="1.5"
                />
              </>
            ) : (
              <polygon
                points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
                fill={filled ? "#fbbf24" : "rgba(255,255,255,0.12)"}
                stroke={filled ? "#fbbf24" : "rgba(255,255,255,0.2)"}
                strokeWidth="1.5"
              />
            )}
          </svg>
        );
      })}
    </span>
  );
}

function StarPicker({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  return (
    <span style={{ display: "inline-flex", gap: "4px", cursor: "pointer" }}>
      {[1, 2, 3, 4, 5].map(i => (
        <svg
          key={i} width={28} height={28} viewBox="0 0 24 24" fill="none"
          onMouseEnter={() => setHovered(i)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(i)}
          style={{ transition: "transform 0.15s", transform: (hovered || value) >= i ? "scale(1.2)" : "scale(1)" }}
        >
          <polygon
            points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
            fill={(hovered || value) >= i ? "#fbbf24" : "rgba(255,255,255,0.1)"}
            stroke={(hovered || value) >= i ? "#fbbf24" : "rgba(255,255,255,0.2)"}
            strokeWidth="1.5"
          />
        </svg>
      ))}
    </span>
  );
}

function StudentHome() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [message, setMessage] = useState({ text: "", type: "" });
  const [complaints, setComplaints] = useState([]);
  const [workerMap, setWorkerMap] = useState({});
  const [category, setCategory] = useState("Plumbing");
  const [priority, setPriority] = useState("Low");
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("All");
  const [expandedId, setExpandedId] = useState(null);
  const [reviews, setReviews] = useState({});
  const [user, setUser] = useState({});
  const [images, setImages] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const stored = JSON.parse(sessionStorage.getItem("user") || "{}");
    if (!stored.id || stored.role !== "student") {
      navigate("/");
      return;
    }
    setUser(stored);
  }, []);

  const fetchComplaints = (uid) => {
    const id = uid || user.id;
    if (!id) return;
    fetch(`http://localhost:5000/complaints?role=student&userId=${id}`)
      .then(res => res.json())
      .then(data => setComplaints(Array.isArray(data) ? data : []))
      .catch(() => { });
  };

  const fetchWorkers = () => {
    fetch("http://localhost:5000/workers")
      .then(res => res.json())
      .then(data => {
        const map = {};
        data.forEach(w => { map[w.id] = { rating: w.rating, ratingCount: w.ratingCount }; });
        setWorkerMap(map);
      })
      .catch(() => { });
  };

  // Fetch on user load + refetch when tab regains focus
  useEffect(() => {
    if (user.id) {
      fetchComplaints(user.id);
      fetchWorkers();

      const onVisible = () => {
        if (document.visibilityState === "visible") {
          fetchComplaints(user.id);
          fetchWorkers();
        }
      };
      document.addEventListener("visibilitychange", onVisible);
      return () => document.removeEventListener("visibilitychange", onVisible);
    }
  }, [user.id]);

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (images.length + files.length > 3) {
      setMessage({ text: "Maximum 3 images allowed", type: "error" });
      return;
    }
    setImages(prev => [...prev, ...files].slice(0, 3));
  };

  const removeImage = (idx) => {
    setImages(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ text: "", type: "" });
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("roomNumber", roomNumber);
      formData.append("title", title);
      formData.append("description", description);
      formData.append("category", category);
      formData.append("priority", priority);
      formData.append("userId", user.id || 1);
      images.forEach(file => formData.append("images", file));

      const response = await fetch("http://localhost:5000/complaints", {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error();
      setMessage({ text: "✓ Complaint submitted successfully", type: "success" });
      setRoomNumber(""); setTitle(""); setDescription(""); setImages([]);
      fetchComplaints();
    } catch {
      setMessage({ text: "✕ Failed to submit complaint", type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const setReviewField = (complaintId, field, value) => {
    setReviews(prev => ({
      ...prev,
      [complaintId]: { ...prev[complaintId], [field]: value }
    }));
  };

  const submitReview = async (complaintId) => {
    const r = reviews[complaintId] || {};
    if (!r.rating) return;
    setReviewField(complaintId, "submitting", true);
    try {
      const res = await fetch(`http://localhost:5000/complaints/${complaintId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: r.rating, comment: r.comment || "" }),
      });
      if (!res.ok) throw new Error();
      fetchComplaints();
      fetchWorkers();
    } catch {
      // silently fail
    } finally {
      setReviewField(complaintId, "submitting", false);
    }
  };

  const tabs = ["All", "Pending", "In Progress", "Resolved"];
  const filtered = activeTab === "All" ? complaints : complaints.filter(c => c.status === activeTab);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=Instrument+Sans:wght@300;400;500;600&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(24px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideIn {
          from { opacity: 0; transform: translateX(-12px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes cardIn {
          from { opacity: 0; transform: translateY(16px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes pulse-dot {
          0%, 100% { transform: scale(1); opacity: 1; }
          50%       { transform: scale(1.4); opacity: 0.7; }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes blobDrift {
          0%, 100% { transform: translate(0,0) scale(1); }
          50%       { transform: translate(20px,-15px) scale(1.04); }
        }
        @keyframes shimmer {
          0%   { background-position: -200% center; }
          100% { background-position:  200% center; }
        }
        @keyframes expandDown {
          from { opacity: 0; max-height: 0; transform: translateY(-6px); }
          to   { opacity: 1; max-height: 800px; transform: translateY(0); }
        }
        @keyframes reviewPop {
          0%   { opacity: 0; transform: scale(0.94) translateY(8px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }

        .sh-page {
          min-height: 100vh;
          background: #0d0f14;
          font-family: 'Instrument Sans', sans-serif;
          position: relative;
          overflow-x: hidden;
        }
        .sh-blob {
          position: fixed; border-radius: 50%; filter: blur(90px);
          pointer-events: none; animation: blobDrift 10s ease-in-out infinite;
        }
        .sh-blob-1 {
          width:500px; height:500px;
          background: radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%);
          top:-120px; left:-120px;
        }
        .sh-blob-2 {
          width:400px; height:400px;
          background: radial-gradient(circle, rgba(168,85,247,0.1) 0%, transparent 70%);
          bottom:-80px; right:-80px; animation-delay:-4s;
        }

        .sh-topbar {
          position:sticky; top:0; z-index:100;
          padding:0 40px; height:64px;
          display:flex; align-items:center; justify-content:space-between;
          background:rgba(13,15,20,0.8);
          backdrop-filter:blur(20px);
          border-bottom:1px solid rgba(255,255,255,0.06);
          animation:fadeIn 0.5s ease both;
        }
        .sh-topbar-brand { display:flex; align-items:center; gap:10px; }
        .sh-topbar-icon {
          width:32px; height:32px;
          background:linear-gradient(135deg,#6366f1,#8b5cf6);
          border-radius:8px;
          display:flex; align-items:center; justify-content:center; font-size:15px;
        }
        .sh-topbar-name {
          font-family:'Syne',sans-serif; font-size:15px; font-weight:700;
          color:#fff; letter-spacing:0.01em;
        }
        .sh-topbar-right { display:flex; align-items:center; gap:16px; }
        .sh-avatar {
          width:34px; height:34px; border-radius:50%;
          background:linear-gradient(135deg,#6366f1,#a78bfa);
          display:flex; align-items:center; justify-content:center;
          font-size:13px; font-weight:600; color:#fff;
        }
        .sh-greeting { font-size:13px; color:rgba(255,255,255,0.4); }

        .sh-main {
          max-width:1280px; margin:0 auto;
          padding:40px 40px 60px;
          display:grid; grid-template-columns:380px 1fr;
          gap:28px; align-items:start;
        }

        .sh-section-header {
          margin-bottom:20px;
          animation:fadeUp 0.6s 0.1s cubic-bezier(0.22,1,0.36,1) both;
        }
        .sh-section-title {
          font-family:'Syne',sans-serif; font-size:20px; font-weight:700;
          color:#fff; margin-bottom:4px;
        }
        .sh-section-sub { font-size:12.5px; color:rgba(255,255,255,0.35); }

        .sh-form-card {
          background:rgba(255,255,255,0.03);
          border:1px solid rgba(255,255,255,0.07);
          border-radius:20px; padding:28px;
          position:sticky; top:84px;
          animation:fadeUp 0.7s 0.1s cubic-bezier(0.22,1,0.36,1) both;
        }
        .sh-field { margin-bottom:14px; }
        .sh-label {
          display:block; font-size:11px; font-weight:500;
          letter-spacing:0.08em; text-transform:uppercase;
          color:rgba(255,255,255,0.3); margin-bottom:7px;
        }
        .sh-input, .sh-textarea {
          width:100%; padding:11px 14px;
          background:rgba(255,255,255,0.05);
          border:1px solid rgba(255,255,255,0.08);
          border-radius:10px; color:#fff;
          font-family:'Instrument Sans',sans-serif; font-size:13.5px;
          outline:none;
          transition:border-color 0.2s, background 0.2s, box-shadow 0.2s;
        }
        .sh-input::placeholder, .sh-textarea::placeholder { color:rgba(255,255,255,0.18); }
        .sh-input:focus, .sh-textarea:focus {
          border-color:rgba(99,102,241,0.55);
          background:rgba(99,102,241,0.07);
          box-shadow:0 0 0 3px rgba(99,102,241,0.1);
        }
        .sh-textarea { height:100px; resize:none; line-height:1.6; }

        .sh-row { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:14px; }

        .sh-cat-grid {
          display:grid; grid-template-columns:repeat(5,1fr);
          gap:8px; margin-bottom:14px;
        }
        .sh-cat-btn {
          padding:8px 4px; border-radius:10px;
          border:1px solid rgba(255,255,255,0.07);
          background:rgba(255,255,255,0.03);
          color:rgba(255,255,255,0.4);
          font-family:'Instrument Sans',sans-serif; font-size:11px;
          cursor:pointer; display:flex; flex-direction:column;
          align-items:center; gap:4px; transition:all 0.2s;
        }
        .sh-cat-btn:hover {
          border-color:rgba(99,102,241,0.3); color:rgba(255,255,255,0.7);
          background:rgba(99,102,241,0.05);
        }
        .sh-cat-btn.active {
          border-color:rgba(99,102,241,0.6); background:rgba(99,102,241,0.12);
          color:#a5b4fc; box-shadow:0 0 0 3px rgba(99,102,241,0.08);
        }
        .sh-cat-emoji { font-size:16px; }

        .sh-priority-row { display:flex; gap:8px; margin-bottom:14px; }
        .sh-priority-pill {
          flex:1; padding:8px; border-radius:8px;
          border:1px solid rgba(255,255,255,0.07);
          background:rgba(255,255,255,0.03);
          font-family:'Instrument Sans',sans-serif; font-size:12px; font-weight:500;
          cursor:pointer; text-align:center; transition:all 0.2s;
          color:rgba(255,255,255,0.4);
        }
        .sh-priority-pill.low.active    { border-color:rgba(148,163,184,0.5); background:rgba(148,163,184,0.1); color:#94a3b8; }
        .sh-priority-pill.medium.active { border-color:rgba(251,146,60,0.5);  background:rgba(251,146,60,0.1);  color:#fb923c; }
        .sh-priority-pill.high.active   { border-color:rgba(248,113,113,0.5); background:rgba(248,113,113,0.1); color:#f87171; }

        .sh-submit {
          width:100%; padding:13px; border:none; border-radius:12px;
          background:linear-gradient(135deg,#6366f1,#8b5cf6);
          color:#fff; font-family:'Syne',sans-serif; font-size:14px; font-weight:600;
          cursor:pointer; position:relative; overflow:hidden;
          transition:transform 0.15s, box-shadow 0.2s, opacity 0.2s;
          box-shadow:0 4px 20px rgba(99,102,241,0.3); margin-top:4px;
        }
        .sh-submit::before {
          content:''; position:absolute; inset:0;
          background:linear-gradient(90deg,transparent,rgba(255,255,255,0.12),transparent);
          background-size:200% 100%; animation:shimmer 2.5s infinite;
        }
        .sh-submit:hover:not(:disabled) { transform:translateY(-2px); box-shadow:0 8px 28px rgba(99,102,241,0.45); }
        .sh-submit:disabled { opacity:0.65; cursor:not-allowed; }

        .sh-spinner {
          display:inline-block; width:14px; height:14px;
          border:2px solid rgba(255,255,255,0.3); border-top-color:#fff;
          border-radius:50%; animation:spin 0.7s linear infinite;
          vertical-align:middle; margin-right:8px;
        }
        .sh-toast {
          margin-top:14px; padding:10px 14px; border-radius:10px;
          font-size:13px; animation:fadeUp 0.3s ease;
        }
        .sh-toast.success { background:rgba(52,211,153,0.08); border:1px solid rgba(52,211,153,0.2); color:#6ee7b7; }
        .sh-toast.error   { background:rgba(239,68,68,0.08);  border:1px solid rgba(239,68,68,0.2);  color:#fca5a5; }

        .sh-right { animation:fadeUp 0.7s 0.2s cubic-bezier(0.22,1,0.36,1) both; }

        .sh-stats {
          display:grid; grid-template-columns:repeat(3,1fr);
          gap:12px; margin-bottom:24px;
        }
        .sh-stat {
          background:rgba(255,255,255,0.03);
          border:1px solid rgba(255,255,255,0.06);
          border-radius:14px; padding:16px 18px;
          animation:fadeUp 0.6s cubic-bezier(0.22,1,0.36,1) both;
        }
        .sh-stat:nth-child(1){animation-delay:0.25s}
        .sh-stat:nth-child(2){animation-delay:0.3s}
        .sh-stat:nth-child(3){animation-delay:0.35s}
        .sh-stat-num {
          font-family:'Syne',sans-serif; font-size:26px; font-weight:700;
          color:#fff; line-height:1.2;
          transform: scaleY(1.05);
        }
        .sh-stat-label { font-size:11px; color:rgba(255,255,255,0.3); margin-top:4px; letter-spacing:0.04em; }
        .sh-stat-dot {
          width:8px; height:8px; border-radius:50%;
          display:inline-block; margin-right:6px;
          animation:pulse-dot 2s ease-in-out infinite;
        }

        .sh-tabs {
          display:flex; gap:4px;
          background:rgba(255,255,255,0.03);
          border:1px solid rgba(255,255,255,0.06);
          border-radius:12px; padding:4px; margin-bottom:20px;
        }
        .sh-tab {
          flex:1; padding:8px 12px; border-radius:8px; border:none;
          background:transparent; color:rgba(255,255,255,0.35);
          font-family:'Instrument Sans',sans-serif; font-size:12.5px; font-weight:500;
          cursor:pointer; transition:all 0.2s; text-align:center;
        }
        .sh-tab:hover { color:rgba(255,255,255,0.6); }
        .sh-tab.active {
          background:rgba(99,102,241,0.15); color:#a5b4fc;
          border:1px solid rgba(99,102,241,0.2);
        }

        .sh-complaint {
          background:rgba(255,255,255,0.03);
          border:1px solid rgba(255,255,255,0.07);
          border-radius:16px; padding:18px 20px; margin-bottom:12px;
          cursor:pointer;
          transition:border-color 0.2s, background 0.2s, transform 0.15s;
          animation:cardIn 0.5s cubic-bezier(0.22,1,0.36,1) both;
        }
        .sh-complaint:hover {
          border-color:rgba(99,102,241,0.25); background:rgba(99,102,241,0.04);
          transform:translateY(-1px);
        }

        .sh-c-top { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; }
        .sh-c-left { flex:1; min-width:0; }
        .sh-c-title {
          font-family:'Syne',sans-serif; font-size:15px; font-weight:600;
          color:#fff; margin-bottom:6px;
          white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
        }
        .sh-c-meta { display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
        .sh-c-tag { padding:3px 9px; border-radius:99px; font-size:11px; font-weight:500; letter-spacing:0.03em; }
        .sh-c-room { font-size:11.5px; color:rgba(255,255,255,0.35); display:flex; align-items:center; gap:4px; }

        .sh-status-badge {
          display:flex; align-items:center; gap:6px;
          padding:5px 12px; border-radius:99px;
          font-size:11.5px; font-weight:600; flex-shrink:0; border:1px solid;
        }
        .sh-status-dot { width:6px; height:6px; border-radius:50%; animation:pulse-dot 2s ease-in-out infinite; }

        .sh-c-detail { overflow:hidden; animation:expandDown 0.3s ease both; }
        .sh-c-divider { height:1px; background:rgba(255,255,255,0.06); margin:14px 0; }
        .sh-c-desc { font-size:13.5px; color:rgba(255,255,255,0.5); line-height:1.65; margin-bottom:12px; }

        .sh-worker-chip {
          display:inline-flex; align-items:center; gap:10px;
          padding:10px 14px;
          background:rgba(99,102,241,0.08);
          border:1px solid rgba(99,102,241,0.2);
          border-radius:12px; margin-bottom:14px;
        }
        .sh-worker-icon {
          width:30px; height:30px;
          background:linear-gradient(135deg,#6366f1,#8b5cf6);
          border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:13px;
        }
        .sh-worker-info { font-size:12.5px; }
        .sh-worker-name { color:#c7d2fe; font-weight:600; margin-bottom:3px; }
        .sh-worker-rating { display:flex; align-items:center; gap:5px; margin-top:2px; }
        .sh-worker-rating-num { font-size:11px; color:rgba(255,255,255,0.4); }
        .sh-worker-no-rating { font-size:11px; color:rgba(255,255,255,0.25); font-style:italic; }

        .sh-review-box {
          background:rgba(251,191,36,0.05);
          border:1px solid rgba(251,191,36,0.18);
          border-radius:14px; padding:16px 18px;
          margin-bottom:14px;
          animation:reviewPop 0.4s cubic-bezier(0.22,1,0.36,1) both;
        }
        .sh-review-title {
          font-family:'Syne',sans-serif; font-size:13px; font-weight:600;
          color:rgba(251,191,36,0.9); margin-bottom:4px;
        }
        .sh-review-sub { font-size:11.5px; color:rgba(255,255,255,0.3); margin-bottom:12px; }
        .sh-review-stars { margin-bottom:12px; }
        .sh-review-comment {
          width:100%; padding:9px 12px;
          background:rgba(255,255,255,0.04);
          border:1px solid rgba(255,255,255,0.08);
          border-radius:9px; color:#fff;
          font-family:'Instrument Sans',sans-serif; font-size:13px;
          outline:none; resize:none; height:68px; line-height:1.5;
          transition:border-color 0.2s, box-shadow 0.2s;
          margin-bottom:10px;
        }
        .sh-review-comment::placeholder { color:rgba(255,255,255,0.2); }
        .sh-review-comment:focus {
          border-color:rgba(251,191,36,0.35);
          box-shadow:0 0 0 3px rgba(251,191,36,0.08);
        }
        .sh-review-submit {
          padding:8px 18px; border:none; border-radius:8px;
          background:linear-gradient(135deg,#f59e0b,#fbbf24);
          color:#1a1200; font-family:'Syne',sans-serif;
          font-size:12.5px; font-weight:700; cursor:pointer;
          transition:transform 0.15s, box-shadow 0.2s, opacity 0.2s;
          box-shadow:0 3px 12px rgba(251,191,36,0.25);
        }
        .sh-review-submit:hover:not(:disabled) { transform:translateY(-1px); box-shadow:0 5px 18px rgba(251,191,36,0.35); }
        .sh-review-submit:disabled { opacity:0.55; cursor:not-allowed; }

        .sh-review-done {
          display:flex; align-items:center; gap:10px;
          padding:10px 14px;
          background:rgba(52,211,153,0.06);
          border:1px solid rgba(52,211,153,0.15);
          border-radius:10px; margin-bottom:14px;
        }
        .sh-review-done-stars { display:flex; flex-direction:column; gap:3px; }
        .sh-review-done-comment { font-size:12px; color:rgba(255,255,255,0.4); font-style:italic; }

        .sh-comments-title {
          font-size:11px; font-weight:600; letter-spacing:0.08em; text-transform:uppercase;
          color:rgba(255,255,255,0.3); margin-bottom:8px;
        }
        .sh-comment-item {
          padding:10px 12px; background:rgba(255,255,255,0.03);
          border:1px solid rgba(255,255,255,0.06); border-radius:10px;
          margin-bottom:6px; animation:slideIn 0.3s ease both;
        }
        .sh-comment-author { font-size:11px; font-weight:600; color:#a5b4fc; margin-bottom:3px; }
        .sh-comment-text { font-size:13px; color:rgba(255,255,255,0.55); line-height:1.55; }

        .sh-c-footer {
          display:flex; align-items:center; justify-content:space-between; margin-top:12px;
        }
        .sh-c-date { font-size:11px; color:rgba(255,255,255,0.2); }
        .sh-expand-hint { font-size:11px; color:rgba(99,102,241,0.6); letter-spacing:0.03em; }

        .sh-empty { text-align:center; padding:60px 20px; color:rgba(255,255,255,0.2); animation:fadeIn 0.5s ease; }
        .sh-empty-icon { font-size:40px; margin-bottom:12px; }
        .sh-empty-text { font-size:14px; }

        /* Image upload */
        .sh-upload-area {
          border:2px dashed rgba(255,255,255,0.1);
          border-radius:12px; padding:20px; text-align:center;
          cursor:pointer; transition:all 0.25s;
          position:relative; overflow:hidden;
        }
        .sh-upload-area:hover {
          border-color:rgba(99,102,241,0.4);
          background:rgba(99,102,241,0.04);
        }
        .sh-upload-area.has-files {
          border-color:rgba(99,102,241,0.3);
          background:rgba(99,102,241,0.03);
        }
        .sh-upload-icon { font-size:24px; margin-bottom:6px; }
        .sh-upload-text { font-size:12px; color:rgba(255,255,255,0.3); }
        .sh-upload-text span { color:rgba(99,102,241,0.8); font-weight:600; }
        .sh-upload-input {
          position:absolute; inset:0; opacity:0; cursor:pointer;
        }
        .sh-preview-row {
          display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;
        }
        .sh-preview-item {
          position:relative; width:72px; height:72px;
          border-radius:10px; overflow:hidden;
          border:1px solid rgba(255,255,255,0.1);
        }
        .sh-preview-item img {
          width:100%; height:100%; object-fit:cover;
        }
        .sh-preview-remove {
          position:absolute; top:2px; right:2px;
          width:20px; height:20px; border-radius:50%;
          background:rgba(0,0,0,0.7); border:none;
          color:#fff; font-size:11px; cursor:pointer;
          display:flex; align-items:center; justify-content:center;
          transition:background 0.2s;
        }
        .sh-preview-remove:hover { background:rgba(239,68,68,0.8); }

        /* Escalation badge */
        @keyframes escalatePulse {
          0%, 100% { box-shadow:0 0 0 0 rgba(239,68,68,0.3); }
          50% { box-shadow:0 0 0 6px rgba(239,68,68,0); }
        }
        .sh-escalated-badge {
          display:inline-flex; align-items:center; gap:4px;
          padding:3px 9px; border-radius:99px;
          background:rgba(239,68,68,0.12);
          border:1px solid rgba(239,68,68,0.25);
          color:#f87171; font-size:10.5px; font-weight:600;
          letter-spacing:0.03em;
          animation:escalatePulse 2s ease-in-out infinite;
        }
        .sh-escalated-dot {
          width:6px; height:6px; border-radius:50%;
          background:#f87171;
          animation:pulse-dot 1.5s ease-in-out infinite;
        }

        /* Image gallery in detail */
        .sh-images-row {
          display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;
        }
        .sh-img-thumb {
          width:80px; height:80px; border-radius:10px;
          object-fit:cover; cursor:pointer;
          border:1px solid rgba(255,255,255,0.1);
          transition:transform 0.2s, border-color 0.2s;
        }
        .sh-img-thumb:hover {
          transform:scale(1.08);
          border-color:rgba(99,102,241,0.4);
        }
        .sh-lightbox {
          position:fixed; inset:0; z-index:9999;
          background:rgba(0,0,0,0.85);
          display:flex; align-items:center; justify-content:center;
          animation:fadeIn 0.2s ease;
          cursor:pointer;
        }
        .sh-lightbox img {
          max-width:90vw; max-height:90vh;
          border-radius:12px;
          box-shadow:0 20px 60px rgba(0,0,0,0.5);
        }

        @media (max-width:900px) { .sh-main { grid-template-columns:1fr; } .sh-form-card { position:static; } }
        @media (max-width:600px) {
          .sh-main { padding:20px 16px 40px; } .sh-topbar { padding:0 16px; }
          .sh-stats { grid-template-columns:repeat(3,1fr); }
        }
      `}</style>

      <div className="sh-page">
        <div className="sh-blob sh-blob-1" />
        <div className="sh-blob sh-blob-2" />

        <div className="sh-topbar">
          <div className="sh-topbar-brand">
            <div className="sh-topbar-icon">🏠</div>
            <span className="sh-topbar-name">Hostel IMS</span>
          </div>
          <div className="sh-topbar-right">
            <span className="sh-greeting">Hey, {user.name || "Student"}</span>
            <div className="sh-avatar">{(user.name || "S")[0].toUpperCase()}</div>
          </div>
        </div>

        <div className="sh-main">
          <div>
            <div className="sh-section-header">
              <div className="sh-section-title">Raise a Complaint</div>
              <div className="sh-section-sub">Report an issue in your hostel</div>
            </div>

            <div className="sh-form-card">
              <form onSubmit={handleSubmit}>
                <div className="sh-row">
                  <div className="sh-field">
                    <label className="sh-label">Room Number</label>
                    <input className="sh-input" type="text" placeholder="e.g. A-204"
                      value={roomNumber} onChange={e => setRoomNumber(e.target.value)} required />
                  </div>
                  <div className="sh-field">
                    <label className="sh-label">Title</label>
                    <input className="sh-input" type="text" placeholder="Short title"
                      value={title} onChange={e => setTitle(e.target.value)} required />
                  </div>
                </div>

                <div className="sh-field">
                  <label className="sh-label">Category</label>
                  <div className="sh-cat-grid">
                    {Object.entries(CATEGORY_ICONS).map(([cat, icon]) => (
                      <button type="button" key={cat}
                        className={`sh-cat-btn${category === cat ? " active" : ""}`}
                        onClick={() => setCategory(cat)}>
                        <span className="sh-cat-emoji">{icon}</span>
                        <span>{cat}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sh-field">
                  <label className="sh-label">Priority</label>
                  <div className="sh-priority-row">
                    {["Low", "Medium", "High"].map(p => (
                      <button type="button" key={p}
                        className={`sh-priority-pill ${p.toLowerCase()}${priority === p ? " active" : ""}`}
                        onClick={() => setPriority(p)}>{p}</button>
                    ))}
                  </div>
                </div>

                <div className="sh-field">
                  <label className="sh-label">Description</label>
                  <textarea className="sh-textarea" placeholder="Describe the issue in detail…"
                    value={description} onChange={e => setDescription(e.target.value)} required />
                </div>

                <div className="sh-field">
                  <label className="sh-label">Attach Photos (optional)</label>
                  <div className={`sh-upload-area${images.length > 0 ? " has-files" : ""}`}>
                    <input
                      type="file" className="sh-upload-input"
                      accept="image/jpeg,image/png,image/gif,image/webp"
                      multiple
                      onChange={handleImageChange}
                    />
                    <div className="sh-upload-icon">📷</div>
                    <div className="sh-upload-text">
                      <span>Click to upload</span> or drag photos here
                      <br />Max 3 images · 5MB each
                    </div>
                  </div>
                  {images.length > 0 && (
                    <div className="sh-preview-row">
                      {images.map((file, idx) => (
                        <div key={idx} className="sh-preview-item">
                          <img src={URL.createObjectURL(file)} alt="preview" />
                          <button type="button" className="sh-preview-remove"
                            onClick={() => removeImage(idx)}>✕</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button className="sh-submit" type="submit" disabled={submitting}>
                  {submitting ? <><span className="sh-spinner" />Submitting…</> : "Submit Complaint"}
                </button>
              </form>

              {message.text && <div className={`sh-toast ${message.type}`}>{message.text}</div>}
            </div>
          </div>

          <div className="sh-right">
            <div className="sh-section-header">
              <div className="sh-section-title">My Complaints</div>
              <div className="sh-section-sub">{complaints.length} total raised</div>
            </div>

            <div className="sh-stats">
              {[
                { label: "Pending", color: "#f59e0b" },
                { label: "In Progress", color: "#60a5fa" },
                { label: "Resolved", color: "#34d399" },
              ].map(s => (
                <div className="sh-stat" key={s.label}>
                  <div className="sh-stat-num">{complaints.filter(c => c.status === s.label).length}</div>
                  <div className="sh-stat-label">
                    <span className="sh-stat-dot" style={{ background: s.color }} />
                    {s.label}
                  </div>
                </div>
              ))}
            </div>

            <div className="sh-tabs">
              {tabs.map(t => (
                <button key={t} className={`sh-tab${activeTab === t ? " active" : ""}`}
                  onClick={() => setActiveTab(t)}>{t}</button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <div className="sh-empty">
                <div className="sh-empty-icon">📭</div>
                <div className="sh-empty-text">No complaints in this category</div>
              </div>
            ) : (
              filtered.map((c, i) => {
                const sc = STATUS_CONFIG[c.status] || STATUS_CONFIG.Pending;
                const pc = PRIORITY_CONFIG[c.priority] || PRIORITY_CONFIG.Low;
                const isExpanded = expandedId === c.id;
                const workerStats = c.assignedWorker ? workerMap[c.assignedWorker.id] : null;
                const rv = reviews[c.id] || {};
                const canReview = c.status === "Resolved" && c.assignedWorker && !c.review;

                return (
                  <div key={c.id} className="sh-complaint"
                    style={{ animationDelay: `${i * 0.06}s` }}
                    onClick={() => setExpandedId(isExpanded ? null : c.id)}>

                    <div className="sh-c-top">
                      <div className="sh-c-left">
                        <div className="sh-c-title">{c.title}</div>
                        <div className="sh-c-meta">
                          <span className="sh-c-tag" style={{ background: pc.bg, color: pc.color }}>
                            {c.priority}
                          </span>
                          <span className="sh-c-tag" style={{ background: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.4)" }}>
                            {CATEGORY_ICONS[c.category]} {c.category}
                          </span>
                          <span className="sh-c-room">🚪 {c.roomNumber}</span>
                          {c.escalated && (
                            <span className="sh-escalated-badge">
                              <span className="sh-escalated-dot" /> Escalated
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="sh-status-badge" style={{ background: sc.bg, borderColor: sc.border, color: sc.color }}>
                        <span className="sh-status-dot" style={{ background: sc.dot }} />
                        {c.status}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="sh-c-detail" onClick={e => e.stopPropagation()}>
                        <div className="sh-c-divider" />
                        <p className="sh-c-desc">{c.description}</p>

                        {c.images && c.images.length > 0 && (
                          <div className="sh-images-row">
                            {c.images.map((img, idx) => (
                              <img
                                key={idx}
                                className="sh-img-thumb"
                                src={`http://localhost:5000/uploads/${img}`}
                                alt={`Attachment ${idx + 1}`}
                                onClick={() => window.open(`http://localhost:5000/uploads/${img}`, "_blank")}
                              />
                            ))}
                          </div>
                        )}

                        {c.assignedWorker && (
                          <div className="sh-worker-chip">
                            <div className="sh-worker-icon">👷</div>
                            <div className="sh-worker-info">
                              <div className="sh-worker-name">{c.assignedWorker.name}</div>
                              <div className="sh-worker-rating">
                                {workerStats?.rating ? (
                                  <>
                                    <StarDisplay rating={workerStats.rating} size={12} />
                                    <span className="sh-worker-rating-num">
                                      {workerStats.rating} ({workerStats.ratingCount} {workerStats.ratingCount === 1 ? "review" : "reviews"})
                                    </span>
                                  </>
                                ) : (
                                  <span className="sh-worker-no-rating">No reviews yet</span>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {canReview && (
                          <div className="sh-review-box" onClick={e => e.stopPropagation()}>
                            <div className="sh-review-title">⭐ Rate the work done</div>
                            <div className="sh-review-sub">
                              How did {c.assignedWorker.name} do? Your feedback helps improve the service.
                            </div>
                            <div className="sh-review-stars">
                              <StarPicker
                                value={rv.rating || 0}
                                onChange={val => setReviewField(c.id, "rating", val)}
                              />
                            </div>
                            <textarea
                              className="sh-review-comment"
                              placeholder="Leave a comment (optional)…"
                              value={rv.comment || ""}
                              onChange={e => setReviewField(c.id, "comment", e.target.value)}
                            />
                            <button
                              className="sh-review-submit"
                              disabled={!rv.rating || rv.submitting}
                              onClick={() => submitReview(c.id)}
                            >
                              {rv.submitting ? "Submitting…" : "Submit Review"}
                            </button>
                          </div>
                        )}

                        {c.review && (
                          <div className="sh-review-done">
                            <div>✅</div>
                            <div className="sh-review-done-stars">
                              <StarDisplay rating={c.review.rating} size={13} />
                              {c.review.comment && (
                                <div className="sh-review-done-comment">"{c.review.comment}"</div>
                              )}
                            </div>
                          </div>
                        )}

                        {c.comments && c.comments.length > 0 && (
                          <div>
                            <div className="sh-comments-title">Comments ({c.comments.length})</div>
                            {c.comments.map((cm, idx) => (
                              <div key={idx} className="sh-comment-item"
                                style={{ animationDelay: `${idx * 0.05}s` }}>
                                <div className="sh-comment-author">{cm.author}</div>
                                <div className="sh-comment-text">{cm.text}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="sh-c-footer">
                      <span className="sh-c-date">
                        {new Date(c.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                      <span className="sh-expand-hint">{isExpanded ? "▲ collapse" : "▼ details"}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default StudentHome;