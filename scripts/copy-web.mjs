// 사이트 파일을 www/ 폴더로 복사해요. 앱(Capacitor)은 www/ 안의 파일을 앱 안에 넣어요.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
const FILES = ['index.html', 'privacy.html', 'app.js', 'account.js', 'native.js', 'engine.js', 'exercises.js', 'progression.js', 'rig.js', 'library3d.js', 'human.json', 'grip.json', '.nojekyll'];
const DIRS = ['lib', 'letters', 'tex'];
rmSync('www', { recursive: true, force: true }); mkdirSync('www');
for (const f of FILES) { try { cpSync(f, 'www/' + f); } catch (e) { if (f !== '.nojekyll') throw e; } }
for (const d of DIRS) cpSync(d, 'www/' + d, { recursive: true });
console.log('www/ 준비 완료');
