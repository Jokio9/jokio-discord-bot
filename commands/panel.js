const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} = require("discord.js");

const db = require("../database");
const { infoEmbed, okEmbed, errorEmbed } = require("../utils/embeds");

const PANEL_META = {
  games: {
    title: "🎮 Jeux",
    desc: "Réagis avec l’emoji correspondant pour obtenir ou retirer le rôle.",
  },
  notifications: {
    title: "🔔 Notifications",
    desc: "Réagis avec l’emoji correspondant pour obtenir ou retirer le rôle.",
  },
  devices: {
    title: "🖱️ Périphériques",
    desc: "Réagis avec l’emoji correspondant pour obtenir ou retirer le rôle.",
  },
  platforms: {
    title: "🕹️ Plateformes",
    desc: "Réagis avec l’emoji correspondant pour obtenir ou retirer le rôle.",
  },
  valorant: {
    title: "🔫 RANK VALORANT",
    desc: "Choisis ton rank Valorant en réagissant avec l’emoji correspondant.",
  },
  rl: {
    title: "🚗 RANK ROCKET LEAGUE",
    desc: "Choisis ton rank Rocket League en réagissant avec l’emoji correspondant.",
  },
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName("panel")
    .setDescription("Envoyer un panneau")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)

    .addSubcommand((sub) =>
      sub.setName("tickets").setDescription("Envoyer le panneau de tickets")
    )

    .addSubcommand((sub) =>
      sub
        .setName("reaction-roles")
        .setDescription("Envoyer un panel de rôles")
        .addStringOption((o) =>
          o
            .setName("type")
            .setDescription("Type de panel")
            .setRequired(true)
            .addChoices(
              { name: "Jeux", value: "games" },
              { name: "Notifications", value: "notifications" },
              { name: "Périphériques", value: "devices" },
              { name: "Plateformes", value: "platforms" },
              { name: "Rank Valorant", value: "valorant" },
              { name: "Rank Rocket League", value: "rl" }
            )
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("socials")
        .setDescription("Envoyer le panel des réseaux sociaux")
        .addStringOption((o) =>
          o
            .setName("titre")
            .setDescription("Titre du panel")
            .setRequired(false)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("giveaway")
        .setDescription("Envoyer un panneau giveaway simple")
        .addStringOption((o) =>
          o.setName("titre").setDescription("Titre").setRequired(true)
        )
        .addStringOption((o) =>
          o.setName("description").setDescription("Description").setRequired(true)
        )
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === "tickets") {
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("ticket_create")
          .setLabel("Créer un ticket")
          .setStyle(ButtonStyle.Primary)
      );

      await interaction.channel.send({
        embeds: [
          infoEmbed(
            "🎫 Support",
            "Besoin d'aide ? Clique sur le bouton ci-dessous pour ouvrir un ticket."
          ),
        ],
        components: [row],
      });

      return interaction.reply({
        embeds: [okEmbed("✅ Panneau envoyé", "Le panneau de tickets a été envoyé.")],
        flags: 64,
      });
    }

    if (sub === "reaction-roles") {
      const type = interaction.options.getString("type");

      const rows = db.prepare(`
        SELECT *
        FROM self_roles
        WHERE guild_id = ? AND panel_type = ?
        ORDER BY position ASC, label ASC
      `).all(interaction.guild.id, type);

      if (!rows.length) {
        return interaction.reply({
          embeds: [
            errorEmbed(
              "❌ Aucun rôle configuré",
              "Configure d'abord ce panel avec `/config selfrole-set`."
            ),
          ],
          flags: 64,
        });
      }

      const description = rows
        .map((r) => `${r.emoji} → <@&${r.role_id}>`)
        .join("\n");

      const msg = await interaction.channel.send({
        embeds: [
          infoEmbed(
            PANEL_META[type].title,
            `${PANEL_META[type].desc}\n\n${description}`
          ),
        ],
      });

      for (const row of rows) {
        await msg.react(row.emoji).catch(() => null);
      }

      db.prepare(`
        INSERT INTO reaction_role_messages (message_id, guild_id, channel_id, panel_type)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(message_id)
        DO UPDATE SET
          guild_id = excluded.guild_id,
          channel_id = excluded.channel_id,
          panel_type = excluded.panel_type
      `).run(msg.id, interaction.guild.id, interaction.channel.id, type);

      return interaction.reply({
        embeds: [okEmbed("✅ Panel envoyé", `Le panel **${type}** a été envoyé.`)],
        flags: 64,
      });
    }

    if (sub === "socials") {
      const title =
        interaction.options.getString("titre") ||
        "Voici les différents réseaux sociaux :";

      const rows = db.prepare(`
        SELECT *
        FROM social_links
        WHERE guild_id = ?
        ORDER BY position ASC, platform ASC
      `).all(interaction.guild.id);

      if (!rows.length) {
        return interaction.reply({
          embeds: [
            errorEmbed(
              "❌ Aucun réseau configuré",
              "Ajoute d'abord des réseaux avec `/config social-link-set`."
            ),
          ],
          flags: 64,
        });
      }

      const description = rows
        .map((r) => `${r.emoji} ➜ [${r.label}](${r.url})`)
        .join("\n");

      const embed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle(title)
        .setDescription(description)
        .setTimestamp();

      await interaction.channel.send({ embeds: [embed] });

      return interaction.reply({
        embeds: [okEmbed("✅ Panel envoyé", "Le panel des réseaux sociaux a été envoyé.")],
        flags: 64,
      });
    }

    if (sub === "giveaway") {
      const title = interaction.options.getString("titre");
      const description = interaction.options.getString("description");

      const embed = new EmbedBuilder()
        .setColor(0xf1c40f)
        .setTitle(`🎉 ${title}`)
        .setDescription(description)
        .setTimestamp();

      const msg = await interaction.channel.send({ embeds: [embed] });
      await msg.react("🎉").catch(() => null);

      return interaction.reply({
        embeds: [okEmbed("✅ Panneau envoyé", "Le panneau giveaway a été envoyé avec la réaction 🎉.")],
        flags: 64,
      });
    }
  },
};