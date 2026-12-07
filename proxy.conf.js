const fs = require('fs');
const path = require('path');

function lerEnvArquivo() {
  const arquivo = path.join(__dirname, '.env');
  if (!fs.existsSync(arquivo)) {
    return {};
  }
  return fs.readFileSync(arquivo, 'utf8')
    .split(/\r?\n/)
    .map((linha) => linha.trim())
    .filter((linha) => linha && !linha.startsWith('#') && linha.includes('='))
    .reduce((env, linha) => {
      const [chave, ...valor] = linha.split('=');
      env[chave.trim()] = valor.join('=').trim();
      return env;
    }, {});
}

const env = { ...lerEnvArquivo(), ...process.env };

module.exports = {
  '/api': {
    target: env.API_URL || 'http://localhost:5000',
    secure: false,
    changeOrigin: true
  }
};
