const fs = require('fs');
const https = require('https');
const path = require('path');

const downloads = [
  { url: 'https://img1.wsimg.com/isteam/ip/bc3e1fa4-4428-4016-ac8e-449cd0d58e0a/Logo001.png', filename: 'logo.png' },
  { url: 'https://img1.wsimg.com/isteam/ip/bc3e1fa4-4428-4016-ac8e-449cd0d58e0a/ols/Nano002.jpg', filename: 'nano.jpg' },
  { url: 'https://img1.wsimg.com/isteam/ip/bc3e1fa4-4428-4016-ac8e-449cd0d58e0a/ols/DuoFoun003.jpg', filename: 'duofoun.jpg' },
  { url: 'https://img1.wsimg.com/isteam/ip/bc3e1fa4-4428-4016-ac8e-449cd0d58e0a/ols/Storm001.jpg', filename: 'storm.jpg' },
  { url: 'https://img1.wsimg.com/isteam/ip/bc3e1fa4-4428-4016-ac8e-449cd0d58e0a/ols/JC003.jpg', filename: 'jcboot.jpg' },
  { url: 'https://img1.wsimg.com/isteam/ip/bc3e1fa4-4428-4016-ac8e-449cd0d58e0a/ols/Kinesis003.jpg', filename: 'kinesis.jpg' },
  { url: 'https://img1.wsimg.com/isteam/ip/bc3e1fa4-4428-4016-ac8e-449cd0d58e0a/blob-b090f22.png', filename: 'evander.png' }
];

const publicDir = path.join(__dirname, 'public', 'assets');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

downloads.forEach(img => {
  const dest = path.join(publicDir, img.filename);
  const file = fs.createWriteStream(dest);
  https.get(img.url, response => {
    response.pipe(file);
    file.on('finish', () => file.close());
  }).on('error', err => {
    fs.unlink(dest, () => {});
    console.error(`Error downloading ${img.url}: ${err.message}`);
  });
});
console.log('Descargas inicializadas');
