const { SlashCommandBuilder } = require("discord.js");
const { getUserLevel, xpNeeded } = require("../utils/levels");
const { infoEmbed } = require("../utils/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("level")
    .setDescription("Voir son niveau ou celui d'un membre")
    .addUserOption((o) =>
      o.setName("membre").setDescription("Membre à consulter").setRequired(false)
    ),

  async execute(interaction) {
    const user = interaction.options.getUser("membre") || interaction.user;
    const row = getUserLevel(interaction.guild.id, user.id);

    return interaction.reply({
      embeds: [
        infoEmbed(
          "📈 Niveau",
          `**Membre :** ${user}\n**Niveau :** ${row.level}\n**XP :** ${row.xp}/${xpNeeded(row.level)}`
        ),
      ],
    });
  },
};