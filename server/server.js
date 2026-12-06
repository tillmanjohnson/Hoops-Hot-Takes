import "dotenv/config";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import cookieParser from "cookie-parser";
import {requireAuth} from "./auth.js";
import express from "express";
import cors from "cors";
import { sequelize, Post, Reply, User } from "./db.js";
import { validatePost, validateReply, TOPICS } from "./validate.js";

const app = express();

await sequelize.sync();

app.use(cors({origin: process.env.CLIENT_ORIGIN || "http://localhost:5173", credentials: true}));
app.use(express.json());
app.use(cookieParser());
app.use(express.static("../client/dist"));

app.get("/api/topics", (req, res) => {
  res.json(TOPICS);
});

app.get("/api/posts", async (req, res) => {
  const where = {};
  if (req.query.topic) {
    where.topic = req.query.topic;
  }
  const posts = await Post.findAll({
    where,
    include: [
      { model: User, attributes: ["id", "username"] },
      { model: Reply, attributes: ["id"] },
    ],
    order: [["createdAt", "DESC"]],
  });
  res.json(posts);
});

app.get("/api/posts/:id", async (req, res) => {
  const post = await Post.findByPk(req.params.id, {
    include: [
      { model: User, attributes: ["id", "username"] },
      { model: Reply, include: [{ model: User, attributes: ["id", "username"] }] },
    ],
    order: [[Reply, "createdAt", "ASC"]],
  });
  if (!post) {
    return res.status(404).json({error: "Post not found"});
  }
  res.json(post);
});

app.post("/api/posts", requireAuth, async (req, res) => {
  const error = validatePost(req.body);
  if (error) {
    return res.status(400).json({ error });
  }
  const post = await Post.create({
    title: req.body.title.trim(),
    body: req.body.body.trim(),
    topic: req.body.topic,
    userId: req.user.id,
  });
  res.status(201).json(post);
});

app.delete("/api/posts/:id", requireAuth, async (req, res) => {
  const post = await Post.findByPk(req.params.id);
  if (!post) {
    return res.status(404).json({error: "Post not found"});
  }
  if (post.userId !== req.user.id) {
    return res.status(403).json({error: "You can only delete your own posts"});
  }
  await post.destroy();
  res.json(post);
});

app.post("/api/posts/:id/replies", requireAuth, async (req, res) => {
  const error = validateReply(req.body);
  if (error) {
    return res.status(400).json({ error });
  }
  const post = await Post.findByPk(req.params.id);
  if (!post) {
    return res.status(404).json({error: "Post not found"});
  }
  const reply = await Reply.create({
    body: req.body.body.trim(),
    postId: post.id,
    userId: req.user.id,
  });
  res.status(201).json(reply);
});

app.delete("/api/replies/:id", requireAuth, async (req, res) => {
  const reply = await Reply.findByPk(req.params.id);
  if (!reply) {
    return res.status(404).json({error: "Reply not found"});
  }
  if (reply.userId !== req.user.id) {
    return res.status(403).json({error: "You can only delete your own replies"});
  }
  await reply.destroy();
  res.json(reply);
});

app.post("/api/register", async (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== "string" || username.trim() === "" ||
      typeof password !== "string" || password.length < 8) {
    return res.status(400).json({error: "Username and 8+ character password required"});
  }
  if (await User.findOne({where: { username }})) {
    return res.status(409).json({error: "That username is taken"});
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({username, passwordHash});
  res.status(201).json({id: user.id, username: user.username});
});

app.post("/api/login", async (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== "string" || typeof password !== "string") {
    return res.status(400).json({error: "Username and password required"});
  }
  const user = await User.findOne({where: {username}});
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({error: "Wrong username or password"});
  }
  const token = jwt.sign({id: user.id, username: user.username},
    process.env.JWT_SECRET, {expiresIn: "1h"});
  res.cookie("token", token, {httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 1000});
  res.json({id: user.id, username: user.username});
});

app.post("/api/logout", (req, res) => {
  res.clearCookie("token");
  res.json({message: "Logged out"});
});

app.get("/api/me", requireAuth, (req, res) => {
  res.json({id: req.user.id, username: req.user.username});
});

app.listen(process.env.PORT || 3000, (err) => {
  if (err) {
    console.log("Could not start:", err.message);
    return;
  }
  console.log("Forum API running at http://localhost:3000/api/posts");
});