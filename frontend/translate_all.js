const translate = require('translate-google');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'src', 'translations');
const en = JSON.parse(fs.readFileSync(path.join(dir, 'en.json'), 'utf8')).translation;

const langMap = {
    'hi.json': 'hi',
    'gu.json': 'gu',
    'mr.json': 'mr',
    'ta.json': 'ta',
    'te.json': 'te',
    'kn.json': 'kn',
    'ml.json': 'ml',
    'bn.json': 'bn',
    'pa.json': 'pa',
    'or.json': 'or',
    'as.json': 'as',
    'ur.json': 'ur',
    'bho.json': 'bho',
    'mai.json': 'mai',
    'sd.json': 'sd',
    'sa.json': 'sa',
    'ne.json': 'ne',
    'mi.json': 'mi', 
};

async function run() {
    for (const file of fs.readdirSync(dir)) {
        if (!file.endsWith('.json') || file === 'en.json') continue;
        
        let langCode = langMap[file];
        // some custom mappings for language codes google translate requires
        if (file === 'mni.json') langCode = 'mni-Mtei';
        else if (file === 'ks.json') langCode = 'ks';
        else if (file === 'bodo.json') langCode = 'mai';
        else if (file === 'nag.json') langCode = 'as';
        else if (file === 'sit.json') langCode = 'hi';
        
        console.log(`Translating ${file} to code ${langCode}...`);
        
        const targetPath = path.join(dir, file);
        let existing = {};
        try { existing = JSON.parse(fs.readFileSync(targetPath, 'utf8')); } catch(e) { existing = { translation: {} }; }
        if (!existing.translation) existing.translation = {};
        
        const missing = {};
        for (const [k, v] of Object.entries(en)) {
            if (!existing.translation[k] || existing.translation[k] === v) {
                missing[k] = v;
            }
        }
        
        const entries = Object.entries(missing);
        if (entries.length === 0) {
            console.log(`Nothing to translate for ${file}`);
            continue;
        }
        
        console.log(`Translating ${entries.length} items for ${file}`);
        let currentObj = {};
        for (let i = 0; i < entries.length; i++) {
            currentObj[entries[i][0]] = entries[i][1];
            
            if (Object.keys(currentObj).length >= 50 || i === entries.length - 1) {
                try {
                    const res = await translate(currentObj, { to: langCode });
                    existing.translation = { ...existing.translation, ...res };
                    fs.writeFileSync(targetPath, JSON.stringify(existing, null, 2));
                    process.stdout.write('.');
                } catch (e) {
                    console.log(`\nFailed chunk for ${file}: ${e.message}`);
                }
                currentObj = {};
                await new Promise(r => setTimeout(r, 1500));
            }
        }
        console.log(`\nFinished ${file}`);
    }
    console.log("All done.");
}

run();
