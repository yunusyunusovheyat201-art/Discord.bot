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
const WEBSITE_URL = 'https://nivanexus.vercel.app';
const BOT_INVITE_URL =
  'https://discord.com/oauth2/authorize?client_id=1579098762679287882&scope=bot%20applications.commands&permissions=8866461766385663';
const BOT_OWNER_IDS = new Set([
  '1558120868129804294',
  '1578001078593654830',
  '1495106035369644092'
]);

const kufurKelimeler = [
  'amk', 'aq', 'orospu', 'piç', 'pic', 'siktir', 'sik',
  'yarrak', 'ibne', 'göt', 'got', 'kahpe', 'şerefsiz',
  'serefsiz', 'mal', 'salak', 'aptal'
];

const kufurAktifSunucular = new Set();
const saAsAktifSunucular = new Set();
const gelenDmKutusu = [];
const onerilerListesi = [];
const sikayetlerListesi = [];
const aktifSayiOyunlari = new Map();

const beklet = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function formatSure(ms) {
  const toplamSan = Math.floor(ms / 1000);
  const saat = Math.floor(toplamSan / 3600);
  const dakika = Math.floor((toplamSan % 3600) / 60);
  const saniye = toplamSan % 60;
  return `${saat}sa ${dakika}dk ${saniye}sn`;
}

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

function olusturAktiflikEmbed() {
  const cevrimiciMi = Boolean(client.isReady() && client.ws.status === 0);
  const ping = Math.max(0, Math.round(client.ws.ping));
  const calismaSuresi = formatSure(client.uptime || 0);
  const yenilemeZamani = new Date().toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  return new EmbedBuilder()
    .setTitle('⚡ CANLI BOT AKTİFLİK DURUMU')
    .setColor(cevrimiciMi ? 0x00ff88 : 0xff0000)
    .setDescription(
      [
        cevrimiciMi ? '🟢 **Durum:** Çevrimiçi (Aktif)' : '🔴 **Durum:** Çevrimdışı / Bağlanıyor',
        `📡 **Ping / Gecikme:** **${ping} ms**`,
        `⏱️ **Aktif Kalma Süresi:** **${calismaSuresi}**`,
        `🔄 **Yenileme Hızı:** Her **3 saniyede** bir`,
        `🌐 **Web Sitesi:** [nivanexus.vercel.app](${WEBSITE_URL})`
      ].join('\n')
    )
    .setFooter({ text: `Son güncelleme: ${yenilemeZamani}` });
}

function olusturOwnerPanel() {
  const embed = new EmbedBuilder()
    .setTitle('🎛️ Bot Sahibi DM Kontrol Paneli')
    .setColor(0x00ae86)
    .setDescription(
      'Komut yazmadan buradan işlem yapabilirsin:\n\n' +
      '• **Mesaj At:** Hedef kullanıcının ID\'sini ve mesajını girip DM gönder.\n' +
      '• **Mesajları Gör:** Bota gelen özel mesajları listele.\n' +
      `• **Site:** [nivanexus.vercel.app](${WEBSITE_URL})`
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
  if (!user) return false;
  return user.send(olusturOwnerPanel()).then(() => true).catch(() => false);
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
      await ownerUser.send(icerik).catch(() => {});
      await beklet(300);
    }
  }
}

client.once('ready', async () => {
  console.log(`Bot aktif: ${client.user.tag}`);
  client.user.setActivity('nivanexus.vercel.app', { type: ActivityType.Playing });
  await ownerlaraPanelGonder();
});

client.on('interactionCreate', async (interaction) => {
  if (interaction.isButton()) {
    if (interaction.customId === 'oneri_soyle_btn') {
      const modal = new ModalBuilder().setCustomId('oneri_soyle_modal').setTitle('Önerinizi Söyleyin');
      const oneriInput = new TextInputBuilder()
        .setCustomId('oneri_metni')
        .setLabel('Bot veya sunucu hakkındaki önerin')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);
      modal.addComponents(new ActionRowBuilder().addComponents(oneriInput));
      return interaction.showModal(modal);
    }

    if (interaction.customId === 'sikayet_soyle_btn') {
      const modal = new ModalBuilder().setCustomId('sikayet_soyle_modal').setTitle('Şikayetinizi Söyleyin');
      const sikayetInput = new TextInputBuilder()
        .setCustomId('sikayet_metni')
        .setLabel('Şikayet veya bildirmek istediğin konu')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);
      modal.addComponents(new ActionRowBuilder().addComponents(sikayetInput));
      return interaction.showModal(modal);
    }

    if (interaction.customId === 'destek_ticket_ac_btn') {
      const guild = interaction.guild;
      if (!guild) return;

      const temizAd = interaction.user.username.toLowerCase().replace(/[^a-z0-9-_]/g, '').slice(0, 18) || 'uye';
      const kanalAdi = `ticket-${temizAd}-${interaction.user.id.slice(-4)}`;

      const mevcutKanal = guild.channels.cache.find((ch) => ch.name === kanalAdi);
      if (mevcutKanal) {
        return interaction.reply({ content: `🎫 Zaten açık bir destek talebin var: ${mevcutKanal}`, ephemeral: true });
      }

      const permissionOverwrites = [
        { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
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
        return interaction.reply({ content: '❌ Destek kanalı açılamadı; bota Kanalları Yönet yetkisi ver.', ephemeral: true });
      }

      const kapatRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('destek_ticket_kapat_btn').setLabel('Talebi Kapat').setEmoji('🔒').setStyle(ButtonStyle.Danger)
      );

      const ticketEmbed = new EmbedBuilder()
        .setTitle('🎫 Destek Talebi Açıldı')
        .setColor(0x00ae86)
        .setDescription(`Merhaba ${interaction.user}, destek talebin açıldı. Sorununu buraya yazabilirsin.`);

      await ticketKanal.send({ content: `${interaction.user}`, embeds: [ticketEmbed], components: [kapatRow] });
      return interaction.reply({ content: `✅ Destek kanalın açıldı: ${ticketKanal}`, ephemeral: true });
    }

    if (interaction.customId === 'destek_ticket_kapat_btn') {
      const channel = interaction.channel;
      if (!channel) return;
      const yetkiliMi =
        isBotOwner(interaction.user.id) ||
        interaction.member?.permissions?.has(PermissionFlagsBits.ManageChannels) ||
        channel.topic?.includes(interaction.user.id);

      if (!yetkiliMi) {
        return interaction.reply({ content: 'Bu destek talebini kapatma yetkin yok.', ephemeral: true });
      }

      await interaction.reply({ content: '🔒 Destek talebi 3 saniye içinde kapatılıyor...' });
      await beklet(3000);
      await channel.delete().catch(() => {});
      return;
    }
  }

  if (interaction.isModalSubmit()) {
    if (interaction.customId === 'oneri_soyle_modal') {
      const oneriMetni = interaction.fields.getTextInputValue('oneri_metni').trim();
      const sunucuAdi = interaction.guild ? interaction.guild.name : 'DM';
      onerilerListesi.push({ kullaniciTag: interaction.user.tag, kullaniciId: interaction.user.id, sunucu: sunucuAdi, metin: oneriMetni, zaman: new Date() });

      await ownerlaraBildirimGonder(
        `💡 **Yeni Öneri Geldi!**\n• **Gönderen:** ${interaction.user.tag} (\`${interaction.user.id}\`)\n• **Sunucu:** ${sunucuAdi}\n• **Öneri:** ${oneriMetni}`
      );
      return interaction.reply({ content: '✅ Önerin alındı ve bot sahiplerine iletildi.', ephemeral: true });
    }

    if (interaction.customId === 'sikayet_soyle_modal') {
      const sikayetMetni = interaction.fields.getTextInputValue('sikayet_metni').trim();
      const sunucuAdi = interaction.guild ? interaction.guild.name : 'DM';
      sikayetlerListesi.push({ kullaniciTag: interaction.user.tag, kullaniciId: interaction.user.id, sunucu: sunucuAdi, metin: sikayetMetni, zaman: new Date() });

      await ownerlaraBildirimGonder(
        `🚨 **Yeni Şikayet Geldi!**\n• **Gönderen:** ${interaction.user.tag} (\`${interaction.user.id}\`)\n• **Sunucu:** ${sunucuAdi}\n• **Şikayet:** ${sikayetMetni}`
      );
      return interaction.reply({ content: '✅ Şikayetin alındı ve bot sahiplerine iletildi.', ephemeral: true });
    }
  }

  if (!isBotOwner(interaction.user.id)) {
    if (interaction.isButton() || interaction.isModalSubmit()) {
      return interaction.reply({ content: 'Bu panel sadece bot sahiplerine özeldir.', ephemeral: true }).catch(() => {});
    }
    return;
  }

  if (interaction.isButton()) {
    if (interaction.customId === 'owner_mesaj_at_btn') {
      const modal = new ModalBuilder().setCustomId('owner_mesaj_at_modal').setTitle('DM Mesaj Gönder');
      const hedefIdInput = new TextInputBuilder().setCustomId('hedef_kullanici_id').setLabel('Hedef Kullanıcı ID').setStyle(TextInputStyle.Short).setRequired(true);
      const mesajIcerikInput = new TextInputBuilder().setCustomId('gonderilecek_mesaj').setLabel('Gönderilecek Mesaj').setStyle(TextInputStyle.Paragraph).setRequired(true);
      modal.addComponents(new ActionRowBuilder().addComponents(hedefIdInput), new ActionRowBuilder().addComponents(mesajIcerikInput));
      return interaction.showModal(modal);
    }

    if (interaction.customId === 'owner_mesajlari_gor_btn') {
      if (gelenDmKutusu.length === 0) {
        return interaction.reply({ content: '📭 Bota henüz gelen DM mesajı yok.' });
      }
      const sonMesajlar = gelenDmKutusu.slice(-15).reverse();
      const satirlar = sonMesajlar.map((item, idx) => {
        const saat = item.zaman.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
        return `**${idx + 1}.** **${item.gonderenTag}** (\`${item.gonderenId}\`) — *${saat}*\n> ${item.mesaj}`;
      });
      const listeEmbed = new EmbedBuilder().setTitle(`📬 Bota Gelen Mesajlar (${gelenDmKutusu.length})`).setColor(0x00ae86).setDescription(satirlar.join('\n\n').slice(0, 4000));
      return interaction.reply({ embeds: [listeEmbed] });
    }
  }

  if (interaction.isModalSubmit() && interaction.customId === 'owner_mesaj_at_modal') {
    const hedefId = interaction.fields.getTextInputValue('hedef_kullanici_id').trim();
    const gonderilecekMesaj = interaction.fields.getTextInputValue('gonderilecek_mesaj').trim();
    const hedefKullanici = await client.users.fetch(hedefId).catch(() => null);
    if (!hedefKullanici) return interaction.reply({ content: '❌ Bu ID ile kullanıcı bulunamadı.' });

    const gonderildi = await hedefKullanici.send(gonderilecekMesaj).then(() => true).catch(() => false);
    if (!gonderildi) return interaction.reply({ content: `❌ **${hedefKullanici.tag}** kullanıcısına DM gönderilemedi.` });
    return interaction.reply({ content: `✅ **${hedefKullanici.tag}** (\`${hedefKullanici.id}\`) kullanıcısına DM gönderildi.` });
  }
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  if (!message.guild) {
    const icerik = (message.content || '').trim().toLowerCase();
    if (isBotOwner(message.author.id)) {
      if (icerik === `${PREFIX}panel` || icerik === 'panel') {
        const gitti = await tekKullaniciyaPanelGonder(message.author.id);
        if (!gitti) await message.reply('❌ Panel gönderilemedi; DM izinlerini kontrol et.').catch(() => {});
      }
      return;
    }

    const ekler = message.attachments.size ? `\nEkler: ${message.attachments.map((a) => a.url).join(', ')}` : '';
    const tamMesaj = `${message.content || '(boş mesaj)'}${ekler}`;
    gelenDmKutusu.push({ gonderenTag: message.author.tag, gonderenId: message.author.id, mesaj: tamMesaj, zaman: new Date() });

    await ownerlaraBildirimGonder(`📥 **Bota Yeni DM Geldi!**\n• **Gönderen:** ${message.author.tag} (\`${message.author.id}\`)\n• **Mesaj:** ${tamMesaj}`);
    return;
  }

  const icerikKucuk = message.content.toLowerCase().trim();

  // Aktif sayı tutma oyunu varsa ve kullanıcı sayı yazdıysa tahmin olarak işle
  const oyunAnahtari = `${message.guild.id}:${message.author.id}`;
  const mevcutOyun = aktifSayiOyunlari.get(oyunAnahtari);
  if (mevcutOyun && mevcutOyun.channelId === message.channel.id && !icerikKucuk.startsWith(PREFIX)) {
    if (/^\d+$/.test(icerikKucuk)) {
      const tahmin = parseInt(icerikKucuk, 10);
      mevcutOyun.kalanHak -= 1;

      if (tahmin === mevcutOyun.hedefSayi) {
        clearTimeout(mevcutOyun.timeout);
        aktifSayiOyunlari.delete(oyunAnahtari);
        return message.reply(
          `🎉 **Tebrikler ${message.author.username}!** Tuttuğum sayı **${mevcutOyun.hedefSayi}** idi ve **kazandın**!`
        );
      }

      if (mevcutOyun.kalanHak <= 0) {
        const dogruSayi = mevcutOyun.hedefSayi;
        clearTimeout(mevcutOyun.timeout);
        aktifSayiOyunlari.delete(oyunAnahtari);
        return message.reply(
          `❌ **3 tahmin hakkın da bitti!** Tuttuğum sayı **${dogruSayi}** idi. Tekrar oynamak için \`.sayıtut\` yazabilirsin.`
        );
      }

      const yonlendirme = tahmin < mevcutOyun.hedefSayi ? '📈 Daha **büyük** bir sayı dene!' : '📉 Daha **küçük** bir sayı dene!';
      return message.reply(
        `❌ Yanlış tahmin! ${yonlendirme} Kalan tahmin hakkın: **${mevcutOyun.kalanHak}**`
      );
    }
  }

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
      if (!silindi) return message.channel.send('⚠️ Küfür mesajını silemedim; bota Mesajları Yönet yetkisi ver.').catch(() => {});
      await message.channel.send(`${message.author}, bu sunucuda küfür engeli açık!`).catch(() => {});
      return;
    }
  }

  if (saAsAktifSunucular.has(message.guild.id) && icerikKucuk === 'sa') {
    return message.reply('Aleyküm selam, hoş geldin!');
  }

  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
  const command = args.shift()?.toLowerCase();
  if (!command) return;

  if (command === 'botekle' || command === 'davet') {
    const inviteEmbed = new EmbedBuilder()
      .setTitle('🚀 Botu Sunucuna Ekle')
      .setColor(0xff0055)
      .setDescription(
        [
          'Botu kendi sunucuna davet etmek için aşağıdaki bağlantıya basabilirsin:',
          '',
          `✨ **[Botu eklemek için tıklayın](${BOT_INVITE_URL})**`,
          `🌐 **[Web Sitesi: nivanexus.vercel.app](${WEBSITE_URL})**`
        ].join('\n')
      );

    const inviteRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel('Botu eklemek için tıklayın')
        .setStyle(ButtonStyle.Link)
        .setURL(BOT_INVITE_URL),
      new ButtonBuilder()
        .setLabel('Web Sitesi')
        .setStyle(ButtonStyle.Link)
        .setURL(WEBSITE_URL)
    );

    return message.reply({ embeds: [inviteEmbed], components: [inviteRow] });
  }

  if (command === 'aktiflik' || command === 'canli') {
    const canliMesaj = await message.channel.send({ embeds: [olusturAktiflikEmbed()] }).catch(() => null);
    if (!canliMesaj) return;

    let sayac = 0;
    const interval = setInterval(async () => {
      sayac++;
      if (sayac > 1200) {
        clearInterval(interval);
        return;
      }
      await canliMesaj.edit({ embeds: [olusturAktiflikEmbed()] }).catch(() => {
        clearInterval(interval);
      });
    }, 3000);

    return;
  }

  if (command === 'hizmetler') {
    const sunucular = [...client.guilds.cache.values()];
    const toplamSunucu = sunucular.length;

    let enCokSunucu = null;
    for (const g of sunucular) {
      const mevcutSayi = g.memberCount || 0;
      if (!enCokSunucu || mevcutSayi > (enCokSunucu.memberCount || 0)) {
        enCokSunucu = g;
      }
    }

    const enCokSatir = enCokSunucu
      ? `**${enCokSunucu.name}** (\`${enCokSunucu.id}\`) — **${enCokSunucu.memberCount || 0}** üye`
      : 'Bilgi bulunamadı';

    const hizmetEmbed = new EmbedBuilder()
      .setTitle('📊 NivaNexus Hizmet Özeti')
      .setColor(0x00ae86)
      .setDescription(
        [
          `🌐 **Aktif Sunucu Sayısı:** **${toplamSunucu}**`,
          `🏆 **En Çok Üyeli / Aktif Tutulan Sunucu:** ${enCokSatir}`,
          `🔗 **Web Sitesi:** [nivanexus.vercel.app](${WEBSITE_URL})`
        ].join('\n')
      );

    return message.reply({ embeds: [hizmetEmbed] });
  }

  if (command === 'hizmetlersw') {
    const sunucular = [...client.guilds.cache.values()];
    if (sunucular.length === 0) {
      return message.reply('Bot şu anda hiçbir sunucuda görünmüyor.');
    }

    const listeSatirlari = sunucular.map((g, index) => {
      const uyeSayisi = g.memberCount || 0;
      return `**${index + 1}.** **${g.name}** (\`${g.id}\`) — **${uyeSayisi}** üye`;
    });

    const swEmbed = new EmbedBuilder()
      .setTitle(`📋 Botun Bulunduğu Sunucular (${sunucular.length})`)
      .setColor(0x5865f2)
      .setDescription(listeSatirlari.join('\n').slice(0, 4000))
      .setFooter({ text: 'nivanexus.vercel.app' });

    return message.reply({ embeds: [swEmbed] });
  }

  if (command === 'öneripanel' || command === 'oneripanel') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild) && !isBotOwner(message.author.id)) {
      return message.reply('Bu paneli kurmak için sunucuyu yönet yetkin yok.');
    }
    const embed = new EmbedBuilder().setTitle('💡 Öneri Paneli').setColor(0x00ae86).setDescription('Önerini paylaşmak için **Önerinizi Söyleyin** butonuna bas.');
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('oneri_soyle_btn').setLabel('Önerinizi Söyleyin').setEmoji('💡').setStyle(ButtonStyle.Success)
    );
    await message.channel.send({ embeds: [embed], components: [row] });
    return message.delete().catch(() => {});
  }

  if (command === 'şikayetpanel' || command === 'sikayetpanel') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild) && !isBotOwner(message.author.id)) {
      return message.reply('Bu paneli kurmak için sunucuyu yönet yetkin yok.');
    }
    const embed = new EmbedBuilder().setTitle('🚨 Şikayet Paneli').setColor(0xff0000).setDescription('Şikayetini bildirmek için **Şikayetinizi Söyleyin** butonuna bas.');
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('sikayet_soyle_btn').setLabel('Şikayetinizi Söyleyin').setEmoji('🚨').setStyle(ButtonStyle.Danger)
    );
    await message.channel.send({ embeds: [embed], components: [row] });
    return message.delete().catch(() => {});
  }

  if (command === 'destekpanel') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild) && !isBotOwner(message.author.id)) {
      return message.reply('Bu paneli kurmak için sunucuyu yönet yetkin yok.');
    }
    const embed = new EmbedBuilder().setTitle('🎫 Destek Paneli').setColor(0x5865f2).setDescription('Özel destek kanalı açmak için **Destek Talebi Aç** butonuna bas.');
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('destek_ticket_ac_btn').setLabel('Destek Talebi Aç').setEmoji('🎫').setStyle(ButtonStyle.Primary)
    );
    await message.channel.send({ embeds: [embed], components: [row] });
    return message.delete().catch(() => {});
  }

  if (command === 'panel') {
    if (!isBotOwner(message.author.id)) return;
    const gitti = await tekKullaniciyaPanelGonder(message.author.id);
    return message.reply(gitti ? '✅ Kontrol paneli DM kutuna gönderildi.' : '❌ DM kutuna mesaj gönderilemedi.');
  }

  if (command === 'dm') {
    if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('Bu komutu sadece **Yönetici** yetkisine sahip kişiler kullanabilir.');
    }
    const hedef = args[0]?.toLowerCase();
    if (!hedef) return message.reply('Kullanım: `.dm @kullanıcı <mesaj>` veya `.dm herkes <mesaj>`');

    if (hedef === 'herkes' || hedef === 'everyone') {
      const duyuruMesaji = args.slice(1).join(' ').trim();
      if (!duyuruMesaji) return message.reply('Herkese gönderilecek mesajı yazmalısın.');

      const durumMesaji = await message.reply('📨 Sunucudaki üyelere DM gönderimi başlatıldı...');
      await message.guild.members.fetch().catch(() => {});

      const uyeler = message.guild.members.cache.filter((m) => !m.user.bot);
      let basarili = 0;
      let basarisiz = 0;

      for (const [, uye] of uyeler) {
        const gonderildi = await uye.send(`📩 **${message.guild.name}** sunucusundan mesaj:\n\n${duyuruMesaji}`).then(() => true).catch(() => false);
        if (gonderildi) basarili++;
        else basarisiz++;
        await beklet(800);
      }

      return durumMesaji.edit(`✅ DM gönderimi tamamlandı.\n• Gönderilen: **${basarili}** kişi\n• Gönderilemeyen: **${basarisiz}** kişi`).catch(() => {});
    }

    const etiketlenenUyeler = message.mentions.members;
    if (!etiketlenenUyeler || etiketlenenUyeler.size === 0) return message.reply('Geçerli bir kullanıcı etiketle veya `herkes` yaz.');

    const ozelMesaj = message.content.replace(new RegExp(`^\\${PREFIX}dm\\s+`, 'i'), '').replace(/<@!?\d+>/g, '').trim();
    if (!ozelMesaj) return message.reply('Göndermek istediğin mesajı yazmalısın.');

    let basarili = 0;
    let basarisiz = 0;

    for (const [, uye] of etiketlenenUyeler) {
      if (uye.user.bot) continue;
      const gonderildi = await uye.send(`📩 **${message.guild.name}** sunucusundan mesaj:\n\n${ozelMesaj}`).then(() => true).catch(() => false);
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
        { name: 'Sunucuya Katılım', value: member && member.joinedAt ? member.joinedAt.toLocaleDateString('tr-TR') : 'Bilinmiyor', inline: false }
      );
    message.reply({ embeds: [embed] });
  } else if (command === 'sil') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) return message.reply('Mesajları silme yetkin yok.');
    const count = parseInt(args[0], 10);
    if (!count || count < 1 || count > 100) return message.reply('1 ile 100 arasında bir sayı gir.');
    const silinenler = await message.channel.bulkDelete(count, true).catch(() => null);
    if (!silinenler) return message.reply('Mesajları silemedim.');
    message.channel.send(`🧹 **${silinenler.size}** mesaj silindi.`).catch(() => {});
  } else if (command === 'ban') {
    if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) return message.reply('Üye yasaklama yetkin yok.');
    const member = message.mentions.members.first();
    if (!member) return message.reply('Yasaklanacak kullanıcıyı etiketle.');
    await member.ban().catch(() => message.reply('Yasaklayamadım.'));
    message.reply(`${member.user.tag} sunucudan yasaklandı.`);
  } else if (command === 'kick') {
    if (!message.member.permissions.has(PermissionFlagsBits.KickMembers)) return message.reply('Üye atma yetkin yok.');
    const member = message.mentions.members.first();
    if (!member) return message.reply('Atılacak kullanıcıyı etiketle.');
    await member.kick().catch(() => message.reply('Atamadım.'));
    message.reply(`${member.user.tag} sunucudan atıldı.`);
  } else if (command === 'küfür-aç' || command === 'kufur-ac') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) return message.reply('Sunucuyu yönet yetkin yok.');
    kufurAktifSunucular.add(message.guild.id);
    message.reply('✅ Küfür engel sistemi **açıldı**.');
  } else if (command === 'küfür-kapa' || command === 'kufur-kapa') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) return message.reply('Sunucuyu yönet yetkin yok.');
    kufurAktifSunucular.delete(message.guild.id);
    message.reply('❌ Küfür engel sistemi **kapatıldı**.');
  } else if (command === 'sa-as') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) return message.reply('Sunucuyu yönet yetkin yok.');
    const secim = args[0]?.toLowerCase();
    if (secim === 'aç' || secim === 'ac') {
      saAsAktifSunucular.add(message.guild.id);
      return message.reply('✅ SA-AS sistemi **açıldı**.');
    }
    if (secim === 'kapa' || secim === 'kapat') {
      saAsAktifSunucular.delete(message.guild.id);
      return message.reply('❌ SA-AS sistemi **kapatıldı**.');
    }
    return message.reply('Kullanım: `.sa-as aç` veya `.sa-as kapa`');
  } else if (command === 'sunucu' || command === 'istatistikler' || command === 'istatistik') {
    const totalMembers = message.guild.memberCount;
    const botCount = message.guild.members.cache.filter((m) => m.user.bot).size;
    const createdDate = message.guild.createdAt ? message.guild.createdAt.toLocaleDateString('tr-TR') : 'Bilinmiyor';
    const statsEmbed = new EmbedBuilder()
      .setTitle(`📊 ${message.guild.name} - Sunucu İstatistikleri`)
      .setColor(0x00ae86)
      .setThumbnail(message.guild.iconURL({ dynamic: true, size: 1024 }))
      .addFields(
        { name: 'Sunucu Adı', value: message.guild.name, inline: true },
        { name: 'Sunucu ID', value: message.guild.id, inline: true },
        { name: 'Toplam Üye', value: `${totalMembers}`, inline: true },
        { name: 'Bot Sayısı', value: `${botCount}`, inline: true },
        { name: 'Kuruluş Tarihi', value: createdDate, inline: true },
        { name: 'Bot Gecikmesi', value: `${Math.round(client.ws.ping)}ms`, inline: true }
      );
    message.reply({ embeds: [statsEmbed] });
  } else if (command === 'swlogo' || command === 'logo') {
    const logoUrl = message.guild.iconURL({ dynamic: true, size: 1024 });
    if (!logoUrl) return message.reply('Bu sunucunun logosu bulunmuyor.');
    const logoEmbed = new EmbedBuilder().setTitle(`🖼️ ${message.guild.name} Sunucu Logosu`).setColor(0xff0000).setImage(logoUrl);
    message.reply({ embeds: [logoEmbed] });
  } else if (command === 'sayıtut' || command === 'sayitut') {
    const oyunAnahtari = `${message.guild.id}:${message.author.id}`;
    if (aktifSayiOyunlari.has(oyunAnahtari)) {
      return message.reply('🎲 Zaten devam eden bir sayı tutma oyunun var! Sohbete **1 ile 20** arasında bir sayı yazarak tahmin edebilirsin.');
    }

    const min = 1;
    const max = 20;
    const hedefSayi = Math.floor(Math.random() * (max - min + 1)) + min;

    const timeout = setTimeout(() => {
      const bitenOyun = aktifSayiOyunlari.get(oyunAnahtari);
      if (bitenOyun) {
        aktifSayiOyunlari.delete(oyunAnahtari);
        message.channel
          .send(`⌛ ${message.author}, sayı tutma oyununun süresi doldu! Tuttuğum sayı **${bitenOyun.hedefSayi}** idi.`)
          .catch(() => {});
      }
    }, 60000);

    aktifSayiOyunlari.set(oyunAnahtari, {
      channelId: message.channel.id,
      hedefSayi,
      kalanHak: 3,
      timeout
    });

    return message.reply(
      `🎯 **${min} ile ${max}** arasında bir sayı tuttum! Bulmak için **3** tahmin hakkın var. Sohbete doğrudan sayıyı yazabilirsin.`
    );
  } else if (command === 'eğlence' || command === 'eglence') {
    const funEmbed = new EmbedBuilder()
      .setTitle('🎮 EĞLENCE KOMUTLARI 🎮')
      .setColor(0xffa500)
      .setDescription(
        [
          'Prefix: **`.`**',
          '',
          '🎲 **`.zar`** — 1 ile 6 arası zar atar.',
          '🍀 **`.şans`** — Rastgele şans oranı gösterir.',
          '😄 **`.espri`** — Rastgele espri paylaşır.',
          '🎯 **`.sayıtut`** — 1-20 arası sayı tutma oyunu (3 tahmin hakkı).',
          '',
          'Ana menü için **`.yardım`** yazabilirsin.'
        ].join('\n')
      );
    message.reply({ embeds: [funEmbed] });
  } else if (command === 'zar') {
    message.reply(`🎲 Zar attın ve **${Math.floor(Math.random() * 6) + 1}** geldi!`);
  } else if (command === 'şans' || command === 'sans') {
    message.reply(`🍀 Bugünkü şans oranın: **%${Math.floor(Math.random() * 101)}**`);
  } else if (command === 'espri') {
    const espriler = ['Geçen gün taksi çevirdim, hâlâ dönüyor.', 'Yılanlardan en çok hangi yılan korkar? Cankurtaran yılan!'];
    message.reply(`😄 ${espriler[Math.floor(Math.random() * espriler.length)]}`);
  } else if (command === 'yardim' || command === 'yardım') {
    const helpEmbed = new EmbedBuilder()
      .setTitle('✨ YARDIM MENÜSÜ ✨')
      .setColor(0xff0000)
      .setDescription(
        [
          'Komut kategorileri ve görevleri aşağıdadır.',
          'Prefix: **`.`**',
          '',
          '🛡️ **Moderasyon Komutları** (Sunucu & üye yönetimi):',
          '• **`.ban @kullanıcı`** — Kullanıcıyı yasaklar.',
          '• **`.kick @kullanıcı`** — Kullanıcıyı sunucudan atar.',
          '• **`.sil <1-100>`** — Toplu mesaj siler.',
          '• **`.küfür-aç` / `.küfür-kapa`** — Küfür engelini açar/kapatır.',
          '• **`.sa-as aç/kapa`** — Selam yanıt sistemini ayarlar.',
          '',
          '👤 **Bilgi & Sunucu Komutları**:',
          '• **`.kullanıcı`** — Kullanıcı bilgilerini gösterir.',
          '• **`.istatistikler`** — Sunucu istatistiklerini listeler.',
          '• **`.swlogo`** — Sunucu logosunu gösterir.',
          '',
          '🎮 **Eğlence Komutları** (Oyun ve eğlence):',
          '• **`.eğlence`** — Eğlence komutlarını gösterir.',
          '• **`.sayıtut`** — 3 tahmin haklı sayı tutma oyunu başlatır.',
          '• **`.zar`**, **`.şans`**, **`.espri`** — Zar, şans oranı ve espri.',
          '',
          '📊 **Hizmet & Bot Durum Komutları**:',
          '• **`.hizmetler`** — Kaç sunucuda ve en çok hangi sunucuda aktif olduğunu gösterir.',
          '• **`.hizmetlersw`** — Botun bulunduğu sunucuları listeler.',
          '• **`.aktiflik`** — Canlı aktiflik ve ping durumunu gösterir.',
          '• **`.botekle`** — Davet ve site bağlantılarını verir.',
          '',
          `🔗 [Botu eklemek için tıklayın](${BOT_INVITE_URL})`,
          `🌐 [Web Sitesi: nivanexus.vercel.app](${WEBSITE_URL})`
        ].join('\n')
      );
    message.reply({ embeds: [helpEmbed] });
  } else if (command === 'moderasyon') {
    const modEmbed = new EmbedBuilder()
      .setTitle('🛡️ MODERASYON KOMUTLARI 🛡️')
      .setColor(0xff0000)
      .setDescription('Prefix: **`.`**\n\n🔨 **`.ban @kullanıcı`**\n👢 **`.kick @kullanıcı`**\n🧹 **`.sil <1-100>`**\n🚫 **`.küfür-aç`**\n✅ **`.küfür-kapa`**\n👋 **`.sa-as aç/kapa`**\n\nAna menü için **`.yardım`** yazabilirsin.');
    message.reply({ embeds: [modEmbed] });
  }
});

const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Bot aktif');
}).listen(PORT);

client.login(process.env.DISCORD_TOKEN);
