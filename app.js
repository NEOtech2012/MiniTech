require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// AUTOMATIC TABLE CREATOR (The fix for no Shell access)
const initDB = async () => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS projects (
                id SERIAL PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT,
                image_url TEXT,
                link_url TEXT
            );
            CREATE TABLE IF NOT EXISTS messages (
                id SERIAL PRIMARY KEY,
                sender_name TEXT NOT NULL,
                sender_email TEXT NOT NULL,
                sender_phone TEXT,
                message_text TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log("Database tables are ready! ✅");
    } catch (err) {
        console.error("Error creating tables:", err);
    }
};
initDB();

// Middleware
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public'))); // Combined static middleware

// Replace your old app.set('view engine'...) with this:
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));

// --- ROUTES ---

// Home Page
app.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM projects ORDER BY id DESC');
        res.render('index', { projects: result.rows });
    } catch (err) {
        console.error(err);
        res.send("Error retrieving data from database");
    }
});

// About Page
app.get('/about', (req, res) => {
    res.render('about');
});

// Success Page
app.get('/success', (req, res) => {
    res.render('success'); 
});

// Contact Form Submission (Keep ONLY ONE version)
app.post('/contact', async (req, res) => {
    const { name, email, phone, message } = req.body;
    try {
        await pool.query(
            'INSERT INTO messages (sender_name, sender_email, sender_phone, message_text) VALUES ($1, $2, $3, $4)',
            [name, email, phone, message]
        );
        res.redirect('/success');
    } catch (err) {
        console.error(err);
        res.status(500).send("Server Error");
    }
});

// Admin Dashboard
app.get('/admin-dashboard', async (req, res) => {
    try {
        const messages = await pool.query('SELECT * FROM messages ORDER BY created_at DESC');
        const projects = await pool.query('SELECT * FROM projects ORDER BY id DESC');
        res.render('admin', { messages: messages.rows, projects: projects.rows });
    } catch (err) {
        console.error(err);
        res.send("Error loading dashboard");
    }
});

// Delete Message
app.post('/admin/delete-message/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM messages WHERE id = $1', [id]);
        res.redirect('/admin-dashboard');
    } catch (err) {
        console.error(err);
        res.status(500).send("Error deleting message");
    }
});

app.listen(PORT, () => {
    console.log(`BloomTech is running on http://localhost:${PORT} 🚀`);
});