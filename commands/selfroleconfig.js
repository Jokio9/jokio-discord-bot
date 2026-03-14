const {
  SlashCommandBuilder,
  PermissionFlagsBits,
} = require("discord.js");

const db = require("../database");
const { okEmbed, infoEmbed, errorEmbed } = require("../utils/embeds");

const PANEL_CHOICES = [
  { name: "Jeux", value: "games" },
  { name: "Notifications", value: "notifications" },
  { name: "Périphériques", value: "devices" },
  { name: "Plateformes", value: "platforms" },
  { name: "Rank Valorant", value: "valorant" },
  { name: "Rank Rocket League", value: "rl" },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName("selfroleconfig")
    .setDescription("Configurer les rôles à réaction")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)

    .addSubcommand((sub) =>
      sub
        .setName("set")
        .setDescription("Ajouter ou modifier un rôle à réaction")
        .addStringOption((o) =>
          o.setName("panel").setDescription("Panel concerné").setRequired(true).addChoices(...PANEL_CHOICES)
        )
        .addStringOption((o) =>
          o.setName("label").setDescription("Texte affiché").setRequired(true)
        )
        .addRoleOption((o) =>
          o.setName("role").setDescription("Rôle lié").setRequired(true)
        )
        .addStringOption((o) =>
          o.setName("emoji").setDescription("Emoji unicode ou custom").setRequired(true)
        )
        .addIntegerOption((o) =>
          o.setName("position").setDescription("Ordre d'affichage").setRequired(false)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Supprimer un rôle à réaction")
        .addRoleOption((o) =>
          o.setName("role").setDescription("Rôle à retirer").setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("list")
        .setDescription("Voir les rôles à réaction configurés")
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    if (sub === "set") {
      const panel = interaction.options.getString("panel");
      const label = interaction.options.getString("label");
      const role = interaction.options.getRole("role");
      const emoji = interaction.options.getString("emoji");
      const position = interaction.options.getInteger("position") ?? 0;

      db.prepare(`
        INSERT INTO self_roles (guild_id, panel_type, role_id, label, emoji, position)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(guild_id, panel_type, role_id)
        DO UPDATE SET
          label = excluded.label,
          emoji = excluded.emoji,
          position = excluded.position
      `).run(guildId, panel, role.id, label, emoji, position);

      return interaction.reply({
        embeds: [
          okEmbed(
            "✅ Rôle à réaction ajouté",
            `**Panel :** ${panel}\n**Label :** ${label}\n**Rôle :** ${role}\n**Emoji :** ${emoji}\n**Position :** ${position}`
          ),
        ],
        flags: 64,
      });
    }

    if (sub === "remove") {
      const role = interaction.options.getRole("role");

      const result = db.prepare(`
        DELETE FROM self_roles
        WHERE guild_id = ? AND role_id = ?
      `).run(guildId, role.id);

      if (!result.changes) {
        return interaction.reply({
          embeds: [errorEmbed("❌ Introuvable", "Ce rôle n'est pas configuré.")],
          flags: 64,
        });
      }

      return interaction.reply({
        embeds: [okEmbed("✅ Rôle retiré", `Le rôle ${role} a été retiré des panels.`)],
        flags: 64,
      });
    }

    if (sub === "list") {
      const rows = db.prepare(`
        SELECT panel_type, role_id, label, emoji, position
        FROM self_roles
        WHERE guild_id = ?
        ORDER BY panel_type ASC, position ASC, label ASC
      `).all(guildId);

      if (!rows.length) {
        return interaction.reply({
          embeds: [infoEmbed("🎭 Rôles à réaction", "Aucun rôle configuré.")],
          flags: 64,
        });
      }

      const text = rows
        .map((r) => `**${r.panel_type}** — [${r.position}] ${r.emoji} ${r.label} → <@&${r.role_id}>`)
        .join("\n");

      return interaction.reply({
        embeds: [infoEmbed("🎭 Rôles à réaction", text)],
        flags: 64,
      });
    }
  },
};