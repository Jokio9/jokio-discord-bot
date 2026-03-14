const Database = require("better-sqlite3");

const db = new Database("bot.db");

db.pragma("journal_mode = WAL");

db.exec(`
CREATE TABLE IF NOT EXISTS guild_config (
  guild_id TEXT PRIMARY KEY,
  autorole_id TEXT,
  logs_channel_id TEXT,
  ticket_category_id TEXT,
  ticket_support_role_id TEXT,
  ticket_logs_channel_id TEXT,
  transcript_channel_id TEXT,
  levelup_channel_id TEXT,
  social_channel_youtube_id TEXT,
  social_channel_twitch_id TEXT,
  social_channel_tiktok_id TEXT,
  social_role_youtube_id TEXT,
  social_role_twitch_id TEXT,
  social_role_tiktok_id TEXT
);

CREATE TABLE IF NOT EXISTS tickets (
  channel_id TEXT PRIMARY KEY,
  guild_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  claimed_by TEXT,
  status TEXT DEFAULT 'open',
  created_at INTEGER NOT NULL,
  closed_at INTEGER
);

CREATE TABLE IF NOT EXISTS levels (
  guild_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  xp INTEGER DEFAULT 0,
  level INTEGER DEFAULT 0,
  last_xp_at INTEGER DEFAULT 0,
  PRIMARY KEY (guild_id, user_id)
);

CREATE TABLE IF NOT EXISTS level_rewards (
  guild_id TEXT NOT NULL,
  level INTEGER NOT NULL,
  role_id TEXT NOT NULL,
  PRIMARY KEY (guild_id, level)
);

CREATE TABLE IF NOT EXISTS self_roles (
  guild_id TEXT NOT NULL,
  panel_type TEXT NOT NULL,
  role_id TEXT NOT NULL,
  label TEXT NOT NULL,
  emoji TEXT NOT NULL,
  position INTEGER DEFAULT 0,
  PRIMARY KEY (guild_id, panel_type, role_id)
);

CREATE TABLE IF NOT EXISTS reaction_role_messages (
  message_id TEXT PRIMARY KEY,
  guild_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  panel_type TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS social_links (
  guild_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  emoji TEXT NOT NULL,
  position INTEGER DEFAULT 0,
  PRIMARY KEY (guild_id, platform)
);

CREATE TABLE IF NOT EXISTS social_notifiers (
  guild_id TEXT PRIMARY KEY,
  youtube_channel_id TEXT,
  twitch_username TEXT,
  tiktok_username TEXT,
  last_youtube_url TEXT
);

CREATE TABLE IF NOT EXISTS giveaways (
  message_id TEXT PRIMARY KEY,
  guild_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  prize TEXT NOT NULL,
  winners_count INTEGER NOT NULL,
  ends_at INTEGER NOT NULL,
  ended INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS warns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guild_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  moderator_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
`);

module.exports = db;