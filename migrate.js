const db = require("./database");

const migrations = [
  `ALTER TABLE self_roles ADD COLUMN position INTEGER DEFAULT 0`,
  `ALTER TABLE guild_config ADD COLUMN social_channel_youtube_id TEXT`,
  `ALTER TABLE guild_config ADD COLUMN social_channel_twitch_id TEXT`,
  `ALTER TABLE guild_config ADD COLUMN social_channel_tiktok_id TEXT`,
  `ALTER TABLE guild_config ADD COLUMN social_role_youtube_id TEXT`,
  `ALTER TABLE guild_config ADD COLUMN social_role_twitch_id TEXT`,
  `ALTER TABLE guild_config ADD COLUMN social_role_tiktok_id TEXT`,
];

for (const sql of migrations) {
  try {
    db.prepare(sql).run();
    console.log("Migration appliquée :", sql);
  } catch (err) {
    console.log("Migration ignorée :", err.message);
  }
}

console.log("Migrations terminées.");