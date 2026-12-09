const express = require("express");
const router = express.Router();

const pool = require("../db");
const authMiddleware = require("../middleware/authMiddleware");

// Добавить или убрать лайк
router.post("/:videoId", authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const videoId = Number(req.params.videoId);

        if (!Number.isInteger(videoId) || videoId <= 0) {
            return res.status(400).json({ message: "Invalid video ID" });
        }

        const existingLike = await pool.query(
            "SELECT id FROM likes WHERE user_id = $1 AND video_id = $2",
            [userId, videoId]
        );

        if (existingLike.rows.length > 0) {
            await pool.query(
                "DELETE FROM likes WHERE user_id = $1 AND video_id = $2",
                [userId, videoId]
            );

            return res.json({ liked: false });
        }

        await pool.query(
            "INSERT INTO likes (user_id, video_id) VALUES ($1, $2)",
            [userId, videoId]
        );

        return res.json({ liked: true });
    } catch (error) {
        console.error("Like error:", error);
        res.status(500).json({ message: "Server error" });
    }
});

// Получить количество лайков и статус пользователя
router.get("/:videoId", authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const videoId = Number(req.params.videoId);

        if (!Number.isInteger(videoId) || videoId <= 0) {
            return res.status(400).json({ message: "Invalid video ID" });
        }

        const result = await pool.query(
            `SELECT
                COUNT(*)::int AS count,
                COUNT(*) FILTER (WHERE user_id = $1)::int > 0 AS liked
             FROM likes
             WHERE video_id = $2`,
            [userId, videoId]
        );

        res.json(result.rows[0]);
    } catch (error) {
        console.error("Get likes error:", error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;