const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
} = require("discord.js");

const { okEmbed, errorEmbed } = require("../utils/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("embed")
    .setDescription("Envoyer un embed personnalisé")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)

    .addSubcommand((sub) =>
      sub
        .setName("send")
        .setDescription("Envoyer un embed")
        .addStringOption((o) =>
          o.setName("titre").setDescription("Titre").setRequired(true)
        )
        .addStringOption((o) =>
          o.setName("description").setDescription("Description").setRequired(true)
        )
        .addStringOption((o) =>
          o.setName("couleur").setDescription("Hexa, ex: #5865F2").setRequired(false)
        )
        .addStringOption((o) =>
          o.setName("image").setDescription("URL image").setRequired(false)
        )
        .addStringOption((o) =>
          o.setName("thumbnail").setDescription("URL miniature").setRequired(false)
        )
        .addStringOption((o) =>
          o.setName("footer").setDescription("Footer").setRequired(false)
        )
        .addStringOption((o) =>
          o.setName("bouton_texte").setDescription("Texte du bouton").setRequired(false)
        )
        .addStringOption((o) =>
          o.setName("bouton_url").setDescription("URL du bouton").setRequired(false)
        )
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub !== "send") return;

    const title = interaction.options.getString("titre");
    const description = interaction.options.getString("description");
    const colorInput = interaction.options.getString("couleur") || "#5865F2";
    const image = interaction.options.getString("image");
    const thumbnail = interaction.options.getString("thumbnail");
    const footer = interaction.options.getString("footer");
    const buttonText = interaction.options.getString("bouton_texte");
    const buttonUrl = interaction.options.getString("bouton_url");

    const color = Number.parseInt(colorInput.replace("#", ""), 16);
    if (Number.isNaN(color)) {
      return interaction.reply({
        embeds: [errorEmbed("❌ Couleur invalide", "Utilise une couleur hex, par exemple `#5865F2`.")],
        flags: 64,
      });
    }

    const embed = new EmbedBuilder()
      .setColor(color)
      .setTitle(title)
      .setDescription(description)
      .setTimestamp();

    if (image) embed.setImage(image);
    if (thumbnail) embed.setThumbnail(thumbnail);
    if (footer) embed.setFooter({ text: footer });

    const payload = { embeds: [embed] };

    if (buttonText && buttonUrl) {
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel(buttonText)
          .setStyle(ButtonStyle.Link)
          .setURL(buttonUrl)
      );
      payload.components = [row];
    }

    await interaction.channel.send(payload);

    return interaction.reply({
      embeds: [okEmbed("✅ Embed envoyé", "L'embed a été envoyé dans ce salon.")],
      flags: 64,
    });
  },
};