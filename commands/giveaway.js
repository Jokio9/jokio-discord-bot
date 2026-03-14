const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const db = require("../database");
const { infoEmbed, okEmbed, errorEmbed } = require("../utils/embeds");

async function pickWinners(message, winnersCount) {
  const reaction =
    message.reactions.cache.get("🎉") ||
    (await message.reactions.fetch("🎉").catch(() => null));

  if (!reaction) return [];

  const users = await reaction.users.fetch();
  const participants = users.filter((u) => !u.bot).map((u) => u.id);

  if (!participants.length) return [];

  const pool = [...participants];
  const winners = [];

  for (let i = 0; i < Math.min(winnersCount, pool.length); i++) {
    const index = Math.floor(Math.random() * pool.length);
    winners.push(pool.splice(index, 1)[0]);
  }

  return winners;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("giveaway")
    .setDescription("Gérer les giveaways")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)

    .addSubcommand((sub) =>
      sub
        .setName("create")
        .setDescription("Créer un giveaway")
        .addStringOption((o) =>
          o.setName("lot").setDescription("Lot à gagner").setRequired(true)
        )
        .addIntegerOption((o) =>
          o.setName("minutes").setDescription("Durée en minutes").setRequired(true).setMinValue(1)
        )
        .addIntegerOption((o) =>
          o.setName("gagnants").setDescription("Nombre de gagnants").setRequired(true).setMinValue(1)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("reroll")
        .setDescription("Reroll un giveaway")
        .addStringOption((o) =>
          o.setName("message_id").setDescription("ID du message giveaway").setRequired(true)
        )
    )

    .addSubcommand((sub) =>
      sub
        .setName("end")
        .setDescription("Terminer un giveaway maintenant")
        .addStringOption((o) =>
          o.setName("message_id").setDescription("ID du message giveaway").setRequired(true)
        )
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === "create") {
      const prize = interaction.options.getString("lot");
      const minutes = interaction.options.getInteger("minutes");
      const winnersCount = interaction.options.getInteger("gagnants");
      const endsAt = Date.now() + minutes * 60 * 1000;

      const msg = await interaction.channel.send({
        embeds: [
          infoEmbed(
            "🎉 GIVEAWAY",
            `**Lot :** ${prize}\n**Gagnants :** ${winnersCount}\n**Fin :** <t:${Math.floor(
              endsAt / 1000
            )}:R>\n\nRéagis avec 🎉 pour participer.`
          ),
        ],
      });

      await msg.react("🎉").catch(() => null);

      db.prepare(`
        INSERT INTO giveaways (message_id, guild_id, channel_id, prize, winners_count, ends_at, ended)
        VALUES (?, ?, ?, ?, ?, ?, 0)
      `).run(msg.id, interaction.guild.id, interaction.channel.id, prize, winnersCount, endsAt);

      return interaction.reply({
        embeds: [okEmbed("✅ Giveaway lancé", `Giveaway créé pour **${prize}**.`)],
        flags: 64,
      });
    }

    if (sub === "reroll") {
      const messageId = interaction.options.getString("message_id");

      const giveaway = db.prepare(`
        SELECT * FROM giveaways
        WHERE message_id = ?
      `).get(messageId);

      if (!giveaway) {
        return interaction.reply({
          embeds: [errorEmbed("❌ Introuvable", "Aucun giveaway trouvé avec cet ID.")],
          flags: 64,
        });
      }

      const channel = await interaction.guild.channels.fetch(giveaway.channel_id).catch(() => null);
      if (!channel) {
        return interaction.reply({
          embeds: [errorEmbed("❌ Salon introuvable", "Impossible de trouver le salon du giveaway.")],
          flags: 64,
        });
      }

      const msg = await channel.messages.fetch(giveaway.message_id).catch(() => null);
      if (!msg) {
        return interaction.reply({
          embeds: [errorEmbed("❌ Message introuvable", "Impossible de trouver le message giveaway.")],
          flags: 64,
        });
      }

      const winners = await pickWinners(msg, 1);

      if (!winners.length) {
        return interaction.reply({
          embeds: [errorEmbed("❌ Aucun participant", "Personne n'a participé à ce giveaway.")],
          flags: 64,
        });
      }

      await channel.send(`🔄 Reroll du giveaway **${giveaway.prize}** : bravo <@${winners[0]}> !`);

      return interaction.reply({
        embeds: [okEmbed("✅ Reroll effectué", `Nouveau gagnant : <@${winners[0]}>`)],
        flags: 64,
      });
    }

    if (sub === "end") {
      const messageId = interaction.options.getString("message_id");

      const giveaway = db.prepare(`
        SELECT * FROM giveaways
        WHERE message_id = ?
      `).get(messageId);

      if (!giveaway) {
        return interaction.reply({
          embeds: [errorEmbed("❌ Introuvable", "Aucun giveaway trouvé avec cet ID.")],
          flags: 64,
        });
      }

      const channel = await interaction.guild.channels.fetch(giveaway.channel_id).catch(() => null);
      if (!channel) {
        return interaction.reply({
          embeds: [errorEmbed("❌ Salon introuvable", "Impossible de trouver le salon du giveaway.")],
          flags: 64,
        });
      }

      const msg = await channel.messages.fetch(giveaway.message_id).catch(() => null);
      if (!msg) {
        return interaction.reply({
          embeds: [errorEmbed("❌ Message introuvable", "Impossible de trouver le message giveaway.")],
          flags: 64,
        });
      }

      const winners = await pickWinners(msg, giveaway.winners_count);

      db.prepare(`
        UPDATE giveaways
        SET ended = 1, ends_at = ?
        WHERE message_id = ?
      `).run(Date.now(), messageId);

      if (!winners.length) {
        await channel.send(`🎉 Giveaway terminé pour **${giveaway.prize}**, mais personne n'a participé.`);
        return interaction.reply({
          embeds: [okEmbed("✅ Giveaway terminé", "Le giveaway a été fermé, sans participants.")],
          flags: 64,
        });
      }

      await channel.send(
        `🎉 Giveaway terminé pour **${giveaway.prize}** ! Gagnant(s) : ${winners.map((id) => `<@${id}>`).join(", ")}`
      );

      return interaction.reply({
        embeds: [okEmbed("✅ Giveaway terminé", "Le giveaway a été terminé manuellement.")],
        flags: 64,
      });
    }
  },
};