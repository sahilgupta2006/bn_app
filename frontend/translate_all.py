import json
import os
import time
from deep_translator import GoogleTranslator

dir_path = os.path.join(os.path.dirname(__file__), 'src', 'translations')
en_path = os.path.join(dir_path, 'en.json')

with open(en_path, 'r', encoding='utf-8') as f:
    en_data = json.load(f)

en_dict = en_data.get('translation', {})

lang_map = {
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
    'mni.json': 'mni-Mtei',  
    'ks.json': 'ks',
    'ne.json': 'ne',
    'bodo.json': 'lus', 
    'mi.json': 'mi', 
}

# we wrap each string in a line, e.g. "0: text" -> "0: translated"
for file_name in os.listdir(dir_path):
    gt_code = lang_map.get(file_name, None)
    if not gt_code: continue
    
    file_path = os.path.join(dir_path, file_name)
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            target_data = json.load(f)
    except:
        continue
        
    missing_keys = []
    missing_texts = []
    
    for k, v in en_dict.items():
        if target_data["translation"].get(k, "") == v:
            missing_keys.append(k)
            missing_texts.append(v)
            
    if len(missing_texts) == 0:
        continue
        
    print(f"Translating {len(missing_texts)} keys for {gt_code}...")
    try:
        translator = GoogleTranslator(source='en', target=gt_code)
    except:
        continue
        
    batch_size = 50
    for i in range(0, len(missing_texts), batch_size):
        keys_batch = missing_keys[i:i+batch_size]
        text_batch = missing_texts[i:i+batch_size]
        
        # build bulk prompt
        lines = []
        for j, txt in enumerate(text_batch):
            # Replacing newlines to keep single line format
            cleaned = txt.replace("\n", " ")
            lines.append(f"{j}###{cleaned}")
            
        payload = "\n".join(lines)
        
        try:
            res = translator.translate(payload)
            res_lines = res.split('\n')
            
            # map back
            for r in res_lines:
                if '###' in r:
                    parts = r.split('###', 1)
                    if len(parts) == 2 and parts[0].strip().isdigit():
                        idx = int(parts[0].strip())
                        translated_txt = parts[1].strip()
                        if idx < len(keys_batch):
                            key = keys_batch[idx]
                            target_data["translation"][key] = translated_txt
            
            with open(file_path, 'w', encoding='utf-8') as f:
                json.dump(target_data, f, ensure_ascii=False, indent=2)
                
            time.sleep(1) # delay to avoid rapid requests to Google
        except Exception as e:
            print(f"Failed batch for {gt_code}: {e}")
            time.sleep(2)
            
print("Translation complete.")
