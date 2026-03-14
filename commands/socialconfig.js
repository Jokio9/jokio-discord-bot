const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
} = require("discord.js");

const db = require("../database");
const { getGuildConfig, setGuildConfigValue } = require("../utils/configManager");
const { okEmbed, infoEmbed, errorEmbed } = require("../utils/embeds");

const SOCIAL_CHOICES = [
  { name: "Twitch", value: "twitch" },
  { name: "YouTube", value: "youtube" },
  { name: "TikTok", value: "tiktok" },
  { name: "Twitter / X", value: "twitter" },
  { name: "Instagram", value: "instagram" },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("socialconfig")
    .setDescription("Configurer les réseaux sociaux et notifications")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)

    .addSubcommand((sub) =>
      sub
        .setName("channel-youtube")
        .setDescription("Définir le salon des notifs YouTube")
        .addChannelOption((o) =>
          o.setName("channel").setDescription("Salon YouTube").addChannelTypes(ChannelType.GuildText).setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("channel-twitch")
        .setDescription("Définir le salon des notifs Twitch")
        .addChannelOption((o) =>
          o.setName("channel").setDescription("Salon Twitch").addChannelTypes(ChannelType.GuildText).setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("channel-tiktok")
        .setDescription("Définir le salon des notifs TikTok")
        .addChannelOption((o) =>
          o.setName("channel").setDescription("Salon TikTok").addChannelTypes(ChannelType.GuildText).setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("role-youtube")
        .setDescription("Définir le rôle ping YouTube")
        .addRoleOption((o) =>
          o.setName("role").setDescription("Rôle YouTube").setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("role-twitch")
        .setDescription("Définir le rôle ping Twitch")
        .addRoleOption((o) =>
          o.setName("role").setDescription("Rôle Twitch").setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("role-tiktok")
        .setDescription("Définir le rôle ping TikTok")
        .addRoleOption((o) =>
          o.setName("role").setDescription("Rôle TikTok").setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("link-set")
        .setDescription("Ajouter ou modifier un lien réseau")
        .addStringOption((o) =>
          o.setName("platform").setDescription("Réseau").setRequired(true).addChoices(...SOCIAL_CHOICES)
        )
        .addStringOption((o) =>
          o.setName("label").setDescription("Pseudo affiché").setRequired(true)
        )
        .addStringOption((o) =>
          o.setName("url").setDescription("Lien complet").setRequired(true)
        )
        .addStringOption((o) =>
          o.setName("emoji").setDescription("Emoji du réseau").setRequired(true)
        )
        .addIntegerOption((o) =>
          o.setName("position").setDescription("Ordre d'affichage").setRequired(false)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("link-remove")
        .setDescription("Supprimer un lien réseau")
        .addStringOption((o) =>
          o.setName("platform").setDescription("Réseau").setRequired(true).addChoices(...SOCIAL_CHOICES)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("link-list")
        .setDescription("Voir les liens réseaux")
    )

    .addSubcommand((sub) =>
      sub
        .setName("notifier-youtube")
        .setDescription("Configurer l'auto-notif YouTube")
        .addStringOption((o) =>
          o.setName("channel_id").setDescription("Channel ID YouTube").setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("notifier-twitch")
        .setDescription("Configurer le pseudo Twitch")
        .addStringOption((o) =>
          o.setName("username").setDescription("Pseudo Twitch").setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("notifier-tiktok")
        .setDescription("Configurer le pseudo TikTok")
        .addStringOption((o) =>
          o.setName("username").setDescription("Pseudo TikTok").setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("view")
        .setDescription("Voir la configuration sociale")
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    if (sub === "channel-youtube") {
      const channel = interaction.options.getChannel("channel");
      setGuildConfigValue(guildId, "social_channel_youtube_id", channel.id);

      return interaction.reply({
        embeds: [okEmbed("✅ Salon YouTube défini", `Le salon YouTube est maintenant ${channel}.`)],
        flags: 64,
      });
    }

    if (sub === "channel-twitch") {
      const channel = interaction.options.getChannel("channel");
      setGuildConfigValue(guildId, "social_channel_twitch_id", channel.id);

      return interaction.reply({
        embeds: [okEmbed("✅ Salon Twitch défini", `Le salon Twitch est maintenant ${channel}.`)],
        flags: 64,
      });
    }

    if (sub === "channel-tiktok") {
      const channel = interaction.options.getChannel("channel");
      setGuildConfigValue(guildId, "social_channel_tiktok_id", channel.id);

      return interaction.reply({
        embeds: [okEmbed("✅ Salon TikTok défini", `Le salon TikTok est maintenant ${channel}.`)],
        flags: 64,
      });
    }

    if (sub === "role-youtube") {
      const role = interaction.options.getRole("role");
      setGuildConfigValue(guildId, "social_role_youtube_id", role.id);

      return interaction.reply({
        embeds: [okEmbed("✅ Rôle YouTube défini", `Le rôle YouTube est maintenant ${role}.`)],
        flags: 64,
      });
    }

    if (sub === "role-twitch") {
      const role = interaction.options.getRole("role");
      setGuildConfigValue(guildId, "social_role_twitch_id", role.id);

      return interaction.reply({
        embeds: [okEmbed("✅ Rôle Twitch défini", `Le rôle Twitch est maintenant ${role}.`)],
        flags: 64,
      });
    }

    if (sub === "role-tiktok") {
      const role = interaction.options.getRole("role");
      setGuildConfigValue(guildId, "social_role_tiktok_id", role.id);

      return interaction.reply({
        embeds: [okEmbed("✅ Rôle TikTok défini", `Le rôle TikTok est maintenant ${role}.`)],
        flags: 64,
      });
    }

    if (sub === "link-set") {
      const platform = interaction.options.getString("platform");
      const label = interaction.options.getString("label");
      const url = interaction.options.getString("url");
      const emoji = interaction.options.getString("emoji");
      const position = interaction.options.getInteger("position") ?? 0;

      db.prepare(`
        INSERT INTO social_links (guild_id, platform, label, url, emoji, position)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(guild_id, platform)
        DO UPDATE SET
          label = excluded.label,
          url = excluded.url,
          emoji = excluded.emoji,
          position = excluded.position
      `).run(guildId, platform, label, url, emoji, position);

      return interaction.reply({
        embeds: [
          okEmbed(
            "✅ Lien social enregistré",
            `**Réseau :** ${platform}\n**Pseudo :** ${label}\n**Lien :** ${url}\n**Emoji :** ${emoji}\n**Position :** ${position}`
          ),
        ],
        flags: 64,
      });
    }

    if (sub === "link-remove") {
      const platform = interaction.options.getString("platform");

      const result = db.prepare(`
        DELETE FROM social_links
        WHERE guild_id = ? AND platform = ?
      `).run(guildId, platform);

      if (!result.changes) {
        return interaction.reply({
          embeds: [errorEmbed("❌ Introuvable", "Ce lien social n'existe pas.")],
          flags: 64,
        });
      }

      return interaction.reply({
        embeds: [okEmbed("✅ Lien supprimé", `Le lien **${platform}** a été supprimé.`)],
        flags: 64,
      });
    }

    if (sub === "link-list") {
      const rows = db.prepare(`
        SELECT *
        FROM social_links
        WHERE guild_id = ?
        ORDER BY position ASC, platform ASC
      `).all(guildId);

      if (!rows.length) {
        return interaction.reply({
          embeds: [infoEmbed("🌐 Réseaux sociaux", "Aucun lien configuré.")],
          flags: 64,
        });
      }

      const text = rows
        .map((r) => `[${r.position}] ${r.emoji} **${r.platform}** → ${r.label}`)
        .join("\n");

      return interaction.reply({
        embeds: [infoEmbed("🌐 Réseaux sociaux", text)],
        flags: 64,
      });
    }

    if (sub === "notifier-youtube") {
      const channelId = interaction.options.getString("channel_id");

      db.prepare(`
        INSERT INTO social_notifiers (guild_id, youtube_channel_id)
        VALUES (?, ?)
        ON CONFLICT(guild_id)
        DO UPDATE SET youtube_channel_id = excluded.youtube_channel_id
      `).run(guildId, channelId);

      return interaction.reply({
        embeds: [okEmbed("✅ YouTube configuré", `Le channel ID YouTube est maintenant \`${channelId}\`.`)],
        flags: 64,
      });
    }

    if (sub === "notifier-twitch") {
      const username = interaction.options.getString("username");

      db.prepare(`
        INSERT INTO social_notifiers (guild_id, twitch_username)
        VALUES (?, ?)
        ON CONFLICT(guild_id)
        DO UPDATE SET twitch_username = excluded.twitch_username
      `).run(guildId, username);

      return interaction.reply({
        embeds: [okEmbed("✅ Twitch configuré", `Le pseudo Twitch est maintenant **${username}**.`)],
        flags: 64,
      });
    }

    if (sub === "notifier-tiktok") {
      const username = interaction.options.getString("username");

      db.prepare(`
        INSERT INTO social_notifiers (guild_id, tiktok_username)
        VALUES (?, ?)
        ON CONFLICT(guild_id)
        DO UPDATE SET tiktok_username = excluded.tiktok_username
      `).run(guildId, username);

      return interaction.reply({
        embeds: [okEmbed("✅ TikTok configuré", `Le pseudo TikTok est maintenant **${username}**.`)],
        flags: 64,
      });
    }

    if (sub === "view") {
      const config = getGuildConfig(guildId);
      const notifier = db.prepare(`
        SELECT * FROM social_notifiers
        WHERE guild_id = ?
      `).get(guildId);

      const text = [
        `**Salon YouTube :** ${config.social_channel_youtube_id ? `<#${config.social_channel_youtube_id}>` : "non défini"}`,
        `**Salon Twitch :** ${config.social_channel_twitch_id ? `<#${config.social_channel_twitch_id}>` : "non défini"}`,
        `**Salon TikTok :** ${config.social_channel_tiktok_id ? `<#${config.social_channel_tiktok_id}>` : "non défini"}`,
        `**Rôle YouTube :** ${config.social_role_youtube_id ? `<@&${config.social_role_youtube_id}>` : "non défini"}`,
        `**Rôle Twitch :** ${config.social_role_twitch_id ? `<@&${config.social_role_twitch_id}>` : "non défini"}`,
        `**Rôle TikTok :** ${config.social_role_tiktok_id ? `<@&${config.social_role_tiktok_id}>` : "non défini"}`,
        `**YouTube ID :** ${notifier?.youtube_channel_id || "non défini"}`,
        `**Twitch :** ${notifier?.twitch_username || "non défini"}`,
        `**TikTok :** ${notifier?.tiktok_username || "non défini"}`,
      ].join("\n");

      return interaction.reply({
        embeds: [infoEmbed("🌐 Configuration sociale", text)],
        flags: 64,
      });
    }
  },
};