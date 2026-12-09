const express = require("express");
const router = express.Router();

const pool = require("../db");
const authMiddleware = require("../middleware/authMiddleware");

// Получить комментарии к видео
router.get("/:videoId", async (req, res) => {
    try {
        const videoId = Number(req.params.videoId);

        if (!Number.isInteger(videoId) || videoId <= 0) {
            return res.status(400).json({ message: "Invalid video ID" });
        }

        const result = await pool.query(
            `SELECT
                comments.id,
                comments.content,
                comments.created_at,
                users.username
             FROM comments
             JOIN users ON comments.user_id = users.id
             WHERE comments.video_id = $1
             ORDER BY comments.created_at DESC`,
            [videoId]
        );

        res.json(result.rows);
    } catch (error) {
        console.error("Get comments error:", error);
        res.status(500).json({ message: "Server error" });
    }
});

// Добавить комментарий
router.post("/:videoId", authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const videoId = Number(req.params.videoId);
        const { content } = req.body;

        if (!Number.isInteger(videoId) || videoId <= 0) {
            return res.status(400).json({ message: "Invalid video ID" });
        }

        if (!content || !content.trim()) {
            return res.status(400).json({ message: "Comment cannot be empty" });
        }

        const result = await pool.query(
            `INSERT INTO comments (content, user_id, video_id)
             VALUES ($1, $2, $3)
             RETURNING id, content, created_at`,
            [content.trim(), userId, videoId]
        );

        res.status(201).json({
            ...result.rows[0],
            username: req.user.username
        });
    } catch (error) {
        console.error("Add comment error:", error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;