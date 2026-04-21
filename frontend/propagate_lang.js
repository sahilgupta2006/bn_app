const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'src', 'translations');
const en = JSON.parse(fs.readFileSync(path.join(dir, 'en.json'), 'utf8'));

const files = fs.readdirSync(dir);
files.forEach(file => {
  if (file !== 'en.json' && file.endsWith('.json')) {
    const filePath = path.join(dir, file);
    let existing = {};
    try {
      existing = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (e) {
      existing = { translation: {} };
    }
    // Deep copy en as base, then override with existing translations so we don't lose them
    existing.translation = { ...en.translation, ...(existing.translation || {}) };
    fs.writeFileSync(filePath, JSON.stringify(existing, null, 2), 'utf8');
  }
});

console.log("Propagated en.json to all other language files.");
