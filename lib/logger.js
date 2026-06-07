/**
 * Pretty console logger.
 */
let chalk;
try { chalk = require('chalk'); } catch { chalk = null; }

const moment = (() => {
  try { return require('moment-timezone'); } catch { return null; }
})();

const ts = () => (moment ? moment().tz('Asia/Jakarta').format('HH:mm:ss') : new Date().toLocaleTimeString());

const paint = (color, text) => (chalk && chalk[color] ? chalk[color](text) : text);

const logger = {
  info: (...a) => console.log(paint('cyan', `[INFO ${ts()}]`), ...a),
  ok: (...a) => console.log(paint('green', `[ OK  ${ts()}]`), ...a),
  warn: (...a) => console.log(paint('yellow', `[WARN ${ts()}]`), ...a),
  error: (...a) => console.log(paint('red', `[ERR  ${ts()}]`), ...a),
  cmd: (label, ...a) => console.log(paint('magenta', `[CMD  ${ts()}]`), paint('bold', label), ...a),
  banner: (text) => {
    const line = '═'.repeat(Math.max(text.length + 8, 40));
    console.log(paint('green', `╔${line}╗`));
    console.log(paint('green', `║   ${text.padEnd(line.length - 3)}║`));
    console.log(paint('green', `╚${line}╝`));
  },
};

module.exports = logger;
