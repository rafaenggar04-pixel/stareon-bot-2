require('dotenv').config();
const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  Events,
  GatewayIntentBits,
  ModalBuilder,
  PermissionsBitField,
  TextInputBuilder,
  TextInputStyle
} = require('discord.js');

const REQUIRED_ENV = ['DISCORD_TOKEN', 'GUEST_ROLE_ID', 'VERIFICATION_QUESTION', 'VERIFICATION_ANSWER'];
const missingEnv = REQUIRED_ENV.filter((key) => !process.env[key]);

if (missingEnv.length > 0) {
  console.error(`Environment variable belum lengkap: ${missingEnv.join(', ')}`);
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers]
});

const BUTTON_PREFIX = 'open-verify-modal';
const MODAL_PREFIX = 'submit-verify';

client.once(Events.ClientReady, () => {
  console.log(`Bot aktif sebagai ${client.user.tag}`);
});

client.on(Events.GuildMemberAdd, async (member) => {
  try {
    const guestRole = member.guild.roles.cache.get(process.env.GUEST_ROLE_ID);
    if (!guestRole) {
      console.warn(`Guest role (${process.env.GUEST_ROLE_ID}) tidak ditemukan di guild ${member.guild.name}.`);
      return;
    }

    await member.roles.add(guestRole, 'Member baru wajib verifikasi');

    const channel = await member.guild.channels.create({
      name: `verifikasi-${member.user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 90),
      type: ChannelType.GuildText,
      parent: process.env.VERIFICATION_CATEGORY_ID || null,
      permissionOverwrites: [
        {
          id: member.guild.roles.everyone.id,
          deny: [PermissionsBitField.Flags.ViewChannel]
        },
        {
          id: member.id,
          allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory]
        }
      ]
    });

    if (process.env.STAFF_ROLE_ID) {
      await channel.permissionOverwrites.edit(process.env.STAFF_ROLE_ID, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true
      });
    }

    const button = new ButtonBuilder()
      .setCustomId(`${BUTTON_PREFIX}:${member.id}`)
      .setLabel('Isi Form Verifikasi')
      .setStyle(ButtonStyle.Primary);

    await channel.send({
      content: `Halo <@${member.id}>! Silakan klik tombol di bawah untuk mengisi form verifikasi.`,
      components: [new ActionRowBuilder().addComponents(button)]
    });
  } catch (error) {
    console.error('Gagal menyiapkan channel verifikasi:', error);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isButton() && interaction.customId.startsWith(BUTTON_PREFIX)) {
    const [, targetMemberId] = interaction.customId.split(':');

    if (interaction.user.id !== targetMemberId) {
      await interaction.reply({
        content: 'Kamu tidak bisa mengisi form verifikasi milik member lain.',
        ephemeral: true
      });
      return;
    }

    const modal = new ModalBuilder().setCustomId(`${MODAL_PREFIX}:${targetMemberId}`).setTitle('Form Verifikasi');

    const profileNameInput = new TextInputBuilder()
      .setCustomId('profile_name')
      .setLabel('Nama profil yang ingin dipakai')
      .setStyle(TextInputStyle.Short)
      .setRequired(true)
      .setMaxLength(32);

    const verificationAnswerInput = new TextInputBuilder()
      .setCustomId('verification_answer')
      .setLabel(process.env.VERIFICATION_QUESTION)
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true)
      .setMaxLength(300);

    modal.addComponents(
      new ActionRowBuilder().addComponents(profileNameInput),
      new ActionRowBuilder().addComponents(verificationAnswerInput)
    );

    await interaction.showModal(modal);
    return;
  }

  if (interaction.isModalSubmit() && interaction.customId.startsWith(MODAL_PREFIX)) {
    const [, targetMemberId] = interaction.customId.split(':');

    if (interaction.user.id !== targetMemberId) {
      await interaction.reply({ content: 'Form ini tidak valid untuk akun kamu.', ephemeral: true });
      return;
    }

    const profileName = interaction.fields.getTextInputValue('profile_name').trim();
    const answer = interaction.fields.getTextInputValue('verification_answer').trim();

    if (answer.toLowerCase() !== process.env.VERIFICATION_ANSWER.trim().toLowerCase()) {
      await interaction.reply({
        content: 'Jawaban verifikasi tidak sesuai. Silakan coba lagi.',
        ephemeral: true
      });
      return;
    }

    const member = await interaction.guild.members.fetch(interaction.user.id);

    await member.setNickname(profileName, 'Nama profil mengikuti hasil form verifikasi');

    const guestRole = interaction.guild.roles.cache.get(process.env.GUEST_ROLE_ID);
    if (guestRole && member.roles.cache.has(guestRole.id)) {
      await member.roles.remove(guestRole, 'Verifikasi berhasil');
    }

    if (process.env.VERIFIED_ROLE_ID) {
      const verifiedRole = interaction.guild.roles.cache.get(process.env.VERIFIED_ROLE_ID);
      if (verifiedRole && !member.roles.cache.has(verifiedRole.id)) {
        await member.roles.add(verifiedRole, 'Verifikasi berhasil');
      }
    }

    await interaction.reply({
      content: 'Verifikasi berhasil! Channel verifikasi akan dihapus.',
      ephemeral: true
    });

    if (interaction.channel && interaction.channel.deletable) {
      setTimeout(() => {
        interaction.channel.delete('Verifikasi selesai').catch((error) => {
          console.error('Gagal menghapus channel verifikasi:', error);
        });
      }, 1500);
    }
  }
});

client.login(process.env.DISCORD_TOKEN);
