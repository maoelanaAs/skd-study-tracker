import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jakartaKey, getWeekInfo, parseKey } from '../src/services/dates';
import { validateWeek, swapDayTypes, canSwapDays } from '../src/services/planner';
import { DEFAULT_DAY_TYPES } from '../src/constants/schedule';
import { BASELINE_TRYOUT_ID, createBaselineTryout } from '../src/constants/baseline';
import { componentStatus, latestFullTryout, sortTryouts, totalOf, validateConfig, verdict } from '../src/services/scoring';
import { filterTryouts, packageQuota, validateTryout, type TryoutInput } from '../src/services/tryout';
import { accuracyOf, filterDrillings, EMPTY_FILTERS, isFastSession, secondsPerQuestion, summarize, validateDrilling, type DrillingInput } from '../src/services/drilling';
import { computeMastery, weakestSubmateri } from '../src/services/mastery';
import { evaluateSleep, formatDuration, sleepDurationMinutes, validateSleep, weeklySleepStats } from '../src/services/sleep';
import { checklistHistory, checklistProgress } from '../src/services/checklist';
import { getChecklistTemplate } from '../src/constants/schedule';
import { bootstrap, SEED_META_KEY, type BootstrapStore } from '../src/services/bootstrap';
import { readLegacy, type LegacyAppData } from '../src/services/legacy';
import { buildBackup, parseBackup } from '../src/services/backup';
import { MemoryRepository } from '../src/services/repository/memoryRepository';
import { emptySnapshot, TABLES } from '../src/services/schema';
import { newId } from '../src/services/ids';
import { ROADMAP } from '../src/constants/roadmap';
import type { DrillingSession, SleepLog, TryoutRecord } from '../src/types';

const NOW = '2026-12-20T10:00:00.000Z';
const mkDrill = (o: Partial<DrillingSession>): DrillingSession => ({
  id: newId(), date: '2026-12-22', category: 'TIU', submateriId: 'tiu-silogisme', totalQuestions: 10, correctCount: 7, wrongCount: 3, blankCount: 0,
  durationMinutes: 10, createdAt: NOW, updatedAt: NOW, ...o,
});

test('tanggal Asia/Jakarta tidak bergantung zona perangkat', () => {
  assert.equal(jakartaKey(new Date('2026-12-20T16:59:00Z')), '2026-12-20');
  assert.equal(jakartaKey(new Date('2026-12-20T17:01:00Z')), '2026-12-21'); // 00.01 WIB
  assert.equal(getWeekInfo(parseKey('2026-12-21')).week, 1);
});

test('validator jadwal: pesan spesifik dan penukaran hari', () => {
  assert.deepEqual(validateWeek(DEFAULT_DAY_TYPES), []);
  const bad = validateWeek(['INTI_TIU', 'INTI_TIU', 'PART_TIME', 'PART_TIME', 'JUMAT_BEBAS', 'WEEKEND_TO', 'WEEKEND_PT']);
  assert.equal(bad.length, 2);
  assert.match(bad[0], /2 hari Belajar Inti TIU, seharusnya 1/);
  const data = { dayPlans: {} };
  const mon = parseKey('2026-12-21'), tue = parseKey('2026-12-22'), fri = parseKey('2026-12-25'), sat = parseKey('2026-12-26'), sun = parseKey('2026-12-27');
  assert.deepEqual(swapDayTypes(data, mon, tue), { '2026-12-21': 'PART_TIME', '2026-12-22': 'INTI_TIU' });
  assert.equal(canSwapDays(data, mon, fri), false);
  assert.deepEqual(swapDayTypes(data, sat, sun), { '2026-12-26': 'WEEKEND_PT', '2026-12-27': 'WEEKEND_TO' });
  assert.equal(swapDayTypes(data, tue, parseKey('2026-12-24')), null); // sama-sama Part-Time
});

test('skor: total hanya bila ketiga komponen terisi; status per komponen', () => {
  const base = createBaselineTryout(NOW);
  assert.equal(totalOf(base), 389);
  assert.equal(totalOf({ ...base, tkpScore: null }), null);
  assert.equal(verdict(base), 'lulus');
  assert.equal(verdict({ ...base, twkScore: 64 }), 'belum'); // total 388 tetapi TWK di bawah PG
  assert.equal(componentStatus(null, 'TWK'), 'kosong');
  assert.equal(componentStatus(64, 'TWK'), 'di-bawah-ambang');
  assert.equal(componentStatus(65, 'TWK'), 'di-atas-ambang');
  assert.equal(componentStatus(105, 'TWK'), 'capai-target');
  assert.equal(componentStatus(165, 'TKP'), 'di-bawah-ambang');
  assert.equal(componentStatus(166, 'TKP'), 'di-atas-ambang');
  assert.ok(validateConfig().every((c) => c.ok));
});

test('validasi tryout: rentang skor, total tidak mengarang, kuota Al Faiz', () => {
  const ok: TryoutInput = { title: 'TO #2 Al Faiz', evalType: 'TO_FULL', packageSlot: 'TO_2', source: 'AL_FAIZ', date: '2027-01-10', twkScore: 100, tiuScore: 140, tkpScore: 205 };
  assert.deepEqual(validateTryout(ok, '2027-01-11'), {});
  assert.ok(validateTryout({ ...ok, twkScore: 151 }, '2027-01-11').twkScore);
  assert.ok(validateTryout({ ...ok, tkpScore: -1 }, '2027-01-11').tkpScore);
  assert.ok(validateTryout({ ...ok, tiuScore: 175.5 }, '2027-01-11').tiuScore);
  assert.ok(validateTryout({ ...ok, date: '2027-02-01' }, '2027-01-11').date);
  assert.ok(validateTryout({ ...ok, tkpScore: null }, '2027-01-11').tkpScore); // TO penuh wajib 3 skor
  assert.deepEqual(validateTryout({ ...ok, evalType: 'SIMULASI_MANDIRI', tkpScore: null }, '2027-01-11'), {});
  assert.ok(validateTryout({ ...ok, twkScore: null, tiuScore: null, tkpScore: null, evalType: 'SIMULASI_MANDIRI' }, '2027-01-11').twkScore);

  const list: TryoutRecord[] = [createBaselineTryout(NOW)];
  assert.deepEqual(packageQuota(list, 1).map((p) => p.status), ['terpakai', 'terkunci', 'terkunci']);
  assert.equal(packageQuota(list, 3)[1].status, 'siap');
  assert.equal(packageQuota(list, 3)[0].detail, 'Sudah dikerjakan, belum diulang');
  const withRepeat = [...list, { ...createBaselineTryout(NOW), id: 'r', packageSlot: 'TO_1_REPEAT' as const }];
  assert.equal(packageQuota(withRepeat, 3)[0].detail, 'Sudah dikerjakan, diulang 1×');
  // urutan kronologis + filter periode: baseline tanpa tanggal selalu ikut
  const t2 = { ...ok, id: 'x', createdAt: NOW, updatedAt: NOW } as unknown as TryoutRecord;
  assert.equal(sortTryouts([t2, list[0]])[0].id, BASELINE_TRYOUT_ID);
  assert.equal(filterTryouts([t2, list[0]], '2027-02-01', '').length, 1);
  assert.equal(latestFullTryout([list[0], t2])?.id, 'x');
});

test('drilling: validasi, akurasi, detik/soal, indikator cepat', () => {
  const i: DrillingInput = { date: '2026-12-22', category: 'TIU', submateriId: 'tiu-silogisme', totalQuestions: 20, correctCount: 12, wrongCount: 6, blankCount: 2, durationMinutes: 15 };
  assert.deepEqual(validateDrilling(i, '2026-12-22'), {});
  assert.ok(validateDrilling({ ...i, correctCount: 15 }, '2026-12-22').correctCount); // 15+6+2 > 20
  assert.ok(validateDrilling({ ...i, wrongCount: -1 }, '2026-12-22').wrongCount);
  assert.ok(validateDrilling({ ...i, submateriId: 'twk-integritas' }, '2026-12-22').submateriId);
  assert.ok(validateDrilling({ ...i, date: '2026-12-23' }, '2026-12-22').date);
  assert.equal(accuracyOf({ correctCount: 12, totalQuestions: 20 }), 60);
  assert.equal(secondsPerQuestion({ durationMinutes: 15, totalQuestions: 20 }), 45);
  assert.equal(isFastSession({ durationMinutes: 15, totalQuestions: 20 }), true); // 45 s ≤ 50
  assert.equal(isFastSession({ durationMinutes: 20, totalQuestions: 20 }), false); // 60 s
  assert.equal(isFastSession({ durationMinutes: 50, totalQuestions: 60 }), true); // tepat 50 s
  const s = summarize([mkDrill({ totalQuestions: 10, correctCount: 5, durationMinutes: 5 }), mkDrill({ totalQuestions: 30, correctCount: 15, durationMinutes: 20 })]);
  assert.equal(s.accuracy, 50);
  assert.equal(s.avgSeconds, (25 * 60) / 40);
});

test('penguasaan: minimal 10 soal, bukan 0%, sesi campuran tidak dibagi', () => {
  const find = (rows: ReturnType<typeof computeMastery>, id: string) => rows.find((r) => r.submateri.id === id)!;
  let rows = computeMastery([]);
  assert.equal(find(rows, 'tiu-silogisme').status, 'belum-ada');
  assert.equal(find(rows, 'tiu-silogisme').accuracy, null);
  rows = computeMastery([mkDrill({ totalQuestions: 9, correctCount: 0, wrongCount: 9 })]);
  assert.equal(find(rows, 'tiu-silogisme').status, 'kurang-data');
  assert.equal(find(rows, 'tiu-silogisme').accuracy, null); // bukan 0%
  rows = computeMastery([mkDrill({ totalQuestions: 6, correctCount: 3 }), mkDrill({ totalQuestions: 4, correctCount: 4 })]);
  assert.equal(find(rows, 'tiu-silogisme').status, 'dinilai'); // akumulasi 10 soal
  assert.equal(find(rows, 'tiu-silogisme').accuracy, 70);
  rows = computeMastery([mkDrill({ submateriId: null, totalQuestions: 40, correctCount: 40 })]);
  assert.ok(rows.every((r) => r.status === 'belum-ada')); // campuran tidak masuk submateri mana pun
  const weak = weakestSubmateri([mkDrill({ totalQuestions: 10, correctCount: 9 }), mkDrill({ submateriId: 'tiu-analitis', totalQuestions: 10, correctCount: 4 }), mkDrill({ submateriId: 'tiu-serial', totalQuestions: 5, correctCount: 0 })], 3);
  assert.deepEqual(weak.map((w) => w.submateri.id), ['tiu-analitis', 'tiu-silogisme']);
});

test('filter drilling: subtes, submateri, periode inklusif, terbaru dulu', () => {
  const a = mkDrill({ date: '2026-12-22' }), b = mkDrill({ date: '2026-12-24', category: 'TWK', submateriId: 'twk-integritas' }), c = mkDrill({ date: '2026-12-26' });
  assert.deepEqual(filterDrillings([a, b, c], EMPTY_FILTERS).map((x) => x.date), ['2026-12-26', '2026-12-24', '2026-12-22']);
  assert.equal(filterDrillings([a, b, c], { ...EMPTY_FILTERS, category: 'TWK' }).length, 1);
  assert.equal(filterDrillings([a, b, c], { ...EMPTY_FILTERS, submateriId: 'tiu-silogisme' }).length, 2);
  assert.equal(filterDrillings([a, b, c], { ...EMPTY_FILTERS, from: '2026-12-24', to: '2026-12-26' }).length, 2);
});

const mkSleep = (date: string, sleepTime: string, wakeTime: string): SleepLog => ({ id: date, date, sleepTime, wakeTime, createdAt: NOW, updatedAt: NOW });

test('tidur: durasi lewat tengah malam, target mingguan, akhir pekan', () => {
  assert.equal(sleepDurationMinutes('23:30', '06:00'), 390);
  assert.equal(sleepDurationMinutes('00:30', '07:30'), 420);
  assert.equal(sleepDurationMinutes('22:00', '22:00'), null);
  assert.equal(formatDuration(390), '6 jam 30 mnt');
  // Minggu 1 (21–27 Des): target ≤ 00.30
  assert.equal(evaluateSleep(mkSleep('2026-12-22', '00:30', '07:30'))!.bedtimeOnTarget, true);
  assert.equal(evaluateSleep(mkSleep('2026-12-22', '00:31', '07:31'))!.bedtimeOnTarget, false);
  assert.equal(evaluateSleep(mkSleep('2026-12-22', '23:00', '06:00'))!.bedtimeOnTarget, true);
  assert.equal(evaluateSleep(mkSleep('2026-12-22', '02:00', '09:00'))!.bedtimeOnTarget, false);
  // Minggu 2 ≤ 00.00 ; Minggu 5 ≤ 22.30
  assert.equal(evaluateSleep(mkSleep('2026-12-29', '00:10', '07:10'))!.bedtimeOnTarget, false);
  assert.equal(evaluateSleep(mkSleep('2027-01-19', '22:30', '05:30'))!.bedtimeOnTarget, true);
  assert.equal(evaluateSleep(mkSleep('2027-01-19', '22:45', '05:45'))!.bedtimeOnTarget, false);
  // Persiapan Awal tidak punya target
  assert.equal(evaluateSleep(mkSleep('2026-12-20', '23:00', '06:00'))!.bedtimeOnTarget, null);
  // malam Jumat → bangun Sabtu ≤ 08.30
  assert.equal(evaluateSleep(mkSleep('2026-12-25', '23:00', '08:30'))!.weekendWakeOk, true);
  assert.equal(evaluateSleep(mkSleep('2026-12-25', '23:00', '08:31'))!.weekendWakeOk, false);
  assert.equal(evaluateSleep(mkSleep('2026-12-22', '23:00', '06:00'))!.weekendWakeOk, null);
  assert.equal(evaluateSleep(mkSleep('2026-12-22', '00:00', '06:30'))!.durationOk, false); // 6,5 jam
  const stats = weeklySleepStats([mkSleep('2026-12-22', '23:00', '06:00'), mkSleep('2026-12-23', '00:30', '07:30')]);
  assert.equal(stats.length, 1);
  assert.equal(stats[0].nights, 2);
  assert.equal(stats[0].avgMinutes, 420); // (420+420)/2 ; malam tanpa catatan tidak dihitung
  assert.equal(stats[0].onTarget, 2);
  const e = validateSleep({ date: '2026-12-22', sleepTime: '23:00', wakeTime: '06:00' }, '2026-12-23', [mkSleep('2026-12-22', '23:00', '06:00')], null);
  assert.ok(e.date); // duplikat malam
  assert.deepEqual(validateSleep({ date: '2026-12-22', sleepTime: '23:00', wakeTime: '06:00' }, '2026-12-23', [mkSleep('2026-12-22', '23:00', '06:00')], '2026-12-22'), {});
});

test('checklist: progres per tanggal dan riwayat tidak hilang saat hari berganti', () => {
  const tpl = getChecklistTemplate('INTI_TIU');
  const data = {
    dayPlans: {},
    checklists: {
      '2026-12-21': { date: '2026-12-21', checks: { [tpl[0].id]: true, [tpl[1].id]: true }, updatedAt: NOW },
      '2026-12-22': { date: '2026-12-22', checks: { 'ishoma-latihan': false }, updatedAt: NOW },
    },
  };
  const p = checklistProgress(data, '2026-12-21'); // Senin default = INTI_TIU
  assert.equal(p.done, 2);
  assert.equal(p.total, tpl.length);
  const hist = checklistHistory(data);
  assert.deepEqual(hist.map((h) => h.date), ['2026-12-21']); // 22 Des tanpa centang tidak masuk riwayat
});

const legacyV1 = (): LegacyAppData => ({
  version: 1,
  dayTypes: { '2026-12-22': 'PART_TIME' },
  checks: { '2026-12-21': { 'ishoma-latihan': true } },
  weeklyDone: { 'w0-berkas': true },
  tryouts: [{ id: 'to-1-baseline', title: 'TO #1 Al Faiz', evalType: 'TO_FULL', packageSlot: 'TO_1', date: null, twkScore: 75, twkCorrect: 15, tiuScore: 110, tiuCorrect: 22, tkpScore: 204, totalScore: 389, remainingMinutes: 20, weakestNotes: 'TWK kurang fokus di akhir.' }],
  drillings: [], errors: [], sleeps: [],
});
const fakeStorage = (v: string | null) => ({ getItem: () => v });

test('migrasi localStorage → penyimpanan: data terbawa, idempoten, tidak menimpa data baru', async () => {
  const legacy = readLegacy(fakeStorage(JSON.stringify(legacyV1())), 'k');
  assert.equal(legacy.kind, 'ok');
  const repo = new MemoryRepository();
  const r1 = await bootstrap(repo, legacy, NOW);
  assert.equal(r1.status, 'migrated');
  assert.equal(r1.legacyRetained, true);
  let snap = await repo.loadAll();
  assert.equal(snap.dayPlans[0].dayType, 'PART_TIME');
  assert.equal(snap.checklists[0].checks['ishoma-latihan'], true);
  assert.equal(snap.tasks.find((t) => t.id === 'w0-berkas')!.done, true);
  assert.equal(snap.tasks.find((t) => t.id === 'w3-to2')!.done, false);
  assert.equal(snap.tasks.filter((t) => t.inferred).length, 3);
  assert.equal(snap.tryouts.length, 1);
  assert.equal(snap.tryouts[0].id, BASELINE_TRYOUT_ID);
  assert.equal(totalOf(snap.tryouts[0]), 389);
  assert.equal(snap.tryouts[0].date, null);
  assert.equal(snap.tryouts[0].notes, 'TWK kurang fokus di akhir.');
  const total = TABLES.reduce((n, t) => n + snap[t].length, 0);

  // pengguna mengubah data, lalu migrasi dijalankan lagi
  await repo.put('tasks', { ...snap.tasks[0], title: 'DIUBAH', done: false });
  const r2 = await bootstrap(repo, legacy, '2027-01-01T00:00:00.000Z');
  assert.equal(r2.status, 'ready');
  snap = await repo.loadAll();
  assert.equal(TABLES.reduce((n, t) => n + snap[t].length, 0), total); // tidak ada duplikasi
  assert.equal(snap.tasks.find((t) => t.title === 'DIUBAH') !== undefined, true);

  // penanda dihapus (mis. kegagalan di tengah jalan) → put-if-absent tetap tidak menimpa
  (repo as unknown as { meta: Map<string, unknown> }).meta.delete(SEED_META_KEY);
  await bootstrap(repo, legacy, '2027-01-02T00:00:00.000Z');
  snap = await repo.loadAll();
  assert.equal(TABLES.reduce((n, t) => n + snap[t].length, 0), total);
  assert.equal(snap.tasks.find((t) => t.title === 'DIUBAH') !== undefined, true);
});

test('penyemaian awal tanpa data lama, data lama rusak, dan kegagalan verifikasi', async () => {
  const fresh = new MemoryRepository();
  const rf = await bootstrap(fresh, readLegacy(fakeStorage(null), 'k'), NOW);
  assert.equal(rf.status, 'fresh');
  assert.equal(rf.legacyRetained, false);
  const sf = await fresh.loadAll();
  assert.equal(sf.tryouts.length, 1);
  assert.equal(sf.drillings.length + sf.sleeps.length, 0); // tidak ada data fiktif
  assert.equal(sf.tasks.length, ROADMAP.length);

  const bad = new MemoryRepository();
  const rb = await bootstrap(bad, readLegacy(fakeStorage('{bukan json'), 'k'), NOW);
  assert.equal(rb.status, 'fresh');
  assert.match(rb.message ?? '', /tidak dimigrasi/);
  assert.equal(rb.legacyRetained, true);

  const broken: BootstrapStore = Object.assign(Object.create(Object.getPrototypeOf(new MemoryRepository())), new MemoryRepository());
  broken.addMissing = async () => {}; // tulis hilang → verifikasi harus gagal
  const rx = await bootstrap(broken, readLegacy(fakeStorage(JSON.stringify(legacyV1())), 'k'), NOW);
  assert.equal(rx.status, 'failed');
  assert.match(rx.message ?? '', /Verifikasi gagal/);
  assert.equal(await broken.getMeta(SEED_META_KEY), undefined); // tidak ditandai selesai
});

test('cadangan: ekspor v2 bolak-balik, impor v1, baris rusak dibuang', async () => {
  const repo = new MemoryRepository();
  await bootstrap(repo, readLegacy(fakeStorage(null), 'k'), NOW);
  const snap = await repo.loadAll();
  const text = JSON.stringify(buildBackup(snap, NOW));
  const back = parseBackup(text, NOW);
  assert.ok(back.ok && back.source === 'v2');
  if (back.ok) assert.deepEqual(back.snapshot.tasks, snap.tasks);

  const v1 = parseBackup(JSON.stringify(legacyV1()), NOW);
  assert.ok(v1.ok && v1.source === 'v1');
  assert.equal(parseBackup('{}', NOW).ok, false);
  assert.equal(parseBackup('bukan json', NOW).ok, false);

  const dirty = JSON.parse(text);
  dirty.sleeps = [{ id: 'a', date: '2026-12-22', sleepTime: '23:00', wakeTime: '06:00' }, { id: 'b', date: '2026-12-22', sleepTime: '22:00', wakeTime: '05:00' }, { nonsense: true }];
  dirty.drillings = [{ id: 'd', date: '2026-12-22', category: 'TIU', submateriId: 'tiu-tidak-ada', totalQuestions: 1, correctCount: 1, wrongCount: 0, blankCount: 0, durationMinutes: 1 }];
  const r = parseBackup(JSON.stringify(dirty), NOW);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.snapshot.sleeps.length, 1);
    assert.equal(r.snapshot.drillings.length, 0);
    assert.ok(r.warnings.length >= 2);
  }
});

test('MemoryRepository: CRUD dan replaceAll', async () => {
  const repo = new MemoryRepository();
  const d = mkDrill({});
  await repo.put('drillings', d);
  await repo.put('drillings', { ...d, correctCount: 9 });
  let s = await repo.loadAll();
  assert.equal(s.drillings.length, 1);
  assert.equal(s.drillings[0].correctCount, 9);
  await repo.remove('drillings', d.id);
  assert.equal((await repo.loadAll()).drillings.length, 0);
  await repo.replaceAll({ ...emptySnapshot(), sleeps: [mkSleep('2026-12-22', '23:00', '06:00')] });
  s = await repo.loadAll();
  assert.equal(s.sleeps.length, 1);
  assert.match(newId(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
