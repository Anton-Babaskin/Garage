#!/usr/bin/env node
'use strict';
/*
 * Исправить опечатку в пробеге в старых записях одной машины (v44).
 * Журнал НЕ переписывается: добавляется одна запись odo_shift от Антона,
 * и при подсчёте к пробегу записей «с … по …» прибавляется поправка.
 *
 *   node scripts/odo-shift.cjs <машина> <id первой записи> <id последней записи> <поправка> "<причина>"
 *   пример: node scripts/odo-shift.cjs skoda e-1796304126706-uo6376hz e-1796842399730-4k0hw8it -30000 "опечатка 7 вместо 4"
 *
 * Только для хранилища-файлов (DATA_DIR). Сервер на время запуска ОСТАНОВИТЬ (deploy/odo-shift.sh делает это сам).
 */
const fs = require('fs'), path = require('path');
globalThis.T = s => s;
require('../core.js');
const F = globalThis.FleetCore;
const [carId, fromId, toId, deltaS, note] = process.argv.slice(2);
if (!carId || !fromId || !toId || !deltaS || !note) { console.error('Нужно: машина, id первой, id последней записи, поправка, причина'); process.exit(2); }
const DATA = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data')), file = path.join(DATA, 'state.json');
const db = JSON.parse(fs.readFileSync(file, 'utf8'));
const ev = db.state.events, a = ev.findIndex(e => e.id === fromId), b = ev.findIndex(e => e.id === toId);
if (a < 0 || b < 0 || b < a) { console.error('Не нашёл записи или они в неправильном порядке.'); process.exit(2); }
const ids = ev.slice(a, b + 1).filter(e => e.carId === carId && e.odo != null && e.odo !== '' && e.kind !== 'odo_fix').map(e => e.id);
const before = F.stats(db.state, 30).cars.find(c => c.car.id === carId);
const next = F.transact(db.state, { kind: 'odo_shift', carId, actorId: 'anton', ids, delta: Number(deltaS), note });
const after = F.stats(next, 30).cars.find(c => c.car.id === carId);
fs.mkdirSync(path.join(DATA, 'backups'), { recursive: true });
fs.copyFileSync(file, path.join(DATA, 'backups', 'state-before-odo-shift-' + Date.now() + '.json'));
const out = { v: db.v + 1, state: next }, tmp = file + '.tmp-' + process.pid;
fs.writeFileSync(tmp, JSON.stringify(out), { mode: 0o600 }); fs.renameSync(tmp, file);
console.log('✓ Исправлено записей: ' + ids.length + ', поправка ' + deltaS + ' км');
console.log('  ' + carId + ' за 30 дней: было ' + before.total + ' км → стало ' + after.total + ' км');
