const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { okEmbed, errorEmbed } = require("../utils/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("mod")
    .setDescription("Commandes de modération")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)

    .addSubcommand((sub) =>
      sub
        .setName("clear")
        .setDescription("Supprimer des messages")
        .addIntegerOption((o) =>
          o.setName("nombre").setDescription("Nombre de messages").setRequired(true).setMinValue(1).setMaxValue(100)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("kick")
        .setDescription("Expulser un membre")
        .addUserOption((o) =>
          o.setName("membre").setDescription("Membre").setRequired(true)
        )
        .addStringOption((o) =>
          o.setName("raison").setDescription("Raison").setRequired(false)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("ban")
        .setDescription("Bannir un membre")
        .addUserOption((o) =>
          o.setName("membre").setDescription("Membre").setRequired(true)
        )
        .addStringOption((o) =>
          o.setName("raison").setDescription("Raison").setRequired(false)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("timeout")
        .setDescription("Mettre un membre en timeout")
        .addUserOption((o) =>
          o.setName("membre").setDescription("Membre").setRequired(true)
        )
        .addIntegerOption((o) =>
          o.setName("minutes").setDescription("Durée en minutes").setRequired(true).setMinValue(1)
        )
        .addStringOption((o) =>
          o.setName("raison").setDescription("Raison").setRequired(false)
        )
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === "clear") {
      const amount = interaction.options.getInteger("nombre");
      await interaction.channel.bulkDelete(amount, true);

      return interaction.reply({
        embeds: [okEmbed("✅ Messages supprimés", `${amount} message(s) supprimé(s).`)],
        flags: 64,
      });
    }

    if (sub === "kick") {
      const member = interaction.options.getMember("membre");
      const reason = interaction.options.getString("raison") || "Aucune raison";

      if (!member) {
        return interaction.reply({
          embeds: [errorEmbed("❌ Introuvable", "Membre introuvable.")],
          flags: 64,
        });
      }

      await member.kick(reason);

      return interaction.reply({
        embeds: [okEmbed("✅ Membre expulsé", `${member.user.tag} a été expulsé.\n**Raison :** ${reason}`)],
        flags: 64,
      });
    }

    if (sub === "ban") {
      const user = interaction.options.getUser("membre");
      const reason = interaction.options.getString("raison") || "Aucune raison";

      await interaction.guild.members.ban(user.id, { reason });

      return interaction.reply({
        embeds: [okEmbed("✅ Membre banni", `${user.tag} a été banni.\n**Raison :** ${reason}`)],
        flags: 64,
      });
    }

    if (sub === "timeout") {
      const member = interaction.options.getMember("membre");
      const minutes = interaction.options.getInteger("minutes");
      const reason = interaction.options.getString("raison") || "Aucune raison";

      if (!member) {
        return interaction.reply({
          embeds: [errorEmbed("❌ Introuvable", "Membre introuvable.")],
          flags: 64,
        });
      }

      await member.timeout(minutes * 60 * 1000, reason);

      return interaction.reply({
        embeds: [okEmbed("✅ Timeout appliqué", `${member.user.tag} a été timeout ${minutes} minute(s).\n**Raison :** ${reason}`)],
        flags: 64,
      });
    }
  },
};