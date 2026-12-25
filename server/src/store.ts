/** Oda kayıtları: tek dosyalık SQLite. Oda kodu aynı zamanda kayıt kodudur. */
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export class Store {
  private db: DatabaseSync;
  constructor(file: string) {
    if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, json TEXT NOT NULL, updated INTEGER NOT NULL)');
    this.db.prepare('DELETE FROM rooms WHERE updated < ?').run(Date.now() - 60 * 864e5); // 60 gün
  }
  save(code: string, data: unknown) {
    this.db.prepare('INSERT INTO rooms VALUES(?,?,?) ON CONFLICT(code) DO UPDATE SET json=excluded.json, updated=excluded.updated')
      .run(code, JSON.stringify(data), Date.now());
  }
  load(code: string): any | null {
    const r = this.db.prepare('SELECT json FROM rooms WHERE code=?').get(code) as { json: string } | undefined;
    return r ? JSON.parse(r.json) : null;
  }
  close() { this.db.close(); }
}
