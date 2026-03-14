require("dotenv").config();

const fs = require("fs");
const path = require("path");
const {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
  REST,
  Routes,
  ChannelType,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");

const db = require("./database");
const { getGuildConfig } = require("./utils/configManager");
const { addXp, getLevelReward } = require("./utils/levels");
const {
  infoEmbed,
  okEmbed,
  errorEmbed,
  warnEmbed,
} = require("./utils/embeds");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel, Partials.Message, Partials.Reaction],
});

client.commands = new Collection();

const commands = [];
const commandsPath = path.join(__dirname, "commands");
const commandFiles = fs
  .readdirSync(commandsPath)
  .filter((file) => file.endsWith(".js"));

for (const file of commandFiles) {
  const command = require(path.join(commandsPath, file));
  if (!command?.data || !command?.execute) continue;

  client.commands.set(command.data.name, command);
  commands.push(command.data.toJSON());
}

function normalizeEmoji(reactionEmoji) {
  return reactionEmoji.id
    ? `<${reactionEmoji.animated ? "a" : ""}:${reactionEmoji.name}:${reactionEmoji.id}>`
    : reactionEmoji.name;
}

async function handleReactionRoleChange(reaction, user, addRole) {
  if (user.bot) return;

  if (reaction.partial) {
    try {
      await reaction.fetch();
    } catch {
      return;
    }
  }

  const message = reaction.message;
  const guild = message.guild;
  if (!guild) return;

  const panelRow = db.prepare(`
    SELECT * FROM reaction_role_messages
    WHERE message_id = ?
  `).get(message.id);

  if (!panelRow) return;

  const emojiString = normalizeEmoji(reaction.emoji);

  const selfRole = db.prepare(`
    SELECT * FROM self_roles
    WHERE guild_id = ? AND panel_type = ? AND emoji = ?
  `).get(guild.id, panelRow.panel_type, emojiString);

  if (!selfRole) return;

  const member = await guild.members.fetch(user.id).catch(() => null);
  if (!member) return;

  const role = guild.roles.cache.get(selfRole.role_id);
  if (!role) return;

  if (addRole) {
    if (!member.roles.cache.has(role.id)) {
      await member.roles.add(role).catch(() => null);
    }
  } else {
    if (member.roles.cache.has(role.id)) {
      await member.roles.remove(role).catch(() => null);
    }
  }
}

async function checkEndedGiveaways() {
  const now = Date.now();

  const rows = db.prepare(`
    SELECT * FROM giveaways
    WHERE ended = 0 AND ends_at <= ?
  `).all(now);

  for (const giveaway of rows) {
    const guild = client.guilds.cache.get(giveaway.guild_id);
    if (!guild) continue;

    const channel = guild.channels.cache.get(giveaway.channel_id);
    if (!channel) continue;

    const msg = await channel.messages.fetch(giveaway.message_id).catch(() => null);
    if (!msg) continue;

    const reaction =
      msg.reactions.cache.get("🎉") ||
      (await msg.reactions.fetch("🎉").catch(() => null));

    db.prepare(`
      UPDATE giveaways
      SET ended = 1
      WHERE message_id = ?
    `).run(giveaway.message_id);

    if (!reaction) {
      await channel.send(
        `🎉 Giveaway terminé pour **${giveaway.prize}**, mais aucune réaction 🎉 n'a été trouvée.`
      );
      continue;
    }

    const users = await reaction.users.fetch();
    const participants = users.filter((u) => !u.bot).map((u) => u.id);

    if (!participants.length) {
      await channel.send(
        `🎉 Giveaway terminé pour **${giveaway.prize}**, mais personne n'a participé.`
      );
      continue;
    }

    const pool = [...participants];
    const winners = [];

    for (let i = 0; i < Math.min(giveaway.winners_count, pool.length); i++) {
      const index = Math.floor(Math.random() * pool.length);
      winners.push(pool.splice(index, 1)[0]);
    }

    await channel.send(
      `🎉 Giveaway terminé pour **${giveaway.prize}** ! Gagnant(s) : ${winners
        .map((id) => `<@${id}>`)
        .join(", ")}`
    );
  }
}

client.once("ready", async () => {
  console.log(`Connecté en tant que ${client.user.tag}`);

  const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

  try {
    console.log("🔄 Reset des slash commands...");

    await rest.put(Routes.applicationCommands(client.user.id), {
      body: [],
    });

    console.log("✅ Slash commands supprimées.");
    console.log("🔄 Réinstallation des commandes...");

    await rest.put(Routes.applicationCommands(client.user.id), {
      body: commands,
    });

    console.log("✅ Slash commands enregistrées.");
  } catch (error) {
    console.error("Erreur slash commands :", error);
  }

  setInterval(checkEndedGiveaways, 15 * 1000);
});

client.on("guildMemberAdd", async (member) => {
  try {
    const config = getGuildConfig(member.guild.id);
    if (!config?.autorole_id) return;

    const role = member.guild.roles.cache.get(config.autorole_id);
    if (!role) return;

    await member.roles.add(role).catch(() => null);
  } catch (err) {
    console.error("Erreur autorole :", err);
  }
});

client.on("messageCreate", async (message) => {
  if (!message.guild || message.author.bot) return;

  const gained = Math.floor(Math.random() * 11) + 10;
  const result = addXp(message.guild.id, message.author.id, gained);

  if (!result.leveledUp) return;

  const config = getGuildConfig(message.guild.id);

  if (config?.levelup_channel_id) {
    const levelChannel = message.guild.channels.cache.get(config.levelup_channel_id);

    if (levelChannel) {
      await levelChannel
        .send({
          embeds: [
            okEmbed(
              "⬆️ Niveau gagné",
              `${message.author} passe niveau **${result.newLevel}** !`
            ),
          ],
        })
        .catch(() => null);
    }
  }

  const reward = getLevelReward(message.guild.id, result.newLevel);
  if (reward) {
    const member = await message.guild.members
      .fetch(message.author.id)
      .catch(() => null);

    const role = message.guild.roles.cache.get(reward.role_id);

    if (member && role && !member.roles.cache.has(role.id)) {
      await member.roles.add(role).catch(() => null);

      if (config?.levelup_channel_id) {
        const levelChannel = message.guild.channels.cache.get(
          config.levelup_channel_id
        );

        if (levelChannel) {
          await levelChannel
            .send({
              embeds: [
                infoEmbed(
                  "🎁 Récompense de niveau",
                  `${message.author} a reçu le rôle ${role} pour son niveau **${result.newLevel}**.`
                ),
              ],
            })
            .catch(() => null);
        }
      }
    }
  }
});

client.on("messageReactionAdd", async (reaction, user) => {
  await handleReactionRoleChange(reaction, user, true);
});

client.on("messageReactionRemove", async (reaction, user) => {
  await handleReactionRoleChange(reaction, user, false);
});

client.on("interactionCreate", async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;

      await command.execute(interaction, client);
      return;
    }

    if (interaction.isButton()) {
      if (interaction.customId === "ticket_create") {
        const config = getGuildConfig(interaction.guild.id);

        if (!config.ticket_category_id || !config.ticket_support_role_id) {
          return interaction.reply({
            embeds: [
              errorEmbed(
                "Configuration manquante",
                "Configure d'abord la catégorie ticket et le rôle support."
              ),
            ],
            flags: 64,
          });
        }

        const existing = db.prepare(`
          SELECT * FROM tickets
          WHERE guild_id = ? AND user_id = ? AND status = 'open'
        `).get(interaction.guild.id, interaction.user.id);

        if (existing) {
          return interaction.reply({
            content: `Tu as déjà un ticket ouvert : <#${existing.channel_id}>`,
            flags: 64,
          });
        }

        const channel = await interaction.guild.channels.create({
          name: `ticket-${interaction.user.username}`.toLowerCase().slice(0, 90),
          type: ChannelType.GuildText,
          parent: config.ticket_category_id,
          permissionOverwrites: [
            {
              id: interaction.guild.roles.everyone.id,
              deny: [PermissionFlagsBits.ViewChannel],
            },
            {
              id: interaction.user.id,
              allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory,
              ],
            },
            {
              id: config.ticket_support_role_id,
              allow: [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.ReadMessageHistory,
              ],
            },
          ],
        });

        db.prepare(`
          INSERT INTO tickets (channel_id, guild_id, user_id, claimed_by, status, created_at, closed_at)
          VALUES (?, ?, ?, NULL, 'open', ?, NULL)
        `).run(channel.id, interaction.guild.id, interaction.user.id, Date.now());

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId("ticket_claim")
            .setLabel("Claim")
            .setStyle(ButtonStyle.Primary),
          new ButtonBuilder()
            .setCustomId("ticket_close")
            .setLabel("Fermer")
            .setStyle(ButtonStyle.Danger)
        );

        await channel.send({
          content: `${interaction.user} <@&${config.ticket_support_role_id}>`,
          embeds: [
            infoEmbed(
              "🎫 Ticket ouvert",
              "Décris ton problème, un membre du staff te répondra dès que possible."
            ),
          ],
          components: [row],
        });

        if (config.ticket_logs_channel_id) {
          const logChannel = interaction.guild.channels.cache.get(
            config.ticket_logs_channel_id
          );

          if (logChannel) {
            await logChannel
              .send({
                embeds: [
                  infoEmbed(
                    "📝 Ticket créé",
                    `**Utilisateur :** ${interaction.user}\n**Salon :** ${channel}\n**ID utilisateur :** \`${interaction.user.id}\``
                  ),
                ],
              })
              .catch(() => null);
          }
        }

        return interaction.reply({
          content: `✅ Ticket créé : ${channel}`,
          flags: 64,
        });
      }

      if (interaction.customId === "ticket_claim") {
        const ticket = db.prepare(`
          SELECT * FROM tickets
          WHERE channel_id = ? AND status = 'open'
        `).get(interaction.channel.id);

        if (!ticket) {
          return interaction.reply({
            content: "Ce salon n'est pas un ticket valide.",
            flags: 64,
          });
        }

        const config = getGuildConfig(interaction.guild.id);

        if (
          !config.ticket_support_role_id ||
          !interaction.member.roles.cache.has(config.ticket_support_role_id)
        ) {
          return interaction.reply({
            content: "Seul le staff support peut claim ce ticket.",
            flags: 64,
          });
        }

        if (ticket.claimed_by) {
          return interaction.reply({
            content: `Ce ticket est déjà claim par <@${ticket.claimed_by}>.`,
            flags: 64,
          });
        }

        db.prepare(`
          UPDATE tickets
          SET claimed_by = ?
          WHERE channel_id = ?
        `).run(interaction.user.id, interaction.channel.id);

        await interaction.reply({
          embeds: [
            okEmbed(
              "✅ Ticket claim",
              `Ce ticket est maintenant pris en charge par ${interaction.user}.`
            ),
          ],
        });

        if (config.ticket_logs_channel_id) {
          const logChannel = interaction.guild.channels.cache.get(
            config.ticket_logs_channel_id
          );

          if (logChannel) {
            await logChannel
              .send({
                embeds: [
                  infoEmbed(
                    "📌 Ticket claim",
                    `**Salon :** ${interaction.channel}\n**Staff :** ${interaction.user}`
                  ),
                ],
              })
              .catch(() => null);
          }
        }

        return;
      }

      if (interaction.customId === "ticket_close") {
        const ticket = db.prepare(`
          SELECT * FROM tickets
          WHERE channel_id = ? AND status = 'open'
        `).get(interaction.channel.id);

        if (!ticket) {
          return interaction.reply({
            content: "Ce salon n'est pas un ticket valide.",
            flags: 64,
          });
        }

        const config = getGuildConfig(interaction.guild.id);
        const isSupport =
          config.ticket_support_role_id &&
          interaction.member.roles.cache.has(config.ticket_support_role_id);
        const isOwner = ticket.user_id === interaction.user.id;

        if (!isSupport && !isOwner) {
          return interaction.reply({
            content:
              "Seul le staff support ou le créateur du ticket peut le fermer.",
            flags: 64,
          });
        }

        db.prepare(`
          UPDATE tickets
          SET status = 'closed', closed_at = ?
          WHERE channel_id = ?
        `).run(Date.now(), interaction.channel.id);

        const messages = await interaction.channel.messages
          .fetch({ limit: 100 })
          .catch(() => null);

        let transcript = "Transcript du ticket\n\n";

        if (messages) {
          const sorted = [...messages.values()].sort(
            (a, b) => a.createdTimestamp - b.createdTimestamp
          );

          for (const msg of sorted) {
            const content = msg.content?.trim()
              ? msg.content
              : "[embed/pièce jointe/bouton]";
            transcript += `[${new Date(msg.createdTimestamp).toLocaleString(
              "fr-FR"
            )}] ${msg.author.tag}: ${content}\n`;
          }
        }

        if (config.transcript_channel_id) {
          const transcriptChannel = interaction.guild.channels.cache.get(
            config.transcript_channel_id
          );

          if (transcriptChannel) {
            await transcriptChannel
              .send({
                content:
                  `📄 Transcript du ticket fermé <#${interaction.channel.id}>\n` +
                  `**Créateur :** <@${ticket.user_id}>\n` +
                  `**Claim par :** ${
                    ticket.claimed_by ? `<@${ticket.claimed_by}>` : "personne"
                  }\n\n` +
                  "```txt\n" +
                  transcript.slice(0, 3900) +
                  "\n```",
              })
              .catch(() => null);
          }
        }

        if (config.ticket_logs_channel_id) {
          const logChannel = interaction.guild.channels.cache.get(
            config.ticket_logs_channel_id
          );

          if (logChannel) {
            await logChannel
              .send({
                embeds: [
                  infoEmbed(
                    "🔒 Ticket fermé",
                    `**Salon :** ${interaction.channel.name}\n**Fermé par :** ${interaction.user}\n**Créateur :** <@${ticket.user_id}>`
                  ),
                ],
              })
              .catch(() => null);
          }
        }

        await interaction.reply({
          embeds: [
            warnEmbed(
              "🔒 Fermeture du ticket",
              "Le salon sera supprimé dans 5 secondes."
            ),
          ],
        });

        setTimeout(async () => {
          await interaction.channel.delete().catch(() => null);
        }, 5000);

        return;
      }
    }
  } catch (err) {
    console.error(err);

    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      await interaction
        .reply({
          content: "Une erreur est survenue.",
          flags: 64,
        })
        .catch(() => null);
    }
  }
});

client.login(process.env.TOKEN);