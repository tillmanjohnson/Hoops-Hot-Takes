import { Sequelize, DataTypes } from "sequelize";

export const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: process.env.DB_PATH || "forum.db",
  logging: false,
});

export const User = sequelize.define("User", {
  username: { type: DataTypes.STRING, allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING, allowNull: false },
}, {
  tableName: "users",
  timestamps: false,
});

export const Post = sequelize.define("Post", {
  title: {
    type: DataTypes.STRING, allowNull: false,
  },
  body: {
    type: DataTypes.TEXT, allowNull: false,
  },
  topic: {
    type: DataTypes.STRING, allowNull: false, defaultValue: "General",
  },
}, {
  tableName: "posts",
  timestamps: true,
});

export const Reply = sequelize.define("Reply", {
  body: {
    type: DataTypes.TEXT, allowNull: false,
  },
}, {
  tableName: "replies",
  timestamps: true,
});

User.hasMany(Post, { foreignKey: "userId" });
Post.belongsTo(User, { foreignKey: "userId" });

User.hasMany(Reply, { foreignKey: "userId" });
Reply.belongsTo(User, { foreignKey: "userId" });

Post.hasMany(Reply, { foreignKey: "postId", onDelete: "CASCADE" });
Reply.belongsTo(Post, { foreignKey: "postId" });