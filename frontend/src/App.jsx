
import { useState, useEffect } from "react";
import "./App.css";

const API_URL = "http://localhost:3000/api/auth";
const LIKES_API_URL = "http://localhost:3000/api/likes";
const COMMENTS_API_URL = "http://localhost:3000/api/comments";
const SUBSCRIPTIONS_API_URL = "http://localhost:3000/api/subscriptions";

const videos = [
  {
    id: "jfKfPfyJRdk",
    title: "lofi hip hop radio 📚 beats to relax / study to",
    channel: "Lofi Girl",
    views: "45K watching",
    time: "LIVE",
    category: "Music"
  },
  {
    id: "dQw4w9WgXcQ",
    dbId: 1,
    title: "Rick Astley - Never Gonna Give You Up",
    channel: "Rick Astley",
    views: "1.6B views",
    time: "16 years ago",
    category: "Music"
  },
  {
    id: "M7lc1UVf-VE",
    title: "Getting Started with the YouTube Data API",
    channel: "Google for Developers",
    views: "120K views",
    time: "2 years ago",
    category: "Technology"
  },
  {
    id: "aqz-KE-bpKQ",
    title: "Big Buck Bunny - Official Full Movie",
    channel: "Blender",
    views: "15M views",
    time: "10 years ago",
    category: "Entertainment"
  },
  {
    id: "ScMzIvxBSi4",
    title: "Relaxing nature and beautiful landscapes",
    channel: "Nature World",
    views: "850K views",
    time: "1 year ago",
    category: "Nature"
  },
  {
    id: "ysz5S6PUM-U",
    title: "Beautiful cinematic video",
    channel: "Creative Studio",
    views: "320K views",
    time: "8 months ago",
    category: "Entertainment"
  }
];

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

  const filteredVideos = videos.filter((video) => {
    const matchesCategory =
      activeCategory === "All" ||
      video.category === activeCategory;

    const matchesSearch =
      video.title.toLowerCase().includes(search.toLowerCase()) ||
      video.channel.toLowerCase().includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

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
          <button>＋ Create</button>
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
                      src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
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

              <p>Welcome to this video! Enjoy watching.</p>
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
                    src={`https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`}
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
