const fs = require('fs');
const path = require('path');
const dir = '.';

const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
let count = 0;

files.forEach(f => {
  let content = fs.readFileSync(f, 'utf8');
  
  let newContent = content
    .replace(/SELECT\s+owner_id(\s+)FROM\s+owners_mobile_numbers(\s+)WHERE\s+firebase_uuid\s*=\s*\$([0-9]+)/g, 
      'SELECT owner_id$1FROM owners_mobile_numbers$2WHERE firebase_uuid = $$$3 UNION SELECT owner_id$1FROM owners_email_numbers$2WHERE firebase_uuid = $$$3')
    .replace(/SELECT\s+doctor_id(\s+)FROM\s+doctors_mobile_numbers(\s+)WHERE\s+firebase_uuid\s*=\s*\$([0-9]+)/g, 
      'SELECT doctor_id$1FROM doctors_mobile_numbers$2WHERE firebase_uuid = $$$3 UNION SELECT doctor_id$1FROM doctors_email_numbers$2WHERE firebase_uuid = $$$3');
  
  if (content !== newContent) {
    fs.writeFileSync(f, newContent);
    count++;
    console.log('Updated ' + f);
  }
});

console.log('Total files updated: ' + count);
