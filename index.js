const http = require('http');
const { Client, GatewayIntentBits, PermissionFlagsBits, EmbedBuilder } = require('discord.js');

const PREFIX = '.';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ]
});

client.once('ready', () => {
  console.log(`Bot aktif: ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;
  if (!message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
  const command = args.shift().toLowerCase();

  if (command === 'ping') {
    message.reply(`Pong! Gecikmə: ${Math.round(client.ws.ping)}ms`);
  } else if (command === 'salam') {
    message.reply(`Salam, ${message.author.username}!`);
  } else if (command === 'userinfo') {
    const target = message.mentions.users.first() || message.author;
    const member = await message.guild.members.fetch(target.id).catch(() => null);
    const embed = new EmbedBuilder()
      .setTitle('İstifadəçi Məlumatı')
      .setColor(0x00ae86)
      .addFields(
        { name: 'Ad', value: target.username, inline: true },
        { name: 'ID', value: target.id, inline: true },
        { name: 'Qoşulma', value: member && member.joinedAt ? member.joinedAt.toDateString() : 'Bilinmir', inline: false }
      );
    message.reply({ embeds: [embed] });
  } else if (command === 'sil') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
      return message.reply('Bu əmr üçün mesajları silmə icazən yoxdur.');
    }
    const count = parseInt(args[0], 10);
    if (!count || count < 1 || count > 100) {
      return message.reply('1 ilə 100 arasında bir rəqəm yaz. Məsələn: `.sil 10`');
    }
    await message.channel.bulkDelete(count, true).catch(() => {});
    const msg = await message.channel.send(`${count} mesaj silindi.`).catch(() => null);
    if (msg) setTimeout(() => msg.delete().catch(() => {}), 3000);
  } else if (command === 'ban') {
    if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) {
      return message.reply('Ban etmək üçün icazən yoxdur.');
    }
    const member = message.mentions.members.first();
    if (!member) return message.reply('Banlanacaq istifadəçini etiketlə. Məsələn: `.ban @istifadeci`');
    await member.ban().catch(() => message.reply('Bu istifadəçini banlamaq olmadı.'));
    message.reply(`${member.user.tag} serverdən banlandı.`);
  } else if (command === 'kick') {
    if (!message.member.permissions.has(PermissionFlagsBits.KickMembers)) {
      return message.reply('Kick etmək üçün icazən yoxdur.');
    }
    const member = message.mentions.members.first();
    if (!member) return message.reply('Atılacaq istifadəçini etiketlə. Məsələn: `.kick @istifadeci`');
    await member.kick().catch(() => message.reply('Bu istifadəçini atmaq olmadı.'));
    message.reply(`${member.user.tag} serverdən atıldı.`);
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
          '⚙️ **`.ayarlanabilir komut`**',
          '📋 **`.kayıt-sistemi`**',
          '📊 **`.istatistik`**',
          '🎮 **`.eğlence`**',
          '💰 **`.ekonomi`**',
          '🎨 **`.logolar`**',
          '✉️ **`.geridönüş-öneri`** yazarak yaratıcıma DM atabilirsiniz.',
          '',
          '[Botu eklemek için tıkla](https://discord.com/oauth2/authorize?client_id=1579098762679287882&scope=bot%20applications.commands&permissions=8866461766385663)'
        ].join('\n')
      );

    message.reply({ embeds: [helpEmbed] });
  }
});

const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Bot aktif');
}).listen(PORT);

client.login(process.env.DISCORD_TOKEN);
  
