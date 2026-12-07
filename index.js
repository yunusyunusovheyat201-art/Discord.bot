const http = require('http');
const {
  Client,
  GatewayIntentBits,
  PermissionFlagsBits,
  EmbedBuilder,
  ActivityType,
  Partials,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
} = require('discord.js');

const PREFIX = '.';
const BOT_OWNER_IDS = new Set([
  '1558120868129804294',
  '1578001078593654830'
]);

const kufurKelimeler = [
  'amk',
  'aq',
  'orospu',
  'piç',
  'pic',
  'siktir',
  'sik',
  'yarrak',
  'ibne',
  'göt',
  'got',
  'kahpe',
  'şerefsiz',
  'serefsiz',
  'mal',
  'salak',
  'aptal'
];

const kufurAktifSunucular = new Set();
const saAsAktifSunucular = new Set();
const gelenDmKutusu = [];

const beklet = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages
  ],
  partials: [Partials.Channel, Partials.Message]
});

function isBotOwner(userId) {
  return BOT_OWNER_IDS.has(userId);
}

function olusturOwnerPanel() {
  const embed = new EmbedBuilder()
    .setTitle('🎛️ Bot Sahibi DM Kontrol Paneli')
    .setColor(0x00ae86)
    .setDescription(
      [
        'Komut yazmadan buradan işlem yapabilirsin:',
        '',
        '• **Mesaj At:** Hedef kullanıcının ID\'sini ve mesajını girip DM gönder.',
        '• **Mesajları Gör:** Bota gelen özel mesajları listele.'
      ].join('\n')
    );

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('owner_mesaj_at_btn')
      .setLabel('Mesaj At')
      .setEmoji('📩')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId('owner_mesajlari_gor_btn')
      .setLabel('Mesajları Gör')
      .setEmoji('📬')
      .setStyle(ButtonStyle.Secondary)
  );

  return { embeds: [embed], components: [row] };
}

async function ownerlaraPanelGonder() {
  for (const ownerId of BOT_OWNER_IDS) {
    const ownerUser = await client.users.fetch(ownerId).catch(() => null);
    if (ownerUser) {
      await ownerUser.send(olusturOwnerPanel()).catch(() => {});
    }
  }
}

async function ownerlaraBildirimGonder(icerik) {
  for (const ownerId of BOT_OWNER_IDS) {
    const ownerUser = await client.users.fetch(ownerId).catch(() => null);
    if (ownerUser) {
      await ownerUser.send(icerik).catch(() => {});
    }
  }
}

client.once('ready', async () => {
  console.log(`Bot aktif: ${client.user.tag}`);

  client.user.setActivity('NivaNexus | .yardım', {
    type: ActivityType.Playing
  });

  await ownerlaraPanelGonder();
});

client.on('interactionCreate', async (interaction) => {
  if (!isBotOwner(interaction.user.id)) {
    if (interaction.isButton() || interaction.isModalSubmit()) {
      return interaction.reply({ content: 'Bu panel sadece bot sahiplerine özeldir.', ephemeral: true }).catch(() => {});
    }
    return;
  }

  if (interaction.isButton()) {
    if (interaction.customId === 'owner_mesaj_at_btn') {
      const modal = new ModalBuilder()
        .setCustomId('owner_mesaj_at_modal')
        .setTitle('DM Mesaj Gönder');

      const hedefIdInput = new TextInputBuilder()
        .setCustomId('hedef_kullanici_id')
        .setLabel('Hedef Kullanıcı ID')
        .setPlaceholder('Örnek: 123456789012345678')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      const mesajIcerikInput = new TextInputBuilder()
        .setCustomId('gonderilecek_mesaj')
        .setLabel('Gönderilecek Mesaj')
        .setPlaceholder('Yazmak istediğin mesajı gir...')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);

      modal.addComponents(
        new ActionRowBuilder().addComponents(hedefIdInput),
        new ActionRowBuilder().addComponents(mesajIcerikInput)
      );

      return interaction.showModal(modal);
    }

    if (interaction.customId === 'owner_mesajlari_gor_btn') {
      if (gelenDmKutusu.length === 0) {
        return interaction.reply({ content: '📭 Bota henüz gelen DM mesajı yok.', ephemeral: false });
      }

      const sonMesajlar = gelenDmKutusu.slice(-15).reverse();
      const satirlar = sonMesajlar.map((item, idx) => {
        const saat = item.zaman.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
        return `**${idx + 1}.** **${item.gonderenTag}** (\`${item.gonderenId}\`) — *${saat}*\n> ${item.mesaj}`;
      });

      const listeEmbed = new EmbedBuilder()
        .setTitle(`📬 Bota Gelen Mesajlar (${gelenDmKutusu.length})`)
        .setColor(0x00ae86)
        .setDescription(satirlar.join('\n\n').slice(0, 4000));

      return interaction.reply({ embeds: [listeEmbed] });
    }
  }

  if (interaction.isModalSubmit() && interaction.customId === 'owner_mesaj_at_modal') {
    const hedefId = interaction.fields.getTextInputValue('hedef_kullanici_id').trim();
    const gonderilecekMesaj = interaction.fields.getTextInputValue('gonderilecek_mesaj').trim();

    const hedefKullanici = await client.users.fetch(hedefId).catch(() => null);
    if (!hedefKullanici) {
      return interaction.reply({ content: '❌ Bu ID ile bir Discord kullanıcısı bulunamadı.' });
    }

    const gonderildi = await hedefKullanici
      .send(gonderilecekMesaj)
      .then(() => true)
      .catch(() => false);

    if (!gonderildi) {
      return interaction.reply({
        content: `❌ **${hedefKullanici.tag}** kullanıcısına DM gönderilemedi (DM kutusu kapalı olabilir).`
      });
    }

    return interaction.reply({
      content: `✅ **${hedefKullanici.tag}** (\`${hedefKullanici.id}\`) kullanıcısına DM gönderildi.`
    });
  }
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  // Bota gelen özel mesajları (DM) kaydet ve bot sahiplerine bildir
  if (!message.guild) {
    if (isBotOwner(message.author.id)) {
      if (message.content.trim().toLowerCase() === `${PREFIX}panel`) {
        const ownerUser = await client.users.fetch(message.author.id).catch(() => null);
        if (ownerUser) {
          await ownerUser.send(olusturOwnerPanel()).catch(() => {});
        }
      }
      return;
    }

    const ekler = message.attachments.size
      ? `\nEkler: ${message.attachments.map((a) => a.url).join(', ')}`
      : '';
    const tamMesaj = `${message.content || '(boş mesaj)'}${ekler}`;

    gelenDmKutusu.push({
      gonderenTag: message.author.tag,
      gonderenId: message.author.id,
      mesaj: tamMesaj,
      zaman: new Date()
    });

    await ownerlaraBildirimGonder(
      [
        '📥 **Bota Yeni DM Geldi!**',
        `• **Gönderen:** ${message.author.tag} (\`${message.author.id}\`)`,
        `• **Mesaj:** ${tamMesaj}`
      ].join('\n')
    );
    return;
  }

  const icerikKucuk = message.content.toLowerCase().trim();

  // Küfür engel kontrolü
  if (
    kufurAktifSunucular.has(message.guild.id) &&
    !icerikKucuk.startsWith(`${PREFIX}küfür-aç`) &&
    !icerikKucuk.startsWith(`${PREFIX}kufur-ac`) &&
    !icerikKucuk.startsWith(`${PREFIX}küfür-kapa`) &&
    !icerikKucuk.startsWith(`${PREFIX}kufur-kapa`)
  ) {
    const kufurVarMi = kufurKelimeler.some((kelime) => {
      const regex = new RegExp(`(^|[^a-zA-ZçğıöşüÇĞİÖŞÜ0-9])${kelime}([^a-zA-ZçğıöşüÇĞİÖŞÜ0-9]|$)`, 'i');
      return regex.test(icerikKucuk);
    });

    if (kufurVarMi) {
      const silindi = await message.delete().then(() => true).catch(() => false);
      if (!silindi) {
        return message.channel.send('⚠️ Küfür mesajını silemedim; bota **Mesajları Yönet** yetkisi ver.').catch(() => {});
      }
      await message.channel.send(`${message.author}, bu sunucuda küfür engeli açık!`).catch(() => {});
      return;
    }
  }

  // SA-AS sistemi (sa, Sa, sA, SA)
  if (saAsAktifSunucular.has(message.guild.id) && icerikKucuk === 'sa') {
    return message.reply('Aleyküm selam, hoş geldin!');
  }

  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
  const command = args.shift()?.toLowerCase();
  if (!command) return;

  // Gizli yetkili komutu: .dm <etiket/herkes> <mesaj>
  if (command === 'dm') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('Bu komutu sadece **Yönetici** yetkisine sahip kişiler kullanabilir.');
    }

    const hedef = args[0]?.toLowerCase();
    if (!hedef) {
      return message.reply('Kullanım: `.dm @kullanıcı <mesaj>` veya `.dm herkes <mesaj>`');
    }

    if (hedef === 'herkes' || hedef === 'everyone') {
      const duyuruMesaji = args.slice(1).join(' ').trim();
      if (!duyuruMesaji) {
        return message.reply('Herkese gönderilecek mesajı yazmalısın. Örnek: `.dm herkes Duyuru metni`');
      }

      const durumMesaji = await message.reply('📨 Sunucudaki üyelere DM gönderimi başlatıldı, lütfen bekle...');
      await message.guild.members.fetch().catch(() => {});

      const uyeler = message.guild.members.cache.filter((m) => !m.user.bot);
      let basarili = 0;
      let basarisiz = 0;

      for (const [, uye] of uyeler) {
        const gonderildi = await uye
          .send(`📩 **${message.guild.name}** sunucusundan mesaj:\n\n${duyuruMesaji}`)
          .then(() => true)
          .catch(() => false);

        if (gonderildi) basarili++;
        else basarisiz++;

        await beklet(800);
      }

      return durumMesaji
        .edit(`✅ DM gönderimi tamamlandı.\n• Gönderilen: **${basarili}** kişi\n• DM kapalı / gönderilemeyen: **${basarisiz}** kişi`)
        .catch(() => {});
    }

    const etiketlenenUyeler = message.mentions.members;
    if (!etiketlenenUyeler || etiketlenenUyeler.size === 0) {
      return message.reply('Geçerli bir kullanıcı etiketle veya `herkes` yaz. Örnek: `.dm @kullanıcı Selam`');
    }

    const ozelMesaj = message.content
      .replace(new RegExp(`^\\${PREFIX}dm\\s+`, 'i'), '')
      .replace(/<@!?\d+>/g, '')
      .trim();

    if (!ozelMesaj) {
      return message.reply('Göndermek istediğin mesajı yazmalısın. Örnek: `.dm @kullanıcı Merhaba`');
    }

    let basarili = 0;
    let basarisiz = 0;

    for (const [, uye] of etiketlenenUyeler) {
      if (uye.user.bot) continue;
      const gonderildi = await uye
        .send(`📩 **${message.guild.name}** sunucusundan mesaj:\n\n${ozelMesaj}`)
        .then(() => true)
        .catch(() => false);

      if (gonderildi) basarili++;
      else basarisiz++;
    }

    return message.reply(`✅ İşlem bitti. Gönderilen: **${basarili}**, gönderilemeyen: **${basarisiz}**.`);
  } else if (command === 'ping') {
    message.reply(`Pong! Gecikme: ${Math.round(client.ws.ping)}ms`);
  } else if (command === 'salam' || command === 'selam') {
    message.reply(`Selam, ${message.author.username}!`);
  } else if (command === 'kullanıcı' || command === 'kullanici' || command === 'userinfo') {
    const target = message.mentions.users.first() || message.author;
    const member = await message.guild.members.fetch(target.id).catch(() => null);
    const embed = new EmbedBuilder()
      .setTitle('👤 Kullanıcı Bilgisi')
      .setColor(0x00ae86)
      .setThumbnail(target.displayAvatarURL({ dynamic: true }))
      .addFields(
        { name: 'Kullanıcı Adı', value: target.username, inline: true },
        { name: 'ID', value: target.id, inline: true },
        {
          name: 'Sunucuya Katılım',
          value: member && member.joinedAt ? member.joinedAt.toLocaleDateString('tr-TR') : 'Bilinmiyor',
          inline: false
        }
      );
    message.reply({ embeds: [embed] });
  } else if (command === 'sil') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
      return message.reply('Bu komutu kullanmak için mesajları silme yetkin yok.');
    }
    const count = parseInt(args[0], 10);
    
