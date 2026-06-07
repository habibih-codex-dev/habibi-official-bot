/**
 * Store menu — list products, place orders, and manage the catalog (owner).
 * Products are stored in database/store.json.
 */
const config = require('../../config');

module.exports = [
  {
    name: 'store',
    command: ['store', 'storemenu', 'list'],
    category: 'store',
    desc: 'Show the product catalog',
    async run(m, { db }) {
      const products = db.raw.store.get('products') || [];
      if (!products.length) return m.reply('🛒 The store is empty. Owner can add products with *.addproduct*.');
      const p = config.prefix[0] || '.';
      let body = `╭━━〔 🛒 *${config.botName} STORE* 〕━━╮\n`;
      products.forEach((it, i) => {
        body += `┃ *${i + 1}. ${it.name}*\n┃ 💰 Rp${Number(it.price).toLocaleString('id-ID')}\n┃ 📝 ${it.desc || '-'}\n┃ 🆔 ${it.id}\n┃ ─────────────\n`;
      });
      body += `╰━━━━━━━━━━━━━━━╯\n\nOrder with: *${p}order <id>*`;
      await m.reply(body);
    },
  },
  {
    name: 'order',
    command: ['order', 'beli'],
    category: 'store',
    desc: 'Place an order',
    usage: '.order <productId>',
    async run(m, { args, db }) {
      const id = args[0];
      const products = db.raw.store.get('products') || [];
      const product = products.find((x) => String(x.id) === String(id));
      if (!product) return m.reply('Product not found. Check *.store* for IDs.');
      const orders = db.raw.store.get('orders') || [];
      const order = { orderId: `ORD${Date.now()}`, buyer: m.sender, product: product.id, status: 'pending', at: Date.now() };
      orders.push(order);
      db.raw.store.set('orders', orders);
      const pay = config.store.payment;
      await m.reply(
        `🧾 *ORDER CREATED*\n\n` +
        `🆔 ${order.orderId}\n📦 ${product.name}\n💰 Rp${Number(product.price).toLocaleString('id-ID')}\n\n` +
        `💳 *Payment*\n• DANA: ${pay.dana}\n• GoPay: ${pay.gopay}\n• OVO: ${pay.ovo}\n\n` +
        `After paying, send the proof to the owner (*${config.prefix[0]}owner*).`,
      );
      for (const ownerNum of config.ownerNumber) {
        await global.sock.sendMessage(`${ownerNum}@s.whatsapp.net`, {
          text: `🔔 New order ${order.orderId}\n📦 ${product.name}\n👤 @${m.sender.split('@')[0]}`,
          mentions: [m.sender],
        }).catch(() => {});
      }
    },
  },
  {
    name: 'addproduct',
    command: ['addproduct', 'addproduk'],
    category: 'store',
    owner: true,
    desc: 'Add a product to the store',
    usage: '.addproduct name|price|description',
    async run(m, { text, db }) {
      const [name, price, desc] = text.split('|').map((s) => s.trim());
      if (!name || !price) return m.reply('Format: *.addproduct name|price|description*');
      const products = db.raw.store.get('products') || [];
      const id = `P${products.length + 1}`;
      products.push({ id, name, price: Number(price) || 0, desc: desc || '' });
      db.raw.store.set('products', products);
      await m.reply(`✅ Added *${name}* (${id}) for Rp${Number(price).toLocaleString('id-ID')}.`);
    },
  },
  {
    name: 'delproduct',
    command: ['delproduct', 'delproduk'],
    category: 'store',
    owner: true,
    desc: 'Remove a product',
    usage: '.delproduct <id>',
    async run(m, { args, db }) {
      const id = args[0];
      let products = db.raw.store.get('products') || [];
      const before = products.length;
      products = products.filter((x) => String(x.id) !== String(id));
      db.raw.store.set('products', products);
      await m.reply(before === products.length ? 'Product not found.' : `🗑️ Removed ${id}.`);
    },
  },
];
