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
  TextInputStyle,
  ChannelType
} = require('discord.js');

const PREFIX = '.';
const BOT_OWNER_IDS = new Set([
  '1558120868129804294',
  '1578001078593654830',
  '1495106035369644092'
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
const onerilerListesi = [];
const sikayetlerListesi = [];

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

async function tekKullaniciyaPanelGonder(userId) {
  const user = await client.users.fetch(userId).catch(() => null);
  if (!user) {
    console.log(`Panel gönderilemedi, kullanıcı bulunamadı: ${userId}`);
    return false;
  }

  const gonderildi = await user
    .send(olusturOwnerPanel())
    .then(() => true)
    .catch((err) => {
      console.log(`Panel DM gönderme hatası (${userId}): ${err.message}`);
      return false;
    });

  return gonderildi;
}

async function ownerlaraPanelGonder() {
  for (const ownerId of BOT_OWNER_IDS) {
    await tekKullaniciyaPanelGonder(ownerId);
    await beklet(400);
  }
}

async function ownerlaraBildirimGonder(icerik) {
  for (const ownerId of BOT_OWNER_IDS) {
    const ownerUser = await client.users.fetch(ownerId).catch(() => null);
    if (ownerUser) {
      await ownerUser.send(icerik).catch((err) => {
        console.log(`Bildirim DM hatası (${ownerId}): ${err.message}`);
      });
      await beklet(300);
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
  // Herkese açık butonlar: Öneri, Şikayet, Destek Ticket Aç/Kapat
  if (interaction.isButton()) {
    if (interaction.customId === 'oneri_soyle_btn') {
      const modal = new ModalBuilder()
        .setCustomId('oneri_soyle_modal')
        .setTitle('Önerinizi Söyleyin');

      const oneriInput = new TextInputBuilder()
        .setCustomId('oneri_metni')
        .setLabel('Bot veya sunucu hakkındaki önerin')
        .setPlaceholder('Önerini buraya yaz...')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);

      modal.addComponents(new ActionRowBuilder().addComponents(oneriInput));
      return interaction.showModal(modal);
    }

    if (interaction.customId === 'sikayet_soyle_btn') {
      const modal = new ModalBuilder()
        .setCustomId('sikayet_soyle_modal')
        .setTitle('Şikayetinizi Söyleyin');

      const sikayetInput = new TextInputBuilder()
        .setCustomId('sikayet_metni')
        .setLabel('Şikayet veya bildirmek istediğin konu')
        .setPlaceholder('Şikayetini buraya yaz...')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);

      modal.addComponents(new ActionRowBuilder().addComponents(sikayetInput));
      return interaction.showModal(modal);
    }

    if (interaction.customId === 'destek_ticket_ac_btn') {
      const guild = interaction.guild;
      if (!guild) return;

      const temizAd = interaction.user.username
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '')
        .slice(0, 18) || 'uye';
      const kanalAdi = `ticket-${temizAd}-${interaction.user.id.slice(-4)}`;

      const mevcutKanal = guild.channels.cache.find((ch) => ch.name === kanalAdi);
      if (mevcutKanal) {
        return interaction.reply({
          content: `🎫 Zaten açık bir destek talebin var: ${mevcutKanal}`,
          ephemeral: true
        });
      }

      const permissionOverwrites = [
        {
          id: guild.roles.everyone.id,
          deny: [PermissionFlagsBits.ViewChannel]
        },
        {
          id: interaction.user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.AttachFiles
          ]
        },
        {
          id: client.user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.ReadMessageHistory
          ]
        }
      ];

      for (const ownerId of BOT_OWNER_IDS) {
        permissionOverwrites.push({
          id: ownerId,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ReadMessageHistory,
            PermissionFlagsBits.ManageChannels
          ]
        });
      }

      const ticketKanal = await guild.channels
        .create({
          name: kanalAdi,
          type: ChannelType.GuildText,
          topic: `Destek Talebi | Açan: ${interaction.user.tag} (${interaction.user.id})`,
          permissionOverwrites
        })
        .catch(() => null);

      if (!ticketKanal) {
        return interaction.reply({
          content: '❌ Destek kanalı oluşturulamadı; bota **Kanalları Yönet** yetkisi ver.',
          ephemeral: true
        });
      }

      const kapatRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('destek_ticket_kapat_btn')
          .setLabel('Talebi Kapat')
          .setEmoji('🔒')
          .setStyle(ButtonStyle.Danger)
      );

      const ticketEmbed = new EmbedBuilder()
        .setTitle('🎫 Destek Talebi Açıldı')
        .setColor(0x00ae86)
        .setDescription(
          [
            `Merhaba ${interaction.user}, destek talebin oluşturuldu.`,
            'Sorununu veya sorunun detayını buraya yazabilirsin; yetkililer ve bot sahipleri en kısa sürede dönüş yapacaktır.'
          ].join('\n')
        );

      await ticketKanal.send({
        content: `${interaction.user}`,
        embeds: [ticketEmbed],
        components: [kapatRow]
      });

      return interaction.reply({
        content: `✅ Destek kanalın açıldı: ${ticketKanal}`,
        ephemeral: true
      });
    }

    if (interaction.customId === 'destek_ticket_kapat_btn') {
      const channel = interaction.channel;
      if (!channel) return;

      const yetkiliMi =
        isBotOwner(interaction.user.id) ||
        interaction.member?.permissions?.has(PermissionFlagsBits.ManageChannels) ||
        channel.topic?.includes(interaction.user.id);

      if (!yetkiliMi) {
        return interaction.reply({
          content: 'Bu destek talebini kapatma yetkin yok.',
          ephemeral: true
        });
      }

      await interaction.reply({ content: '🔒 Destek talebi 3 saniye içinde kapatılıyor...' });
      await beklet(3000);
      await channel.delete().catch(() => {});
      return;
    }
  }

  // Öneri ve Şikayet Modal gönderimleri (Herkese açık)
  if (interaction.isModalSubmit()) {
    if (interaction.customId === 'oneri_soyle_modal') {
      const oneriMetni = interaction.fields.getTextInputValue('oneri_metni').trim();
      const sunucuAdi = interaction.guild ? interaction.guild.name : 'DM';

      onerilerListesi.push({
        kullaniciTag: interaction.user.tag,
        kullaniciId: interaction.user.id,
        sunucu: sunucuAdi,
        metin: oneriMetni,
        zaman: new Date()
      });

      await ownerlaraBildirimGonder(
        [
          '💡 **Yeni Öneri Geldi!**',
          `• **Gönderen:** ${interaction.user.tag} (\`${interaction.user.id}\`)`,
          `• **Sunucu:** ${sunucuAdi}`,
          `• **Öneri:** ${oneriMetni}`
        ].join('\n')
      );

      return interaction.reply({
        content: '✅ Önerin alındı ve bot sahiplerine iletildi. Teşekkürler!',
        ephemeral: true
      });
    }

    if (interaction.customId === 'sikayet_soyle_modal') {
      const sikayetMetni = interaction.fields.getTextInputValue('sikayet_metni').trim();
      const sunucuAdi = interaction.guild ? interaction.guild.name : 'DM';

      sikayetlerListesi.push({
        kullaniciTag: interaction.user.tag,
        kullaniciId: interaction.user.id,
        sunucu: sunucuAdi,
        metin: sikayetMetni,
        zaman: new Date()
      });

      await ownerlaraBildirimGonder(
        [
          '🚨 **Yeni Şikayet Geldi!**',
          `• **Gönderen:** ${interaction.user.tag} (\`${interaction.user.id}\`)`,
          `• **Sunucu:** ${sunucuAdi}`,
          `• **Şikayet:** ${sikayetMetni}`
        ].join('\n')
      );

      return interaction.reply({
        content: '✅ Şikayetin alındı ve bot sahiplerine iletildi.',
        ephemeral: true
      });
    }
  }

  // Sadece Bot Sahiplerine Özel DM Panel Butonları ve Modalı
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
    const icerik = (message.content || '').trim().toLowerCase();

    if (isBotOwner(message.author.id)) {
      if (icerik === `${PREFIX}panel` || icerik === 'panel') {
        const gitti = await tekKullaniciyaPanelGonder(message.author.id);
        if (!gitti) {
          await message.reply('❌ Panel gönderilemedi; DM izinlerini kontrol et.').catch(() => {});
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

  // .öneripanel komutu
  if (command === 'öneripanel' || command === 'oneripanel') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild) && !isBotOwner(message.author.id)) {
      return message.reply('Bu paneli kurmak için sunucuyu yönet yetkin yok.');
    }

    const embed = new EmbedBuilder()
      .setTitle('💡 Öneri Paneli')
      .setColor(0x00ae86)
      .setDescription('Bot veya sunucu hakkındaki fikirlerini paylaşmak için aşağıdaki **Önerinizi Söyleyin** butonuna basabilirsin.');

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('oneri_soyle_btn')
        .setLabel('Önerinizi Söyleyin')
        .setEmoji('💡')
        .setStyle(ButtonStyle.Success)
    );

    await message.channel.send({ embeds: [embed], components: [row] });
    return message.delete().catch(() => {});
  }

  // .şikayetpanel komutu
  if (command === 'şikayetpanel' || command === 'sikayetpanel') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild) && !isBotOwner(message.author.id)) {
      return message.reply('Bu paneli kurmak için sunucuyu yönet yetkin yok.');
    }

    const embed = new EmbedBuilder()
      .setTitle('🚨 Şikayet Paneli')
      .setColor(0xff0000)
      .setDescription('Karşılaştığın bir sorunu veya şikayeti bildirmek için aşağıdaki **Şikayetinizi Söyleyin** butonuna basabilirsin.');

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('sikayet_soyle_btn')
        .setLabel('Şikayetinizi Söyleyin')
        .setEmoji('🚨')
        .setStyle(ButtonStyle.Danger)
    );

    await message.channel.send({ embeds: [embed], components: [row] });
    return message.delete().catch(() => {});
  }

  // .destekpanel komutu
  if (command === 'destekpanel') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild) && !isBotOwner(message.author.id)) {
      return message.reply('Bu paneli kurmak için sunucuyu yönet yetkin yok.');
    }

    const embed = new EmbedBuilder()
      .setTitle('🎫 Destek Paneli')
      .setColor(0x5865f2)
      .setDescription('Yardıma ihtiyacın varsa aşağıdaki **Destek Talebi Aç** butonuna basarak özel destek kanalını açabilirsin.');

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('destek_ticket_ac_btn')
        .setLabel('Destek Talebi Aç')
        .setEmoji('🎫')
        .setStyle(ButtonStyle.Primary)
    );

    await message.channel.send({ embeds: [embed], components: [row] });
    return message.delete().catch(() => {});
  }

  // Sadece bot sahiplerine özel: paneli DM'ye gönderme
  if (command === 'panel') {
    if (!isBotOwner(message.author.id)) return;
    const gitti = await tekKullaniciyaPanelGonder(message.author.id);
    return message.reply(
      gitti
        ? '✅ Kontrol paneli DM kutuna gönderildi.'
        : '❌ DM kutuna mesaj gönderilemedi; botla ortak sunucuda olduğundan ve DM izinlerinin açık olduğundan emin ol.'
    );
  }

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
        .edit(`✅ DM gö