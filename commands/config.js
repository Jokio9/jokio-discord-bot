const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
} = require("discord.js");

const { getGuildConfig, setGuildConfigValue } = require("../utils/configManager");
const { okEmbed, infoEmbed } = require("../utils/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("config")
    .setDescription("Configuration générale du bot")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)

    .addSubcommand((sub) =>
      sub
        .setName("autorole")
        .setDescription("Définir le rôle automatique")
        .addRoleOption((o) =>
          o.setName("role").setDescription("Rôle à donner").setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("logs")
        .setDescription("Définir le salon de logs général")
        .addChannelOption((o) =>
          o
            .setName("channel")
            .setDescription("Salon de logs")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("ticket-category")
        .setDescription("Définir la catégorie tickets")
        .addChannelOption((o) =>
          o
            .setName("category")
            .setDescription("Catégorie tickets")
            .addChannelTypes(ChannelType.GuildCategory)
            .setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("ticket-support-role")
        .setDescription("Définir le rôle support ticket")
        .addRoleOption((o) =>
          o.setName("role").setDescription("Rôle support").setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("ticket-logs")
        .setDescription("Définir le salon logs ticket")
        .addChannelOption((o) =>
          o
            .setName("channel")
            .setDescription("Salon logs ticket")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("ticket-transcripts")
        .setDescription("Définir le salon des transcripts")
        .addChannelOption((o) =>
          o
            .setName("channel")
            .setDescription("Salon transcripts")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("levels-channel")
        .setDescription("Définir le salon des messages de niveaux")
        .addChannelOption((o) =>
          o
            .setName("channel")
            .setDescription("Salon levels")
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("view")
        .setDescription("Voir la configuration générale")
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    if (sub === "autorole") {
      const role = interaction.options.getRole("role");
      setGuildConfigValue(guildId, "autorole_id", role.id);

      return interaction.reply({
        embeds: [okEmbed("✅ Autorole défini", `Le rôle automatique est maintenant ${role}.`)],
        flags: 64,
      });
    }

    if (sub === "logs") {
      const channel = interaction.options.getChannel("channel");
      setGuildConfigValue(guildId, "logs_channel_id", channel.id);

      return interaction.reply({
        embeds: [okEmbed("✅ Logs définis", `Le salon de logs général est maintenant ${channel}.`)],
        flags: 64,
      });
    }

    if (sub === "ticket-category") {
      const category = interaction.options.getChannel("category");
      setGuildConfigValue(guildId, "ticket_category_id", category.id);

      return interaction.reply({
        embeds: [okEmbed("✅ Catégorie tickets définie", `La catégorie tickets est maintenant ${category}.`)],
        flags: 64,
      });
    }

    if (sub === "ticket-support-role") {
      const role = interaction.options.getRole("role");
      setGuildConfigValue(guildId, "ticket_support_role_id", role.id);

      return interaction.reply({
        embeds: [okEmbed("✅ Rôle support défini", `Le rôle support ticket est maintenant ${role}.`)],
        flags: 64,
      });
    }

    if (sub === "ticket-logs") {
      const channel = interaction.options.getChannel("channel");
      setGuildConfigValue(guildId, "ticket_logs_channel_id", channel.id);

      return interaction.reply({
        embeds: [okEmbed("✅ Logs ticket définis", `Le salon logs ticket est maintenant ${channel}.`)],
        flags: 64,
      });
    }

    if (sub === "ticket-transcripts") {
      const channel = interaction.options.getChannel("channel");
      setGuildConfigValue(guildId, "transcript_channel_id", channel.id);

      return interaction.reply({
        embeds: [okEmbed("✅ Transcripts définis", `Le salon des transcripts est maintenant ${channel}.`)],
        flags: 64,
      });
    }

    if (sub === "levels-channel") {
      const channel = interaction.options.getChannel("channel");
      setGuildConfigValue(guildId, "levelup_channel_id", channel.id);

      return interaction.reply({
        embeds: [okEmbed("✅ Salon niveaux défini", `Le salon niveaux est maintenant ${channel}.`)],
        flags: 64,
      });
    }

    if (sub === "view") {
      const config = getGuildConfig(guildId);

      const text = [
        `**Autorole :** ${config.autorole_id ? `<@&${config.autorole_id}>` : "non défini"}`,
        `**Logs généraux :** ${config.logs_channel_id ? `<#${config.logs_channel_id}>` : "non défini"}`,
        `**Catégorie tickets :** ${config.ticket_category_id ? `<#${config.ticket_category_id}>` : "non défini"}`,
        `**Rôle support tickets :** ${config.ticket_support_role_id ? `<@&${config.ticket_support_role_id}>` : "non défini"}`,
        `**Logs tickets :** ${config.ticket_logs_channel_id ? `<#${config.ticket_logs_channel_id}>` : "non défini"}`,
        `**Transcripts tickets :** ${config.transcript_channel_id ? `<#${config.transcript_channel_id}>` : "non défini"}`,
        `**Salon niveaux :** ${config.levelup_channel_id ? `<#${config.levelup_channel_id}>` : "non défini"}`,
      ].join("\n");

      return interaction.reply({
        embeds: [infoEmbed("⚙️ Configuration générale", text)],
        flags: 64,
      });
    }
  },
};