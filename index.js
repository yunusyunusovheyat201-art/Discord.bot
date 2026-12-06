const { Client, GatewayIntentBits, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('Bot is alive!');
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ]
});

const PREFIX = '!';

client.once('ready', () => {
  console.log(`Bot aktivdir: ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.content.startsWith(PREFIX)) return;

  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  if (command === 'ping') {
    message.reply(`Gecikmə: ${Math.round(client.ws.ping)} ms`);
  } else if (command === 'salam') {
    message.reply(`Salam, ${message.author.username}!`);
  } else if (command === 'userinfo') {
    const target = message.mentions.members.first() || message.member;
    const embed = new EmbedBuilder()
      .setTitle('İstifadəçi Məlumatı')
      .setColor(0x2b2d31)
      .addFields(
        { name: 'İstifadəçi', value: target.user.tag, inline: true },
        { name: 'ID', value: target.id, inline: true }
      );
    message.reply({ embeds: [embed] });
  } else if (command === 'sil') {
    if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
      return message.reply('Bu əmr üçün icazən yoxdur.');
    }
    const count = parseInt(args[0], 10);
    if (!count || count < 1 || count > 100) {
      return message.reply('1 ilə 100 arasında rəqəm yaz. Məsələn: `!sil 10`');
    }
    await message.channel.bulkDelete(count, true);
    const msg = await message.channel.send(`${count} mesaj silindi.`);
    setTimeout(() => msg.delete().catch(() => {}), 3000);
  } else if (command === 'ban') {
    if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) {
      return message.reply('Ban etmək üçün icazən yoxdur.');
    }
    const member = message.mentions.members.first();
    if (!member) return message.reply('Banlanacaq istifadəçini etiketlə. Məsələn: `!ban @istifadeci`');
    await member.ban().catch(() => message.reply('Bu istifadəçini banlamaq olmadı.'));
    message.reply(`${member.user.tag} serverdən banlandı.`);
  } else if (command === 'kick') {
    if (!message.member.permissions.has(PermissionFlagsBits.KickMembers)) {
      return message.reply('Kick etmək üçün icazən yoxdur.');
    }
    const member = message.mentions.members.first();
    if (!member) return message.reply('Atılacaq istifadəçini etiketlə. Məsələn: `!kick @istifadeci`');
    await member.kick().catch(() => message.reply('Bu istifadəçini atmaq olmadı.'));
    message.reply(`${member.user.tag} serverdən atıldı.`);
  }
    } else if (command === 'yardim' || command === 'yardım') {
    const footers = [
      '➕ .destek yazarak sunucumuza gelebilir, hata bildirebilirsiniz ➕',
      '.davet yazarak beni sunucularına ekleyebilirsin'
    ];
    const randomFooter = footers[Math.floor(Math.random() * footers.length)];

    const extraText = args.length > 0 ? `\n\n**Not:** ${args.join(' ')}` : '';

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
          '[Beni davet etmek için tıkla](https://discord.com/oauth2/authorize?client_id=800743124808892416&scope=bot&permissions=2147483647)' +
            extraText
        ].join('\n')
      )
      .setFooter({ text: randomFooter });

    message.reply({ embeds: [helpEmbed] });
      
});

client.login(process.env.DISCORD_TOKEN);
