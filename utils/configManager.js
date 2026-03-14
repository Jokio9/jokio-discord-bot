const db = require("../database");

function ensureGuildConfig(guildId) {
  db.prepare(`
    INSERT OR IGNORE INTO guild_config (guild_id)
    VALUES (?)
  `).run(guildId);
}

function getGuildConfig(guildId) {
  ensureGuildConfig(guildId);

  return db.prepare(`
    SELECT * FROM guild_config
    WHERE guild_id = ?
  `).get(guildId);
}

function setGuildConfigValue(guildId, key, value) {
  ensureGuildConfig(guildId);

  const allowedKeys = [
    "autorole_id",
    "logs_channel_id",
    "ticket_category_id",
    "ticket_support_role_id",
    "ticket_logs_channel_id",
    "transcript_channel_id",
    "levelup_channel_id",
    "social_channel_youtube_id",
    "social_channel_twitch_id",
    "social_channel_tiktok_id",
    "social_role_youtube_id",
    "social_role_twitch_id",
    "social_role_tiktok_id",
  ];

  if (!allowedKeys.includes(key)) {
    throw new Error(`Clé de config invalide : ${key}`);
  }

  db.prepare(`
    UPDATE guild_config
    SET ${key} = ?
    WHERE guild_id = ?
  `).run(value, guildId);
}

module.exports = {
  ensureGuildConfig,
  getGuildConfig,
  setGuildConfigValue,
};