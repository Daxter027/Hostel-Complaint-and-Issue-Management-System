const express = require("express");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

/* ── Upload config ────────────────────────────────────── */
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

app.use("/uploads", express.static(uploadsDir));

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        const unique = Date.now() + "-" + Math.round(Math.random() * 1e6);
        cb(null, unique + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },  // 5 MB per file
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|gif|webp/;
        const ext  = allowed.test(path.extname(file.originalname).toLowerCase());
        const mime = allowed.test(file.mimetype);
        cb(null, ext && mime);
    }
});

/* ── Escalation config (demo: 2 minutes for all) ─────── */
const ESCALATION_MINUTES = {
    High:   2,
    Medium: 2,
    Low:    2,
};

function computeEscalation(complaint) {
    if (complaint.status === "Resolved") {
        return { escalated: false, escalatedAt: null };
    }
    const ageMs = Date.now() - new Date(complaint.createdAt).getTime();
    const thresholdMs = (ESCALATION_MINUTES[complaint.priority] || 2) * 60 * 1000;
    if (ageMs >= thresholdMs) {
        return {
            escalated: true,
            escalatedAt: new Date(new Date(complaint.createdAt).getTime() + thresholdMs)
        };
    }
    return { escalated: false, escalatedAt: null };
}

/* ── Data ─────────────────────────────────────────────── */
let complaints = [];
const users = [
    { id: 1, email: "student@hostel.com", password: "student123", role: "student", name: "Student User" },
    { id: 2, email: "plumbing@hostel.com", password: "admin123", role: "admin", category: "Plumbing", name: "Plumbing Admin" },
    { id: 3, email: "electrical@hostel.com", password: "admin123", role: "admin", category: "Electrical", name: "Electrical Admin" },
    { id: 4, email: "cleaning@hostel.com", password: "admin123", role: "admin", category: "Cleaning", name: "Cleaning Admin" },
    { id: 5, email: "carpentry@hostel.com", password: "admin123", role: "admin", category: "Carpentry", name: "Carpentry Admin" },
    { id: 6, email: "internet@hostel.com", password: "admin123", role: "admin", category: "Internet", name: "Internet Admin" },
    { id: 7, email: "super@hostel.com", password: "admin123", role: "superadmin", name: "Super Admin" }
];

const categories = ["Plumbing", "Electrical", "Cleaning", "Carpentry", "Internet"];

const workers = [
    { id: 1,  name: "Ramesh",   phone: "9991110001", category: "Plumbing" },
    { id: 2,  name: "Vikram",   phone: "9991110006", category: "Plumbing" },
    { id: 3,  name: "Gopal",    phone: "9991110007", category: "Plumbing" },
    { id: 4,  name: "Suresh",   phone: "9991110002", category: "Electrical" },
    { id: 5,  name: "Dinesh",   phone: "9991110008", category: "Electrical" },
    { id: 6,  name: "Karan",    phone: "9991110009", category: "Electrical" },
    { id: 7,  name: "Mahesh",   phone: "9991110003", category: "Cleaning" },
    { id: 8,  name: "Priya",    phone: "9991110010", category: "Cleaning" },
    { id: 9,  name: "Sunita",   phone: "9991110011", category: "Cleaning" },
    { id: 10, name: "Raj",      phone: "9991110004", category: "Carpentry" },
    { id: 11, name: "Mohan",    phone: "9991110012", category: "Carpentry" },
    { id: 12, name: "Lakshman", phone: "9991110013", category: "Carpentry" },
    { id: 13, name: "Arjun",    phone: "9991110005", category: "Internet" },
    { id: 14, name: "Rohit",    phone: "9991110014", category: "Internet" },
    { id: 15, name: "Amit",     phone: "9991110015", category: "Internet" }
];

/* ── Routes ───────────────────────────────────────────── */
app.get("/", (req, res) => res.send("Backend is running"));

/* Create a complaint (now with image uploads) */
app.post("/complaints", upload.array("images", 3), (req, res) => {
    const { roomNumber, title, description, category, priority, userId } = req.body;
    const images = (req.files || []).map(f => f.filename);

    const newComplaint = {
        id: Date.now(),
        roomNumber, title, description, category, priority,
        status: "Pending",
        userId: Number(userId),
        assignedWorker: null,
        comments: [],
        categoryChanged: false,
        images,
        review: null,
        createdAt: new Date()
    };
    complaints.push(newComplaint);
    res.status(201).json(newComplaint);
});

/* Get complaints (with escalation computed on-the-fly) */
app.get("/complaints", (req, res) => {
    const { role, userId, category } = req.query;
    let filtered = [];
    if (role === "student")         filtered = complaints.filter(c => c.userId == userId);
    else if (role === "admin")      filtered = complaints.filter(c => c.category === category);
    else if (role === "superadmin") filtered = complaints;
    else return res.status(400).json({ message: "Invalid role" });

    const enriched = filtered.map(c => ({
        ...c,
        ...computeEscalation(c)
    }));
    res.json(enriched);
});

/* Get workers — with live-computed rating aggregates from complaints */
app.get("/workers", (req, res) => {
    const enriched = workers.map(w => {
        const reviewed = complaints.filter(
            c => c.assignedWorker?.id === w.id && c.review !== null
        );
        const count = reviewed.length;
        const avg = count > 0
            ? reviewed.reduce((sum, c) => sum + c.review.rating, 0) / count
            : null;

        return {
            ...w,
            rating: avg ? Math.round(avg * 10) / 10 : null,
            ratingCount: count
        };
    });
    res.json(enriched);
});

/* Update status */
app.put("/complaints/:id", (req, res) => {
    const complaint = complaints.find(c => c.id === Number(req.params.id));
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    const { status } = req.body;
    const validStatuses = ["Pending", "In Progress", "Resolved"];
    if (!validStatuses.includes(status))
        return res.status(400).json({ message: "Invalid status" });

    complaint.status = status;
    res.json(complaint);
});

/* Update priority */
app.put("/complaints/:id/priority", (req, res) => {
    const complaint = complaints.find(c => c.id === Number(req.params.id));
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    const { priority } = req.body;
    const validPriorities = ["Low", "Medium", "High"];
    if (!validPriorities.includes(priority))
        return res.status(400).json({ message: "Invalid priority" });

    complaint.priority = priority;
    res.json(complaint);
});

/* Update category */
app.put("/complaints/:id/category", (req, res) => {
    const complaint = complaints.find(c => c.id === Number(req.params.id));
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    const { category } = req.body;
    if (!categories.includes(category))
        return res.status(400).json({ message: "Invalid category" });

    if (complaint.category !== category) {
        complaint.category = category;
        complaint.assignedWorker = null;
        complaint.categoryChanged = true;
        if (complaint.status === "In Progress") complaint.status = "Pending";
    }

    res.json(complaint);
});

/* Assign worker */
app.put("/assign-worker/:id", (req, res) => {
    const complaint = complaints.find(c => c.id === Number(req.params.id));
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    const worker = workers.find(w => w.id === req.body.workerId);
    if (!worker) return res.status(404).json({ message: "Worker not found" });

    if (worker.category !== complaint.category)
        return res.status(400).json({ message: "Worker category does not match complaint category" });

    complaint.assignedWorker = worker;
    complaint.status = "In Progress";
    complaint.categoryChanged = false;
    res.json(complaint);
});

/* Submit a review for a resolved complaint */
app.post("/complaints/:id/review", (req, res) => {
    const complaint = complaints.find(c => c.id === Number(req.params.id));
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    if (complaint.status !== "Resolved")
        return res.status(400).json({ message: "Can only review resolved complaints" });

    if (!complaint.assignedWorker)
        return res.status(400).json({ message: "No worker assigned to review" });

    if (complaint.review)
        return res.status(400).json({ message: "Review already submitted" });

    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5)
        return res.status(400).json({ message: "Rating must be between 1 and 5" });

    complaint.review = {
        rating: Number(rating),
        comment: comment || "",
        createdAt: new Date()
    };

    res.json(complaint);
});

app.post("/login", (req, res) => {
    const { email, password } = req.body;
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) return res.status(401).json({ message: "Invalid credentials" });
    res.json({ id: user.id, name: user.name, role: user.role, category: user.category || null });
});

app.post("/add-comment/:id", (req, res) => {
    const complaint = complaints.find(c => c.id === Number(req.params.id));
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    const { text, author } = req.body;
    complaint.comments.push({ text, author, createdAt: new Date() });
    res.json(complaint);
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));