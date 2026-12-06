import { useState, useEffect } from "react";
import LoginForm from "./LoginForm.jsx";
import "./App.css";

const API_BASE = import.meta.env.DEV ? "http://localhost:3000/api" : "/api";

function App() {
  const [posts, setPosts] = useState([]);
  const [topics, setTopics] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [topic, setTopic] = useState("General");
  const [user, setUser] = useState(null);
  const [message, setMessage] = useState("");

  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const [replyBody, setReplyBody] = useState("");

  useEffect(() => {
    async function loadInitial() {
      try {
        const topicsResponse = await fetch(API_BASE + "/topics");
        if (topicsResponse.ok) {
          setTopics(await topicsResponse.json());
        }
        const me = await fetch(API_BASE + "/me", { credentials: "include" });
        if (me.ok) {
          setUser(await me.json());
        }
      } catch (err) {
        setError("Could not reach the server.");
      }
    }
    loadInitial();
  }, []);

  useEffect(() => {
    async function loadFilteredPosts() {
      try {
        const url = filter
          ? API_BASE + "/posts?topic=" + encodeURIComponent(filter)
          : API_BASE + "/posts";
        const response = await fetch(url);
        if (!response.ok) {
          const data = await response.json();
          setError(data.error);
        } else {
          setPosts(await response.json());
        }
      } catch (err) {
        setError("Could not reach the server.");
      }
      setLoading(false);
    }
    loadFilteredPosts();
  }, [filter]);

  async function loadPosts() {
    try {
      const url = filter
        ? API_BASE + "/posts?topic=" + encodeURIComponent(filter)
        : API_BASE + "/posts";
      const response = await fetch(url);
      if (!response.ok) {
        const data = await response.json();
        setError(data.error);
      } else {
        setPosts(await response.json());
      }
    } catch (err) {
      setError("Could not reach the server.");
    }
  }

  async function openPost(id) {
    try {
      const response = await fetch(API_BASE + "/posts/" + id);
      if (!response.ok) {
        const data = await response.json();
        setError(data.error);
        return;
      }
      setError("");
      setSelected(await response.json());
    } catch (err) {
      setError("Could not reach the server.");
    }
  }

  async function handleAddPost(event) {
    event.preventDefault();

    try {
      const response = await fetch(API_BASE + "/posts", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, topic }),
      });
      if (response.status === 401) {
        setUser(null);
        setMessage("Please log in again");
        return;
      }
      if (!response.ok) {
        const data = await response.json();
        setError(data.error);
        return;
      }
      setError("");
      setTitle("");
      setBody("");
      setTopic("General");
      setCreating(false);
      await loadPosts();
    } catch (err) {
      setError("Could not reach the server.");
    }
  }

  async function handleDeletePost(post) {
    try {
      const response = await fetch(API_BASE + "/posts/" + post.id, {
        method: "DELETE",
        credentials: "include",
      });
      if (response.status === 401) {
        setUser(null);
        setMessage("Please log in again");
        return;
      }
      if (!response.ok) {
        const data = await response.json();
        setError(data.error);
        return;
      }
      setError("");
      setSelected(null);
      await loadPosts();
    } catch (err) {
      setError("Could not reach the server.");
    }
  }

  async function handleAddReply(event) {
    event.preventDefault();

    try {
      const response = await fetch(API_BASE + "/posts/" + selected.id + "/replies", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyBody }),
      });
      if (response.status === 401) {
        setUser(null);
        setMessage("Please log in again");
        return;
      }
      if (!response.ok) {
        const data = await response.json();
        setError(data.error);
        return;
      }
      setError("");
      setReplyBody("");
      await openPost(selected.id);
      await loadPosts();
    } catch (err) {
      setError("Could not reach the server.");
    }
  }

  async function handleDeleteReply(reply) {
    try {
      const response = await fetch(API_BASE + "/replies/" + reply.id, {
        method: "DELETE",
        credentials: "include",
      });
      if (response.status === 401) {
        setUser(null);
        setMessage("Please log in again");
        return;
      }
      if (!response.ok) {
        const data = await response.json();
        setError(data.error);
        return;
      }
      setError("");
      await openPost(selected.id);
      await loadPosts();
    } catch (err) {
      setError("Could not reach the server.");
    }
  }

  async function handleLogout() {
    await fetch(API_BASE + "/logout", { method: "POST", credentials: "include" });
    setUser(null);
    setMessage("");
    setCreating(false);
  }

  return (
    <div className="app">
      <h1>Hoops Hot Takes</h1>

      {user ? (
        <p>
          Hi, {user.username}! <button onClick={handleLogout}>Log out</button>
        </p>
      ) : (
        <LoginForm onLogin={setUser} />
      )}
      {!user && message && <p className="error">{message}</p>}

      {error && <p className="error">{error}</p>}

      {selected ? (
        <div className="post-detail">
          <button onClick={() => setSelected(null)}>Back to all posts</button>
          <h2>{selected.title}</h2>
          <div className="meta">
            <span className="topic">{selected.topic}</span> by {selected.User.username} on{" "}
            {new Date(selected.createdAt).toLocaleDateString()}
          </div>
          <p>{selected.body}</p>
          {user && user.id === selected.userId && (
            <button onClick={() => handleDeletePost(selected)}>Delete post</button>
          )}

          <h3>Replies ({selected.Replies.length})</h3>
          <ul>
            {selected.Replies.map((reply) => (
              <li key={reply.id}>
                <div className="info">
                  <strong>{reply.User.username}</strong>
                  <div>{reply.body}</div>
                </div>
                {user && user.id === reply.userId && (
                  <button onClick={() => handleDeleteReply(reply)}>Delete</button>
                )}
              </li>
            ))}
          </ul>

          {user ? (
            <form onSubmit={handleAddReply}>
              <label>
                Your reply
                <input value={replyBody} onChange={(e) => setReplyBody(e.target.value)} />
              </label>
              <button type="submit">Reply</button>
            </form>
          ) : (
            <p>Log in to reply.</p>
          )}
        </div>
      ) : creating && user ? (
        <form onSubmit={handleAddPost}>
          <h2>New post</h2>
          <label>
            Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            Body
            <textarea value={body} onChange={(e) => setBody(e.target.value)} />
          </label>
          <label>
            Topic
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              {topics.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>
          <div className="form-buttons">
            <button type="submit">Post</button>
            <button type="button" onClick={() => setCreating(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <div className="toolbar">
            <label>
              Filter by topic
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="">All</option>
                {topics.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>
            {user ? (
              <button onClick={() => setCreating(true)}>New post</button>
            ) : (
              <span>Log in to post.</span>
            )}
          </div>

          {loading ? (
            <p>Loading...</p>
          ) : (
            <ul>
              {posts.map((post) => (
                <li key={post.id}>
                  <div className="info">
                    <strong>{post.title}</strong>
                    <div className="meta">
                      <span className="topic">{post.topic}</span> by {post.User.username} on{" "}
                      {new Date(post.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <span>{post.Replies.length} replies</span>
                  <button onClick={() => openPost(post.id)}>View</button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

export default App;