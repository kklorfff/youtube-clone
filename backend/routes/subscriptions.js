const express = require("express");
const router = express.Router();

const pool = require("../db");
const authMiddleware = require("../middleware/authMiddleware");

// Subscribe / Unsubscribe
router.post("/:channelName", authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const channelName = req.params.channelName;

        if (!channelName || channelName.length > 100) {
            return res.status(400).json({
                message: "Invalid channel name"
            });
        }

        const existing = await pool.query(
            `SELECT id FROM subscriptions
             WHERE user_id = $1 AND channel_name = $2`,
            [userId, channelName]
        );

        if (existing.rows.length > 0) {
            await pool.query(
                `DELETE FROM subscriptions
                 WHERE user_id = $1 AND channel_name = $2`,
                [userId, channelName]
            );

            return res.json({ subscribed: false });
        }

        await pool.query(
            `INSERT INTO subscriptions (user_id, channel_name)
             VALUES ($1, $2)`,
            [userId, channelName]
        );

        res.json({ subscribed: true });

    } catch (error) {
        console.error("Subscription error:", error);
        res.status(500).json({ message: "Server error" });
    }
});

// Get subscription status and subscriber count
router.get("/:channelName", authMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const channelName = req.params.channelName;

        const result = await pool.query(
            `SELECT
                COUNT(*)::int AS count,
                COUNT(*) FILTER (WHERE user_id = $1)::int > 0 AS subscribed
             FROM subscriptions
             WHERE channel_name = $2`,
            [userId, channelName]
        );

        res.json(result.rows[0]);

    } catch (error) {
        console.error("Get subscription error:", error);
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;