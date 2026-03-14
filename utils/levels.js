const db = require("../database");

const LEVEL_COOLDOWN_MS = 60_000;

function xpNeeded(level) {
  return 100 + level * 50;
}

function ensureUserLevelRow(guildId, userId) {
  db.prepare(`
    INSERT OR IGNORE INTO levels (guild_id, user_id, xp, level, last_xp_at)
    VALUES (?, ?, 0, 0, 0)
  `).run(guildId, userId);
}

function getUserLevel(guildId, userId) {
  ensureUserLevelRow(guildId, userId);
  return db.prepare(`
    SELECT * FROM levels
    WHERE guild_id = ? AND user_id = ?
  `).get(guildId, userId);
}

function addXp(guildId, userId, amount) {
  ensureUserLevelRow(guildId, userId);
  const row = getUserLevel(guildId, userId);

  if (Date.now() - row.last_xp_at < LEVEL_COOLDOWN_MS) {
    return { leveledUp: false, row };
  }

  let xp = row.xp + amount;
  let level = row.level;
  let leveledUp = false;
  const oldLevel = row.level;

  while (xp >= xpNeeded(level)) {
    xp -= xpNeeded(level);
    level++;
    leveledUp = true;
  }

  db.prepare(`
    UPDATE levels
    SET xp = ?, level = ?, last_xp_at = ?
    WHERE guild_id = ? AND user_id = ?
  `).run(xp, level, Date.now(), guildId, userId);

  return {
    leveledUp,
    oldLevel,
    newLevel: level,
    row: { guild_id: guildId, user_id: userId, xp, level, last_xp_at: Date.now() },
  };
}

function getLevelReward(guildId, level) {
  return db.prepare(`
    SELECT * FROM level_rewards
    WHERE guild_id = ? AND level = ?
  `).get(guildId, level);
}

function setLevelReward(guildId, level, roleId) {
  db.prepare(`
    INSERT INTO level_rewards (guild_id, level, role_id)
    VALUES (?, ?, ?)
    ON CONFLICT(guild_id, level)
    DO UPDATE SET role_id = excluded.role_id
  `).run(guildId, level, roleId);
}

function removeLevelReward(guildId, level) {
  db.prepare(`
    DELETE FROM level_rewards
    WHERE guild_id = ? AND level = ?
  `).run(guildId, level);
}

function listLevelRewards(guildId) {
  return db.prepare(`
    SELECT * FROM level_rewards
    WHERE guild_id = ?
    ORDER BY level ASC
  `).all(guildId);
}

module.exports = {
  xpNeeded,
  getUserLevel,
  addXp,
  getLevelReward,
  setLevelReward,
  removeLevelReward,
  listLevelRewards,
};