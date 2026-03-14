const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const db = require("../database");
const { okEmbed, infoEmbed, errorEmbed } = require("../utils/embeds");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("warn")
    .setDescription("Gérer les avertissements")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)

    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Ajouter un avertissement")
        .addUserOption((o) =>
          o.setName("membre").setDescription("Membre").setRequired(true)
        )
        .addStringOption((o) =>
          o.setName("raison").setDescription("Raison").setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("list")
        .setDescription("Voir les avertissements")
        .addUserOption((o) =>
          o.setName("membre").setDescription("Membre").setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Supprimer un avertissement")
        .addIntegerOption((o) =>
          o.setName("id").setDescription("ID du warn").setRequired(true)
        )
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === "add") {
      const user = interaction.options.getUser("membre");
      const reason = interaction.options.getString("raison");

      db.prepare(`
        INSERT INTO warns (guild_id, user_id, moderator_id, reason, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(interaction.guild.id, user.id, interaction.user.id, reason, Date.now());

      return interaction.reply({
        embeds: [okEmbed("✅ Warn ajouté", `${user.tag} a reçu un avertissement.\n**Raison :** ${reason}`)],
        flags: 64,
      });
    }

    if (sub === "list") {
      const user = interaction.options.getUser("membre");

      const warns = db.prepare(`
        SELECT * FROM warns
        WHERE guild_id = ? AND user_id = ?
        ORDER BY created_at DESC
      `).all(interaction.guild.id, user.id);

      if (!warns.length) {
        return interaction.reply({
          embeds: [infoEmbed("ℹ️ Avertissements", `${user.tag} n'a aucun avertissement.`)],
          flags: 64,
        });
      }

      const text = warns
        .map((w) => `**#${w.id}** — ${w.reason} — <t:${Math.floor(w.created_at / 1000)}:R>`)
        .join("\n");

      return interaction.reply({
        embeds: [infoEmbed(`⚠️ Warns de ${user.tag}`, text)],
        flags: 64,
      });
    }

    if (sub === "remove") {
      const id = interaction.options.getInteger("id");

      const warn = db.prepare(`
        SELECT * FROM warns
        WHERE id = ? AND guild_id = ?
      `).get(id, interaction.guild.id);

      if (!warn) {
        return interaction.reply({
          embeds: [errorEmbed("❌ Introuvable", "Aucun warn trouvé avec cet ID.")],
          flags: 64,
        });
      }

      db.prepare(`
        DELETE FROM warns
        WHERE id = ?
      `).run(id);

      return interaction.reply({
        embeds: [okEmbed("✅ Warn supprimé", `Le warn **#${id}** a été supprimé.`)],
        flags: 64,
      });
    }
  },
};