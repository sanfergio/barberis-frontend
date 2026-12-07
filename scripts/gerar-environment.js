const fs = require('fs');
const path = require('path');

const apiUrl = (process.env.API_URL || '').trim().replace(/\/+$/, '');
const arquivo = path.join(__dirname, '..', 'src', 'environments', 'environment.ts');

fs.mkdirSync(path.dirname(arquivo), { recursive: true });
fs.writeFileSync(arquivo, `export const environment = {\n  apiUrl: '${apiUrl}'\n};\n`);
