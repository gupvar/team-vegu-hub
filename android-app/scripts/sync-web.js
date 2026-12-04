const fs = require('fs');
const path = require('path');

const appDir = path.resolve(__dirname, '..');
const hubDir = path.resolve(appDir, '..');
const wwwDir = path.join(appDir, 'www');
const wwwIconsDir = path.join(wwwDir, 'icons');

fs.mkdirSync(wwwIconsDir, { recursive: true });

// Copy phone-first mobile.html as the APK entrypoint index.html
fs.copyFileSync(path.join(hubDir, 'mobile.html'), path.join(wwwDir, 'index.html'));
if (fs.existsSync(path.join(hubDir, 'manifest.json'))) {
  fs.copyFileSync(path.join(hubDir, 'manifest.json'), path.join(wwwDir, 'manifest.json'));
}

// Copy icons
const srcIcons = path.join(hubDir, 'icons');
if (fs.existsSync(srcIcons)) {
  for (const file of fs.readdirSync(srcIcons)) {
    fs.copyFileSync(path.join(srcIcons, file), path.join(wwwIconsDir, file));
  }
}

console.log('Synced mobile.html & icons into android-app/www/');
