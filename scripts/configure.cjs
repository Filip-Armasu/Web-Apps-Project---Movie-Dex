const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const backendDir = path.resolve(__dirname, '../backend');
const envPath = path.join(backendDir, '.env');
const examplePath = path.join(backendDir, '.env.example');

if (fs.existsSync(envPath)) {
  console.log('Existing .env preserved.');
  process.exit(0);
}

const template = fs.readFileSync(examplePath, 'utf8');

if (!/^JWT_SECRET=[ \t]*$/m.test(template)) {
  throw new Error('Empty JWT_SECRET not found in template.');
}

const secret = crypto.randomBytes(32).toString('hex');

const content = template.replace(
  /^JWT_SECRET=[ \t]*$/m,
  `JWT_SECRET=${secret}`
);

fs.writeFileSync(envPath, content, {
  mode: 0o600,
  flag: 'wx'
});

console.log('Backend .env created successfully.');
console.log('A unique JWT secret has been generated.');