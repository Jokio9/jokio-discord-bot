const { SlashCommandBuilder } = require("discord.js");
const db = require("../database");
const { infoEmbed } = require("../utils/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("Voir le classement des niveaux"),

  async execute(interaction) {
    const rows = db.prepare(`
      SELECT * FROM levels
      WHERE guild_id = ?
      ORDER BY level DESC, xp DESC
      LIMIT 10
    `).all(interaction.guild.id);

    if (!rows.length) {
      return interaction.reply({
        embeds: [infoEmbed("🏆 Leaderboard", "Aucune donnée pour le moment.")],
      });
    }

    const text = rows
      .map((r, i) => `${i + 1}. <@${r.user_id}> — niveau **${r.level}** (**${r.xp} xp**)`)
      .join("\n");

    return interaction.reply({
      embeds: [infoEmbed("🏆 Leaderboard", text)],
    });
  },
};