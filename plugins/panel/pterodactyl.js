/**
 * Pterodactyl Panel management (owner).
 * Create users & servers via the Application API.
 * Configure config.pterodactyl first.
 */
const axios = require('axios');
const config = require('../../config');

function appClient() {
  const { domain, apikey } = config.pterodactyl;
  if (!domain || !apikey) throw new Error('Configure config.pterodactyl.domain and .apikey first.');
  return axios.create({
    baseURL: `${domain.replace(/\/$/, '')}/api/application`,
    headers: {
      Authorization: `Bearer ${apikey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });
}

const ram = { '1gb': 1024, '2gb': 2048, '3gb': 3072, '5gb': 5120, unli: 0 };

module.exports = [
  {
    name: 'panelmenu',
    command: ['panelmenu', 'pterodactyl'],
    category: 'panel',
    owner: true,
    desc: 'Show panel commands',
    async run(m) {
      const p = config.prefix[0] || '.';
      await m.reply(
        `🦅 *PTERODACTYL PANEL*\n\n` +
        `• ${p}createpanel <name> <ram>\n   ram: 1gb,2gb,3gb,5gb,unli\n` +
        `• ${p}listpanel\n` +
        `• ${p}delpanel <serverId>\n\n` +
        `Domain: ${config.pterodactyl.domain || '(not set)'}`,
      );
    },
  },
  {
    name: 'createpanel',
    command: ['createpanel', 'addpanel'],
    category: 'panel',
    owner: true,
    desc: 'Create a panel server + user',
    usage: '.createpanel <username> <ram>',
    async run(m, { args }) {
      const [username, size = '1gb'] = args;
      if (!username) return m.reply('Usage: *.createpanel <username> <ram>*');
      const memory = ram[size.toLowerCase()] ?? 1024;
      await m.react('⏳');
      try {
        const api = appClient();
        const password = Math.random().toString(36).slice(-10) + 'A1!';
        // 1) create user
        const { data: user } = await api.post('/users', {
          email: `${username}@habibi.panel`,
          username: username.toLowerCase(),
          first_name: username,
          last_name: 'Habibi',
          password,
        });
        // 2) fetch egg startup
        const { data: egg } = await api.get(
          `/nests/${config.pterodactyl.nestId}/eggs/${config.pterodactyl.eggId}`,
          { params: { include: 'variables' } },
        );
        const env = {};
        for (const v of egg.attributes.relationships.variables.data) {
          env[v.attributes.env_variable] = v.attributes.default_value;
        }
        // 3) create server
        const { data: server } = await api.post('/servers', {
          name: `${username}-server`,
          user: user.attributes.id,
          egg: config.pterodactyl.eggId,
          docker_image: egg.attributes.docker_image,
          startup: egg.attributes.startup,
          environment: env,
          limits: { memory, swap: 0, disk: memory ? memory * 2 : 0, io: 500, cpu: 0 },
          feature_limits: { databases: 5, backups: 5, allocations: 5 },
          deploy: { locations: [config.pterodactyl.locationId], dedicated_ip: false, port_range: [] },
        });
        await m.react('✅');
        await m.reply(
          `🦅 *PANEL CREATED*\n\n` +
          `🌐 ${config.pterodactyl.domain}\n` +
          `👤 Username: ${username.toLowerCase()}\n` +
          `🔑 Password: ${password}\n` +
          `🖥️ Server: ${server.attributes.name}\n` +
          `💾 RAM: ${memory === 0 ? 'Unlimited' : memory + ' MB'}`,
        );
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ ${e.response?.data?.errors?.[0]?.detail || e.message}`);
      }
    },
  },
  {
    name: 'listpanel',
    command: ['listpanel'],
    category: 'panel',
    owner: true,
    desc: 'List panel servers',
    async run(m) {
      try {
        const { data } = await appClient().get('/servers');
        const list = data.data.map((s) => `• #${s.attributes.id} ${s.attributes.name} (${s.attributes.limits.memory}MB)`).join('\n');
        await m.reply(`🦅 *Servers (${data.data.length})*\n\n${list || 'none'}`);
      } catch (e) { await m.reply(`❌ ${e.message}`); }
    },
  },
  {
    name: 'delpanel',
    command: ['delpanel'],
    category: 'panel',
    owner: true,
    desc: 'Delete a panel server',
    usage: '.delpanel <serverId>',
    async run(m, { args }) {
      if (!args[0]) return m.reply('Usage: *.delpanel <serverId>*');
      try {
        await appClient().delete(`/servers/${args[0]}`);
        await m.reply(`🗑️ Server #${args[0]} deleted.`);
      } catch (e) { await m.reply(`❌ ${e.message}`); }
    },
  },
];
