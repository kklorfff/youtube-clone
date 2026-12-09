const express = require("express");
const router = express.Router();
const pool = require("../db");
const authMiddleware = require("../middleware/authMiddleware");

// Get all videos or search by title, description or channel
router.get("/", async (req, res) => {
  try {
    const search = req.query.search || "";

    const result = await pool.query(
      `SELECT
        videos.id,
        videos.title,
        videos.description,
        videos.video_url,
        videos.thumbnail_url,
        videos.user_id,
        videos.created_at,
        users.username AS channel
      FROM videos
      JOIN users ON videos.user_id = users.id
      WHERE
        videos.title ILIKE $1
        OR videos.description ILIKE $1
        OR users.username ILIKE $1
      ORDER BY videos.created_at DESC`,
      [`%${search}%`]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Get videos error:", error);
    res.status(500).json({ message: "Failed to load videos" });
  }
});

// Add a new video
router.post("/", authMiddleware, async (req, res) => {
  try {
    const {
      title,
      description,
      video_url,
      thumbnail_url
    } = req.body;

    if (!title || !video_url) {
      return res.status(400).json({
        message: "Title and video URL are required"
      });
    }

    const result = await pool.query(
      `INSERT INTO videos
        (title, description, video_url, thumbnail_url, user_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        title.trim(),
        description || "",
        video_url.trim(),
        thumbnail_url || "",
        req.user.id
      ]
    );

    res.status(201).json({
      message: "Video created successfully",
      video: result.rows[0]
    });
  } catch (error) {
    console.error("Create video error:", error);
    res.status(500).json({ message: "Failed to create video" });
  }
});

module.exports = router;