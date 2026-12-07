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
    if (!count || count < 1 || count > 100) {
      return message.reply('1 ile 100 arasında bir sayı gir. Örnek: `.sil 10`');
    }
    const silinenler = await message.channel.bulkDelete(count, true).catch(() => null);
    if (!silinenler) {
      return message.reply('Mesajları silemedim; bota **Mesajları Yönet** yetkisi ver veya mesajlar 14 günden eski olmasın.');
    }
    message.channel.send(`🧹 **${silinenler.size}** mesaj silindi.`).catch(() => {});
  } else if (command === 'ban') {
    if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) {
      return message.reply('Üye yasaklama yetkin yok.');
    }
    const member = message.mentions.members.first();
    if (!member) return message.reply('Yasaklanacak kullanıcıyı etiketle. Örnek: `.ban @kullanici`');
    await member.ban().catch(() => message.reply('Bu kullanıcıyı yasaklayamadım.'));
    message.reply(`${member.user.tag} sunucudan yasaklandı.`);
  } else if (command === 'kick') {
    if (!message.member.permissions.has(PermissionFlagsBits.KickMembers)) {
      return message.reply('Üye atma yetkin yok.');
    }
    const member = message.mentions.members.first();
    if (!member) return message.reply('Atılacak kullanıcıyı etiketle. Örnek: `.kick @kullanici`');
    await member.kick().catch(() => message.reply('Bu kullanıcıyı sunucudan atamadım.'));
    message.reply(`${member.user.tag} sunucudan atıldı.`);
  } else if (command === 'küfür-aç' || command === 'kufur-ac') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
      return message.reply('Bu komutu kullanmak için sunucuyu yönet yetkin yok.');
    }
    kufurAktifSunucular.add(message.guild.id);
    message.reply('✅ Küfür engel sistemi **açıldı**.');
  } else if (command === 'küfür-kapa' || command === 'kufur-kapa') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
      return message.reply('Bu komutu kullanmak için sunucuyu yönet yetkin yok.');
    }
    kufurAktifSunucular.delete(message.guild.id);
    message.reply('❌ Küfür engel sistemi **kapatıldı**.');
  } else if (command === 'sa-as') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
      return message.reply('Bu komutu kullanmak için sunucuyu yönet yetkin yok.');
    }
    const secim = args[0]?.toLowerCase();
    if (secim === 'aç' || secim === 'ac') {
      saAsAktifSunucular.add(message.guild.id);
      return message.reply('✅ SA-AS sistemi **açıldı**. Artık `sa` yazıldığında cevap vereceğim.');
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
    if (!logoUrl) {
      return message.reply('Bu sunucunun logosu bulunmuyor.');
    }
    const logoEmbed = new EmbedBuilder()
      .setTitle(`🖼️ ${message.guild.name} Sunucu Logosu`)
      .setColor(0xff0000)
      .setImage(logoUrl);

    message.reply({ embeds: [logoEmbed] });
  } else if (command === 'eğlence' || command === 'eglence') {
    const funEmbed = new EmbedBuilder()
      .setTitle('🎮 EĞLENCE KOMUTLARI 🎮')
      .setColor(0xffa500)
      .setDescription(
        [
          'Prefix: **`.`**',
          '',
          '🎲 **`.zar`** — 1 ile 6 arasında zar atar.',
          '🍀 **`.şans`** — Şans oranını ölçer.',
          '😄 **`.espri`** — Rastgele bir espri yapar.',
          '',
          'Ana menü için **`.yardım`** yazabilirsin.'
        ].join('\n')
      );

    message.reply({ embeds: [funEmbed] });
  } else if (command === 'zar') {
    const zarSonuc = Math.floor(Math.random() * 6) + 1;
    message.reply(`🎲 Zar attın ve **${zarSonuc}** geldi!`);
  } else if (command === 'şans' || command === 'sans') {
    const sansOrani = Math.floor(Math.random() * 101);
    message.reply(`🍀 Bugünkü şans oranın: **%${sansOrani}**`);
  } else if (command === 'espri') {
    const espriler = [
      'Geçen gün taksi çevirdim, hâlâ dönüyor.',
      'Adamın biri güneşe çıkmış, çok ısınmış; ayın birine çıkmış, ay ışığı vurmuş.',
      'Yılanlardan en çok hangi yılan korkar? Cankurtaran yılan!'
    ];
    const secilen = espriler[Math.floor(Math.random() * espriler.length)];
    message.reply(`😄 ${secilen}`);
  } else if (command === 'yardim' || command === 'yardım') {
    const helpEmbed = new EmbedBuilder()
      .setTitle('✨ YARDIM MENÜSÜ ✨')
      .setColor(0xff0000)
      .setDescription(
        [
          'Komutlarımı mı aradınız?',
          'Prefix: **`.`**',
          '',
          '🛡️ **`.moderasyon`**',
          '👤 **`.kullanıcı`**',
          '👋 **`.sa-as`**',
          '📊 **`.istatistikler`** (veya **`.sunucu`**)',
          '🎮 **`.eğlence`**',
          '🖼️ **`.swlogo`**',
          '',
          '[Botu eklemek için tıkla](https://discord.com/oauth2/authorize?client_id=1579098762679287882&scope=bot%20applications.commands&permissions=8866461766385663)'
        ].join('\n')
      );

    message.reply({ embeds: [helpEmbed] });
  } else if (command === 'moderasyon') {
    const modEmbed = new EmbedBuilder()
      .setTitle('🛡️ MODERASYON KOMUTLARI 🛡️')
      .setColor(0xff0000)
      .setDescription(
        [
          'Prefix: **`.`**',
          '',
          '🔨 **`.ban @kullanıcı`** — Kullanıcıyı sunucudan yasaklar.',
          '👢 **`.kick @kullanıcı`** — Kullanıcıyı sunucudan atar.',
          '🧹 **`.sil <1-100>`** — Belirtilen sayıda mesajı siler.',
          '🚫 **`.küfür-aç`** — Küfür engel sistemini açar.',
          '✅ **`.küfür-kapa`** — Küfür engel sistemini kapatır.',
          '👋 **`.sa-as aç/kapa`** — SA-AS sistemini açar veya kapatır.',
          '',
          'Ana menü için **`.yardım`** yazabilirsin.'
        ].join('\n')
      );

    message.reply({ embeds: [modEmbed] });
  }
});

const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Bot aktif');
}).listen(PORT);

client.login(process.env.DISCORD_TOKEN);
