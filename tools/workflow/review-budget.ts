// A local, transactional model of the shared service required by the hosted gate.
// Never put this database in PR artifacts or use a runner-local file as a cloud budget.
import { DatabaseSync } from 'node:sqlite';
import { positive, repo, requireState } from './authority.ts';

// Integer nanodollars prevent rounding a reservation down to zero. Rates are per token.
export const PR_CAP = 2_000_000_000;
export const MONTH_CAP = 30_000_000_000;
export type Rates = { model: string; input: number; cached: number; output: number; validUntil: number };
export type Usage = { input_tokens: number; output_tokens: number; input_tokens_details: { cached_tokens: number } };
export type Reservation = { pr: number; id: string; month: string; reserved: number };
export interface Budget {
  reserve(pr: number, id: string, maxInput: number, maxOutput: number, rates: Rates, now: number): Reservation;
  settle(id: string, usage: Usage): number;
  reconciled(pr: number): boolean;
}

function cost(r: Pick<Rates,'input'|'cached'|'output'>, input: number, output: number, cached = 0) {
  requireState(positive(input) && Number.isSafeInteger(output) && output >= 0 &&
    Number.isSafeInteger(cached) && cached >= 0 && cached <= input &&
    positive(r.input) && positive(r.output) && Number.isSafeInteger(r.cached) &&
    r.cached >= 0 && r.cached <= r.input, 'Invalid token counts or rates');
  const total = (input - cached) * r.input + cached * r.cached + output * r.output;
  requireState(Number.isSafeInteger(total), 'Invalid cost');
  return total;
}

export class LocalBudget implements Budget {
  private readonly db: DatabaseSync;
  constructor(file: string) {
    this.db = new DatabaseSync(file);
    this.db.exec(`PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS calls (
        id TEXT PRIMARY KEY, repository TEXT NOT NULL, pr INTEGER NOT NULL, month TEXT NOT NULL,
        model TEXT NOT NULL, input INTEGER NOT NULL, cached INTEGER NOT NULL, output INTEGER NOT NULL,
        maxInput INTEGER NOT NULL, maxOutput INTEGER NOT NULL, reserved INTEGER NOT NULL,
        actual INTEGER, usage TEXT
      ) STRICT;`);
  }

  reserve(pr: number, id: string, maxInput: number, maxOutput: number, rates: Rates, now: number) {
    requireState(positive(pr) && /^[a-zA-Z0-9_-]{1,128}$/.test(id) && positive(maxOutput) &&
      positive(now) && positive(rates.validUntil) && rates.validUntil > now &&
      /^[a-zA-Z0-9.-]{1,80}$/.test(rates.model), 'Missing or expired rate card');
    const month = new Date(now).toISOString().slice(0,7);
    const reserved = cost(rates,maxInput,maxOutput);
    this.db.exec('BEGIN IMMEDIATE');
    try {
      // An unresolved call carries its full hold across month boundaries.
      const row = this.db.prepare(`
        SELECT COALESCE(SUM(CASE WHEN pr=? THEN COALESCE(actual,reserved) ELSE 0 END),0) AS lifetime,
               COALESCE(SUM(CASE WHEN month=? OR actual IS NULL THEN COALESCE(actual,reserved) ELSE 0 END),0) AS monthly
        FROM calls WHERE repository=?`).get(pr,month,repo)!;
      requireState(Number(row.lifetime)+reserved <= PR_CAP && Number(row.monthly)+reserved <= MONTH_CAP,
        'Review budget exhausted');
      this.db.prepare(`INSERT INTO calls
        (id,repository,pr,month,model,input,cached,output,maxInput,maxOutput,reserved)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(id,repo,pr,month,rates.model,rates.input,rates.cached,
          rates.output,maxInput,maxOutput,reserved);
      this.db.exec('COMMIT');
      return { pr,id,month,reserved };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  settle(id: string, usage: Usage) {
    const row = this.db.prepare('SELECT * FROM calls WHERE id=? AND repository=? AND actual IS NULL').get(id,repo);
    requireState(row && usage?.input_tokens <= Number(row.maxInput) && usage.output_tokens <= Number(row.maxOutput),
      'Unconfirmed usage or duplicate settlement');
    const actual = cost({input:Number(row.input),output:Number(row.output),cached:Number(row.cached)},
      usage.input_tokens,usage.output_tokens,usage.input_tokens_details?.cached_tokens);
    requireState(Number.isSafeInteger(usage.input_tokens_details?.cached_tokens) && actual <= Number(row.reserved),
      'Incomplete usage');
    const result = this.db.prepare('UPDATE calls SET actual=?,usage=? WHERE id=? AND actual IS NULL')
      .run(actual,JSON.stringify(usage),id);
    requireState(result.changes === 1,'Conflicting settlement');
    return actual;
  }

  reconciled(pr: number) {
    return positive(pr) && !this.db.prepare('SELECT 1 FROM calls WHERE repository=? AND pr=? AND actual IS NULL')
      .get(repo,pr);
  }

  close() { this.db.close(); }
}
