const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
} = require("discord.js");

const { getGuildConfig } = require("../utils/configManager");
const { okEmbed, errorEmbed } = require("../utils/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("socialpost")
    .setDescription("Envoyer une notif de post manuellement")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) =>
      o
        .setName("platform")
        .setDescription("Plateforme")
        .setRequired(true)
        .addChoices(
          { name: "YouTube", value: "youtube" },
          { name: "Twitch", value: "twitch" },
          { name: "TikTok", value: "tiktok" }
        )
    )
    .addStringOption((o) =>
      o.setName("titre").setDescription("Titre").setRequired(true)
    )
    .addStringOption((o) =>
      o.setName("url").setDescription("Lien").setRequired(true)
    )
    .addStringOption((o) =>
      o.setName("image").setDescription("URL image").setRequired(false)
    ),

  async execute(interaction) {
    const platform = interaction.options.getString("platform");
    const title = interaction.options.getString("titre");
    const url = interaction.options.getString("url");
    const image = interaction.options.getString("image");

    const config = getGuildConfig(interaction.guild.id);

    const channelMap = {
      youtube: config.social_channel_youtube_id,
      twitch: config.social_channel_twitch_id,
      tiktok: config.social_channel_tiktok_id,
    };

    const roleMap = {
      youtube: config.social_role_youtube_id,
      twitch: config.social_role_twitch_id,
      tiktok: config.social_role_tiktok_id,
    };

    const meta = {
      youtube: {
        name: "YouTube",
        color: 0xff0000,
        icon: "https://cdn-icons-png.flaticon.com/512/1384/1384060.png",
        button: "Voir la vidéo",
      },
      twitch: {
        name: "Twitch",
        color: 0x9146ff,
        icon: "https://cdn-icons-png.flaticon.com/512/5968/5968819.png",
        button: "Voir le live",
      },
      tiktok: {
        name: "TikTok",
        color: 0x111111,
        icon: "https://cdn-icons-png.flaticon.com/512/3046/3046121.png",
        button: "Voir le post",
      },
    };

    const channelId = channelMap[platform];
    const roleId = roleMap[platform];
    const data = meta[platform];

    if (!channelId) {
      return interaction.reply({
        embeds: [errorEmbed("❌ Salon non défini", `Configure d'abord le salon ${platform}.`)],
        flags: 64,
      });
    }

    const channel = interaction.guild.channels.cache.get(channelId);
    if (!channel) {
      return interaction.reply({
        embeds: [errorEmbed("❌ Salon introuvable", `Le salon ${platform} configuré est introuvable.`)],
        flags: 64,
      });
    }

    const embed = new EmbedBuilder()
      .setColor(data.color)
      .setAuthor({
        name: `Nouveau contenu ${data.name}`,
        iconURL: data.icon,
        url,
      })
      .setTitle(title)
      .setURL(url)
      .setDescription(`Un nouveau contenu vient d’être publié sur **${data.name}**.`)
      .setThumbnail(data.icon)
      .setTimestamp();

    if (image) embed.setImage(image);

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel(data.button)
        .setStyle(ButtonStyle.Link)
        .setURL(url)
    );

    await channel.send({
      content: roleId ? `<@&${roleId}>` : undefined,
      embeds: [embed],
      components: [row],
      allowedMentions: {
        roles: roleId ? [roleId] : [],
      },
    });

    return interaction.reply({
      embeds: [okEmbed("✅ Notification envoyée", `La notif ${data.name} a été envoyée.`)],
      flags: 64,
    });
  },
};