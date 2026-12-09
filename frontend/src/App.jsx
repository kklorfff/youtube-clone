
import { useState, useEffect } from "react";
import "./App.css";

const API_URL = "http://localhost:3000/api/auth";
const LIKES_API_URL = "http://localhost:3000/api/likes";
const COMMENTS_API_URL = "http://localhost:3000/api/comments";
const SUBSCRIPTIONS_API_URL = "http://localhost:3000/api/subscriptions";
const VIDEOS_API_URL = "http://localhost:3000/api/videos";

function extractYoutubeId(url) {
  if (!url) return "";

  try {
    const parsedUrl = new URL(url);

    if (parsedUrl.hostname.includes("youtu.be")) {
      return parsedUrl.pathname.slice(1).split("/")[0];
    }

    if (parsedUrl.searchParams.get("v")) {
      return parsedUrl.searchParams.get("v");
    }

    const embedMatch = parsedUrl.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/);
    if (embedMatch) return embedMatch[1];
  } catch (error) {
    return url;
  }

  return url;
}

const categories = [
  "All",
  "Music",
  "Gaming",
  "Technology",
  "Entertainment",
  "Nature",
  "News",
  "Sports"
];

function App() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [videos, setVideos] = useState([]);
  const [videosLoading, setVideosLoading] = useState(true);
  const [videosError, setVideosError] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createTitle, setCreateTitle] = useState("");
  const [createDescription, setCreateDescription] = useState("");
  const [createVideoUrl, setCreateVideoUrl] = useState("");
  const [createThumbnailUrl, setCreateThumbnailUrl] = useState("");
  const [createError, setCreateError] = useState("");
  const [createLoading, setCreateLoading] = useState(false);

  const [comments, setComments] = useState([]);
  const [commentInput, setCommentInput] = useState("");
  const [commentLoading, setCommentLoading] = useState(false);
  const [commentError, setCommentError] = useState("");

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [likeLoading, setLikeLoading] = useState(false);

  // Subscription
  const [subscribed, setSubscribed] = useState(false);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);

  // Authentication
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load videos from PostgreSQL. Search is handled by the backend API.
  useEffect(() => {
    const controller = new AbortController();

    const loadVideos = async () => {
      try {
        setVideosLoading(true);
        setVideosError("");

        const query = new URLSearchParams();
        if (search.trim()) query.set("search", search.trim());

        const response = await fetch(
          `${VIDEOS_API_URL}?${query.toString()}`,
          { signal: controller.signal }
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load videos");
        }

        const formattedVideos = data.map((video) => ({
          id: extractYoutubeId(video.video_url),
          dbId: video.id,
          title: video.title,
          description: video.description || "",
          channel: video.channel || "Unknown channel",
          thumbnail: video.thumbnail_url || "",
          views: "New video",
          time: video.created_at
            ? new Date(video.created_at).toLocaleDateString()
            : "Recently",
          category: "All"
        }));

        setVideos(formattedVideos);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Load videos error:", error);
          setVideosError(error.message || "Could not load videos");
        }
      } finally {
        if (!controller.signal.aborted) setVideosLoading(false);
      }
    };

    loadVideos();
    return () => controller.abort();
  }, [search]);

  // Create a video and save it in PostgreSQL
  const handleCreateVideo = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");

    if (!token) {
      setShowCreateModal(false);
      openAuth("login");
      return;
    }

    const youtubeId = extractYoutubeId(createVideoUrl.trim());
    if (!youtubeId || !createTitle.trim()) {
      setCreateError("Enter a video title and a valid YouTube URL.");
      return;
    }

    setCreateLoading(true);
    setCreateError("");

    try {
      const response = await fetch(VIDEOS_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          title: createTitle.trim(),
          description: createDescription.trim(),
          video_url: createVideoUrl.trim(),
          thumbnail_url: createThumbnailUrl.trim() || `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not publish video");

      const created = data.video;
      const newVideo = {
        id: extractYoutubeId(created.video_url),
        dbId: created.id,
        title: created.title,
        description: created.description || "",
        channel: user?.username || "My channel",
        thumbnail: created.thumbnail_url || `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`,
        views: "New video",
        time: created.created_at ? new Date(created.created_at).toLocaleDateString() : "Recently",
        category: "All"
      };

      setVideos((current) => [newVideo, ...current]);
      setSearch("");
      setActiveCategory("All");
      setSelectedVideo(null);
      setShowCreateModal(false);
      setCreateTitle("");
      setCreateDescription("");
      setCreateVideoUrl("");
      setCreateThumbnailUrl("");
    } catch (error) {
      setCreateError(error.message || "Could not publish video");
    } finally {
      setCreateLoading(false);
    }
  };

  // Restore login session
  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) return;

    const restoreSession = async () => {
      try {
        const response = await fetch(`${API_URL}/profile`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Session expired");
        }

        setUser(data.user);
      } catch (error) {
        localStorage.removeItem("token");
        setUser(null);
      }
    };

    restoreSession();
  }, []);

  // Login / Register
  const handleAuthSubmit = async (e) => {
    e.preventDefault();

    setAuthError("");
    setAuthMessage("");
    setIsSubmitting(true);

    try {
      const endpoint =
        authMode === "register" ? "register" : "login";

      const body =
        authMode === "register"
          ? { username, email, password }
          : { email, password };

      const response = await fetch(`${API_URL}/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed");
      }

      // Registration successful
      if (authMode === "register") {
        setAuthMode("login");
        setPassword("");
        setAuthMessage(
          "Account created successfully! You can now sign in."
        );
        return;
      }

      // Login successful
      if (!data.token) {
        throw new Error("Server did not return an authentication token");
      }

      localStorage.setItem("token", data.token);

      setUser(data.user);
      setShowAuthModal(false);
      setShowUserMenu(false);

      setUsername("");
      setPassword("");
      setAuthError("");
      setAuthMessage("");
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");

    setUser(null);
    setShowUserMenu(false);
    setSelectedVideo(null);
    setLiked(false);
    setLikeCount(0);
    setSubscribed(false);
    setSubscriberCount(0);
  };

  // Open authentication modal
  const openAuth = (mode) => {
    setAuthMode(mode);
    setAuthError("");
    setAuthMessage("");
    setShowAuthModal(true);
    setShowUserMenu(false);
  };

  const filteredVideos = videos.filter((video) =>
    activeCategory === "All" || video.category === activeCategory
  );

  // Load likes when opening a video
  useEffect(() => {
    const loadLikes = async () => {
      if (!selectedVideo?.dbId) {
        setLiked(false);
        setLikeCount(0);
        return;
      }

      const token = localStorage.getItem("token");

      if (!token) {
        setLiked(false);
        setLikeCount(0);
        return;
      }

      try {
        const response = await fetch(
          `${LIKES_API_URL}/${selectedVideo.dbId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load likes");
        }

        setLiked(data.liked);
        setLikeCount(data.count);
      } catch (error) {
        console.error("Load likes error:", error);
      }
    };

    loadLikes();
  }, [selectedVideo, user]);

  // Load comments when opening a video
  useEffect(() => {
    const loadComments = async () => {
      if (!selectedVideo?.dbId) {
        setComments([]);
        setCommentError("");
        return;
      }

      try {
        setCommentError("");

        const response = await fetch(
          `${COMMENTS_API_URL}/${selectedVideo.dbId}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load comments");
        }

        setComments(data);
      } catch (error) {
        console.error("Load comments error:", error);
        setCommentError("Could not load comments.");
      }
    };

    loadComments();
  }, [selectedVideo]);

  // Load subscription status when opening a video
  useEffect(() => {
    const fetchSubscription = async () => {
      if (!selectedVideo || !user) {
        setSubscribed(false);
        setSubscriberCount(0);
        return;
      }

      const token = localStorage.getItem("token");

      try {
        const response = await fetch(
          `${SUBSCRIPTIONS_API_URL}/${encodeURIComponent(selectedVideo.channel)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load subscription");
        }

        setSubscribed(data.subscribed);
        setSubscriberCount(data.count);
      } catch (error) {
        console.error("Subscription error:", error);
      }
    };

    fetchSubscription();
  }, [selectedVideo, user]);

  // Toggle like
  const handleLike = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      openAuth("login");
      return;
    }

    if (!selectedVideo?.dbId || likeLoading) return;

    setLikeLoading(true);

    try {
      const response = await fetch(
        `${LIKES_API_URL}/${selectedVideo.dbId}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update like");
      }

      setLiked(data.liked);
      setLikeCount((prev) =>
        data.liked ? prev + 1 : Math.max(0, prev - 1)
      );
    } catch (error) {
      console.error("Like error:", error);
    } finally {
      setLikeLoading(false);
    }
  };

  // Toggle subscription
  const handleSubscription = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      openAuth("login");
      return;
    }

    if (!selectedVideo || subscriptionLoading) return;

    setSubscriptionLoading(true);

    try {
      const response = await fetch(
        `${SUBSCRIPTIONS_API_URL}/${encodeURIComponent(selectedVideo.channel)}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Subscription failed");
      }

      setSubscribed(data.subscribed);
      setSubscriberCount((prev) =>
        data.subscribed ? prev + 1 : Math.max(0, prev - 1)
      );
    } catch (error) {
      console.error("Subscription error:", error);
    } finally {
      setSubscriptionLoading(false);
    }
  };

  // Add comment
  const addComment = async () => {
    if (!commentInput.trim() || commentLoading) return;

    const token = localStorage.getItem("token");

    if (!token) {
      openAuth("login");
      return;
    }

    if (!selectedVideo?.dbId) return;

    setCommentLoading(true);
    setCommentError("");

    try {
      const response = await fetch(
        `${COMMENTS_API_URL}/${selectedVideo.dbId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            content: commentInput.trim()
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to add comment");
      }

      setComments((prev) => [
        { ...data, username: user.username },
        ...prev
      ]);

      setCommentInput("");
    } catch (error) {
      setCommentError(error.message);
    } finally {
      setCommentLoading(false);
    }
  };

  const getInitial = (name) =>
    name ? name.charAt(0).toUpperCase() : "K";

  return (
    <div className="app">

      {/* HEADER */}
      <header className="header">

        <div
          className="logo"
          onClick={() => setSelectedVideo(null)}
        >
          <span className="menu-icon">☰</span>
          <span className="youtube-icon">▶</span>
          <strong>YouTube</strong>
          <sup>CLONE</sup>
        </div>

        <div className="search-bar">
          <input
            placeholder="Search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedVideo(null);
            }}
          />
          <button>⌕</button>
        </div>

        <div className="header-actions">
          <button onClick={() => {
            if (!user) {
              openAuth("login");
            } else {
              setCreateError("");
              setShowCreateModal(true);
            }
          }}>＋ Create</button>
          <button>🔔</button>

          {user ? (
            <div className="user-menu-wrap">

              <button
                className="avatar"
                onClick={() => setShowUserMenu(!showUserMenu)}
              >
                {getInitial(user.username)}
              </button>

              {showUserMenu && (
                <div className="user-menu">
                  <strong>{user.username}</strong>
                  <span>{user.email}</span>

                  <hr />

                  <button onClick={handleLogout}>
                    Sign out
                  </button>
                </div>
              )}

            </div>
          ) : (
            <button
              className="auth-open"
              onClick={() => openAuth("login")}
            >
              Sign in
            </button>
          )}
        </div>
      </header>

      {/* HOME PAGE */}
      {!selectedVideo ? (
        <>
          <aside className="sidebar">
            <div className="side-item active">
              ⌂ <span>Home</span>
            </div>

            <div className="side-item">
              ▶ <span>Shorts</span>
            </div>

            <div className="side-item">
              ▣ <span>Subscriptions</span>
            </div>

            <hr />

            <h3>You</h3>

            <div className="side-item">
              ◷ <span>History</span>
            </div>

            <div className="side-item">
              ▤ <span>Playlists</span>
            </div>

            <div className="side-item">
              ♡ <span>Liked videos</span>
            </div>
          </aside>

          <main className="main-content">

            <div className="categories">
              {categories.map((category) => (
                <button
                  key={category}
                  className={
                    activeCategory === category
                      ? "category active"
                      : "category"
                  }
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>

            <section className="video-grid">

              {videosLoading && <p>Loading videos...</p>}
              {videosError && <p className="auth-error">{videosError}</p>}
              {!videosLoading && !videosError && filteredVideos.length === 0 && (
                <p>No videos found.</p>
              )}

              {filteredVideos.map((video) => (
                <article
                  className="video-card"
                  key={video.id}
                  onClick={() => {
                    setSelectedVideo(video);
                    setLiked(false);
                  }}
                >
                  <div className="thumbnail">
                    <img
                      src={video.thumbnail || `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
                      alt={video.title}
                    />

                    <span className="duration">
                      {video.time}
                    </span>
                  </div>

                  <div className="video-info">

                    <div className="channel-avatar">
                      {video.channel.charAt(0)}
                    </div>

                    <div className="video-text">
                      <h3>{video.title}</h3>
                      <p>{video.channel}</p>
                      <p>{video.views} · {video.time}</p>
                    </div>

                    <button className="more">⋮</button>
                  </div>
                </article>
              ))}

            </section>
          </main>
        </>
      ) : (

        /* VIDEO PAGE */
        <main className="watch-page">

          <section className="watch-main">

            <div className="player">
              <iframe
                src={`https://www.youtube.com/embed/${selectedVideo.id}`}
                title={selectedVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>

            <h2>{selectedVideo.title}</h2>

            <div className="watch-details">

              <div className="channel-avatar">
                {selectedVideo.channel.charAt(0)}
              </div>

              <div className="channel-info">
                <strong>{selectedVideo.channel}</strong>
                <span>Channel</span>
              </div>

              <button
                className="subscribe"
                onClick={handleSubscription}
                disabled={subscriptionLoading}
              >
                {subscriptionLoading
                  ? "Loading..."
                  : subscribed
                    ? "Subscribed"
                    : "Subscribe"}
              </button>

              <span className="subscriber-count">
                {subscriberCount} subscribers
              </span>

              <button
                className={liked ? "liked" : "like"}
                onClick={handleLike}
                disabled={likeLoading}
              >
                {likeLoading
                  ? "Loading..."
                  : liked
                    ? `♥ Liked (${likeCount})`
                    : `♡ Like (${likeCount})`}
              </button>

              <button
                className="like"
                onClick={() =>
                  navigator.clipboard.writeText(window.location.href)
                }
              >
                ↗ Share
              </button>

            </div>

            <div className="description">
              <strong>
                {selectedVideo.views} · {selectedVideo.time}
              </strong>

              <p>{selectedVideo.description || "No description provided."}</p>
            </div>

            <section className="comments">

              <h3>Comments ({comments.length})</h3>

              <div className="comment-form">
                <input
                  placeholder="Add a comment..."
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                />

                <button
                  onClick={addComment}
                  disabled={commentLoading}
                >
                  {commentLoading ? "Posting..." : "Comment"}
                </button>
              </div>

              {commentError && (
                <p className="auth-error">{commentError}</p>
              )}

              {comments.map((comment) => (
                <div className="comment" key={comment.id}>
                  <div className="channel-avatar">
                    {getInitial(comment.username)}
                  </div>

                  <div>
                    <strong>{comment.username}</strong>
                    <p>{comment.content}</p>
                    <small>
                      {new Date(comment.created_at).toLocaleString()}
                    </small>
                  </div>
                </div>
              ))}

            </section>
          </section>

          <aside className="recommendations">
            <h3>Recommended</h3>

            {videos
              .filter((video) => video.id !== selectedVideo.id)
              .map((video) => (
                <div
                  className="recommendation"
                  key={video.id}
                  onClick={() => {
                    setSelectedVideo(video);
                    setLiked(false);
                  }}
                >
                  <img
                    src={video.thumbnail || `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`}
                    alt={video.title}
                  />

                  <div>
                    <strong>{video.title}</strong>
                    <p>{video.channel}</p>
                    <p>{video.views}</p>
                  </div>
                </div>
              ))}

          </aside>
        </main>
      )}

      {/* CREATE VIDEO MODAL */}
      {showCreateModal && (
        <div className="auth-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
            <button className="auth-close" onClick={() => setShowCreateModal(false)}>×</button>
            <h2>Upload a video</h2>
            <p className="auth-subtitle">Add a YouTube video to your channel.</p>
            <form onSubmit={handleCreateVideo}>
              <input
                type="text"
                placeholder="Video title"
                value={createTitle}
                onChange={(e) => setCreateTitle(e.target.value)}
                maxLength={150}
                required
              />
              <textarea
                placeholder="Description"
                value={createDescription}
                onChange={(e) => setCreateDescription(e.target.value)}
                rows={4}
              />
              <input
                type="url"
                placeholder="YouTube video URL (https://www.youtube.com/watch?v=...)"
                value={createVideoUrl}
                onChange={(e) => setCreateVideoUrl(e.target.value)}
                required
              />
              <input
                type="url"
                placeholder="Thumbnail URL (optional)"
                value={createThumbnailUrl}
                onChange={(e) => setCreateThumbnailUrl(e.target.value)}
              />
              {createError && <div className="auth-error">{createError}</div>}
              <button className="auth-submit" type="submit" disabled={createLoading}>
                {createLoading ? "Publishing..." : "Publish video"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* AUTHENTICATION MODAL */}
      {showAuthModal && (
        <div
          className="auth-overlay"
          onClick={() => setShowAuthModal(false)}
        >
          <div
            className="auth-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <button
              className="auth-close"
              onClick={() => setShowAuthModal(false)}
            >
              ×
            </button>

            <div className="auth-logo">
              <span className="youtube-icon">▶</span>
              <strong>YouTube</strong>
              <sup>CLONE</sup>
            </div>

            <h2>
              {authMode === "login"
                ? "Sign in"
                : "Create your account"}
            </h2>

            <p className="auth-subtitle">
              {authMode === "login"
                ? "Welcome back!"
                : "Join our YouTube Clone community."}
            </p>

            <form onSubmit={handleAuthSubmit}>

              {authMode === "register" && (
                <input
                  type="text"
                  placeholder="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  minLength={3}
                  maxLength={30}
                  required
                />
              )}

              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />

              {authError && (
                <div className="auth-error">
                  {authError}
                </div>
              )}

              {authMessage && (
                <div className="auth-success">
                  {authMessage}
                </div>
              )}

              <button
                className="auth-submit"
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? "Please wait..."
                  : authMode === "login"
                    ? "Sign in"
                    : "Create account"}
              </button>

            </form>

            <div className="auth-switch">
              {authMode === "login"
                ? "Don't have an account?"
                : "Already have an account?"}

              <button
                onClick={() => {
                  setAuthMode(
                    authMode === "login" ? "register" : "login"
                  );
                  setAuthError("");
                  setAuthMessage("");
                }}
              >
                {authMode === "login" ? "Sign up" : "Sign in"}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default App;
