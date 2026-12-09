const pool = require("./db");
const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const likesRoutes = require("./routes/likes");
const commentsRoutes = require("./routes/comments");
const subscriptionsRoutes = require("./routes/subscriptions");
const videosRoutes = require("./routes/videos");
require("dotenv").config();

const app = express();

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/likes", likesRoutes);
app.use("/api/comments", commentsRoutes);
app.use("/api/subscriptions", subscriptionsRoutes);
app.use("/api/videos", videosRoutes);

app.get("/", (req, res) => {
    res.json({
        message: "YouTube Clone API is running"
    });
});

app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "API works!"
    });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});