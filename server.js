require('dotenv').config(); // ✅ added

const express = require('express');
const mysql = require('mysql2');
const path = require('path');
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// ✅ DB connection test (added)
db.getConnection((err, connection) => {
    if (err) {
        console.error('❌ DB connection failed:', err);
    } else {
        console.log('✅ Connected to RDS MySQL');
        connection.release();
    }
});


// --- AUTH & ANALYTICS ---
app.get('/api/check-auth/:id', (req, res) => {
    const query = "SELECT role, status FROM users WHERE id = ?";
    db.query(query, [req.params.id], (err, results) => {
        if (err || results.length === 0) return res.status(404).json({ error: "User not found" });
        res.json(results[0]);
    });
});

app.get('/api/analytics', (req, res) => {
    const query = `
        SELECT u.username,
               (SELECT COUNT(*) FROM items WHERE user_id = u.id) as post_count,
               (SELECT COUNT(*) FROM comments WHERE user_id = u.id) as comment_count
        FROM users u WHERE u.status = 'approved'`;
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: "Fetch failed" });
        res.json(results);
    });
});

app.get('/api/users/list', (req, res) => {
    db.query("SELECT username FROM users WHERE status = 'approved'", (err, results) => {
        if (err) return res.status(500).json({ error: "Fetch failed" });
        res.json(results);
    });
});

app.post('/api/register', (req, res) => {
    const { firstName, lastName, email, username, password, role = 'user', status = 'pending' } = req.body;
    const query = "INSERT INTO users (first_name, last_name, email, username, password, role, status) VALUES (?, ?, ?, ?, ?, ?, ?)";
    db.query(query, [firstName, lastName, email, username, password, role, status], (err) => {
        if (err) return res.status(500).json({ error: "Operation failed." });
        res.status(201).json({ message: "Success" });
    });
});

app.post('/api/login', (req, res) => {
    const { identifier, password } = req.body;
    const query = "SELECT id, username, email, role, status FROM users WHERE (username = ? OR email = ?) AND password = ?";
    db.query(query, [identifier, identifier, password], (err, results) => {
        if (err) return res.status(500).json({ error: "Database error" });
        if (results.length === 0) return res.status(401).json({ message: "Invalid credentials" });
        const user = results[0];
        if (user.status !== 'approved') return res.status(403).json({ message: `Status: ${user.status}` });
        res.json(user);
    });
});

// --- ADMIN MANAGEMENT ---
app.get('/api/admin/users', (req, res) => {
    const query = "SELECT id, username, email, role, status FROM users";
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: "Fetch failed" });
        res.json(results);
    });
});

app.post('/api/admin/update-permission', (req, res) => {
    const { userId, role, status } = req.body;
    db.query("UPDATE users SET role = ?, status = ? WHERE id = ?", [role, status, userId], (err) => {
        if (err) return res.status(500).json({ error: "Update failed" });
        res.sendStatus(200);
    });
});

app.delete('/api/admin/users/:id', (req, res) => {
    const query = "DELETE FROM users WHERE id = ? AND status = 'rejected'";
    db.query(query, [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: "Delete failed" });
        res.sendStatus(200);
    });
});

// --- POSTS & COMMENTS ---
app.get('/api/items', (req, res) => {
    const query = "SELECT items.*, users.username as posted_by FROM items JOIN users ON items.user_id = users.id ORDER BY items.id DESC";
    db.query(query, (err, results) => {
        if (err) return res.status(500).json({ error: "Fetch failed" });
        res.json(results);
    });
});

app.post('/api/items', (req, res) => {
    const { userId, name } = req.body;
    db.query("INSERT INTO items (user_id, name) VALUES (?, ?)", [userId, name], (err, result) => {
        if (err) return res.status(500).json({ error: "Add failed" });
        res.json({ id: result.insertId, name });
    });
});

app.delete('/api/items/:id', (req, res) => {
    db.query("DELETE FROM items WHERE id = ?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: "Delete failed" });
        res.sendStatus(200);
    });
});

app.post('/api/comments', (req, res) => {
    const { itemId, userId, text } = req.body;
    db.query("INSERT INTO comments (item_id, user_id, comment_text) VALUES (?, ?, ?)", [itemId, userId, text], (err) => {
        if (err) return res.status(500).json({ error: "Comment failed" });
        res.sendStatus(201);
    });
});

app.get('/api/comments/:itemId', (req, res) => {
    const query = "SELECT comments.*, users.username FROM comments JOIN users ON comments.user_id = users.id WHERE item_id = ? ORDER BY created_at ASC";
    db.query(query, [req.params.itemId], (err, results) => {
        if (err) return res.status(500).json({ error: "Fetch failed" });
        res.json(results);
    });
});

app.delete('/api/comments/:id', (req, res) => {
    db.query("DELETE FROM comments WHERE id = ?", [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: "Delete failed" });
        res.sendStatus(200);
    });
});

app.listen(3000, () => console.log('🚀 Server running at http://localhost:3000'));