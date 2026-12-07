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

function olusturAktivlikEmbed() {
  const cevrimiciMi = Boolean(client.isReady() && client.ws.status === 0);
  const ping = Math.max(0, Math.round(client.ws.ping));
  const calismaSuresi = formatSure(client.uptime || 0);
  const yenilemeZamani = new Date().toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  return new EmbedBuilder()
    .setTitle('⚡ CANLI BOT AKTİVLİK DURUMU')
    .setColor(cevrimiciMi ? 0x00ff88 : 0xff0000)
    .setDescription(
      [
        cevrimiciMi ? '🟢 **Durum:** Çevrimiçi (Aktif)' : '🔴 **Durum:** Çevrimdışı / Bağlanıyor',
        `📡 **Ping / Gecikme:** **${ping} ms**`,
        `⏱️ **Aktif Kalma Süresi:** **${calismaSuresi}**`,
        `🔄 **Yenileme Hızı:** Her **3 saniyede** bir`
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
      '• **Mesajları Gör:** Bota gelen özel mesajları listele.'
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
        .setStyle(TextInputStyle.Paragraph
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
          `✨ **[Botu eklemek için tıklayın](${BOT_INVITE_URL})**`
        ].join('\n')
      );

    const inviteRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel('Botu eklemek için tıklayın')
        .setStyle(ButtonStyle.Link)
        .setURL(BOT_INVITE_URL)
    );

    return message.reply({ embeds: [inviteEmbed], components: [inviteRow] });
  }

  if (command === 'aktivlik' || command === 'canli') {
    const canliMesaj = await message.channel.send({ embeds: [olusturAktivlikEmbed()] }).catch(() => null);
    if (!canliMesaj) return;

    let sayac = 0;
    const interval = setInterval(async () => {
      sayac++;
      if (sayac > 1200) {
        clearInterval(interval);
        return;
      }
      await canliMesaj.edit({ embeds: [olusturAktivlikEmbed()] }).catch(() => {
        clearInterval(interval);
      });
    }, 3000);

    return;
  }

  if (command === 'öneripanel' || command === 'oneripanel') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageGuild) && !isBotOwner(message.author.id)) {
      return message.reply('Bu paneli kurmak
