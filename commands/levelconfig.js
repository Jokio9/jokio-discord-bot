const {
  SlashCommandBuilder,
  PermissionFlagsBits,
} = require("discord.js");

const { setLevelReward, removeLevelReward, listLevelRewards } = require("../utils/levels");
const { okEmbed, infoEmbed, errorEmbed } = require("../utils/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("levelconfig")
    .setDescription("Configurer les récompenses de niveaux")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)

    .addSubcommand((sub) =>
      sub
        .setName("reward-add")
        .setDescription("Ajouter un rôle récompense à un niveau")
        .addIntegerOption((o) =>
          o.setName("niveau").setDescription("Niveau").setRequired(true).setMinValue(5)
        )
        .addRoleOption((o) =>
          o.setName("role").setDescription("Rôle à donner").setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("reward-remove")
        .setDescription("Supprimer une récompense de niveau")
        .addIntegerOption((o) =>
          o.setName("niveau").setDescription("Niveau").setRequired(true).setMinValue(5)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("reward-list")
        .setDescription("Voir les récompenses de niveaux")
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    if (sub === "reward-add") {
      const level = interaction.options.getInteger("niveau");
      const role = interaction.options.getRole("role");

      if (level % 5 !== 0) {
        return interaction.reply({
          embeds: [errorEmbed("❌ Niveau invalide", "Les récompenses doivent être des multiples de 5.")],
          flags: 64,
        });
      }

      setLevelReward(guildId, level, role.id);

      return interaction.reply({
        embeds: [okEmbed("✅ Récompense ajoutée", `Niveau **${level}** → rôle ${role}`)],
        flags: 64,
      });
    }

    if (sub === "reward-remove") {
      const level = interaction.options.getInteger("niveau");
      removeLevelReward(guildId, level);

      return interaction.reply({
        embeds: [okEmbed("✅ Récompense supprimée", `La récompense du niveau **${level}** a été supprimée.`)],
        flags: 64,
      });
    }

    if (sub === "reward-list") {
      const rewards = listLevelRewards(guildId);

      if (!rewards.length) {
        return interaction.reply({
          embeds: [infoEmbed("🎁 Récompenses de niveaux", "Aucune récompense configurée.")],
          flags: 64,
        });
      }

      const text = rewards.map((r) => `**Niveau ${r.level}** → <@&${r.role_id}>`).join("\n");

      return interaction.reply({
        embeds: [infoEmbed("🎁 Récompenses de niveaux", text)],
        flags: 64,
      });
    }
  },
};