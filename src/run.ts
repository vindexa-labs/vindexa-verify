import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { getAddress, isAddress } from "viem";
import { missingFields } from "./fields.js";
import type { Check } from "./message.js";
import { canPay } from "./pay.js";
import { VINDEXA_SIGNER } from "./signer.js";
import { verifyCheck } from "./verify.js";

export const EXIT = { valid: 0, rule: 1, signature: 2, input: 3 } as const;

export type Io = {
  out: (line: string) => void;
  err: (line: string) => void;
  /** Reads all of standard input. Used when the file is "-". */
  stdin?: () => Promise<string>;
  now?: number;
};

const USAGE = `Usage: vindexa-verify <check.json|-> [--max-age <seconds>] [--signer <address>] [--pay] [--json]

Check a signed Vindexa verdict without the Vindexa server.
Give - to read the check from standard input.
Give --json to print the result as JSON.
Give --pay to also check that the check allows a payment now (verdict pay, less than 10 minutes old).

Exit codes: 0 valid, 1 valid but too old or not pay with --pay, 2 signature not valid, 3 bad input.`;

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

class InputError extends Error {}

async function readCheck(path: string, stdin: () => Promise<string>): Promise<Check> {
  let text: string;
  try { text = path === "-" ? await stdin() : await readFile(path, "utf8"); } catch { throw new InputError(path === "-" ? "Cannot read standard input." : `Cannot read ${path}.`); }
  let json: unknown;
  try { json = JSON.parse(text); } catch { throw new InputError("The check is not valid JSON."); }
  if (typeof json !== "object" || json === null || Array.isArray(json)) throw new InputError("The check must be a JSON object.");
  return json as Check;
}

export async function run(argv: string[], io: Io): Promise<number> {
  let args;
  try {
    args = parseArgs({ args: argv, allowPositionals: true, options: { "max-age": { type: "string" }, signer: { type: "string" }, pay: { type: "boolean" }, json: { type: "boolean" }, help: { type: "boolean", short: "h" } } });
  } catch (e) {
    io.err((e as Error).message);
    io.err(USAGE);
    return EXIT.input;
  }
  const { values, positionals } = args;
  if (values.help) { io.out(USAGE); return EXIT.valid; }
  if (positionals.length !== 1) { io.err(USAGE); return EXIT.input; }

  let maxAgeMs: number | undefined;
  if (values["max-age"] !== undefined) {
    const s = Number(values["max-age"]);
    if (!Number.isFinite(s) || s < 0) { io.err("Give --max-age as a number of seconds."); return EXIT.input; }
    maxAgeMs = s * 1000;
  }
  if (values.signer !== undefined && !isAddress(values.signer)) { io.err("Give --signer as an address (0x and 40 hex characters)."); return EXIT.input; }
  const signer = values.signer === undefined ? VINDEXA_SIGNER : getAddress(values.signer);

  let check: Check;
  try { check = await readCheck(positionals[0]!, io.stdin ?? readStdin); } catch (e) {
    if (!(e instanceof InputError)) throw e;
    io.err(e.message);
    return EXIT.input;
  }

  const v = await verifyCheck(check, { signer, maxAgeMs, now: io.now });
  const code = exitCode(check, v);
  const p = values.pay && code === EXIT.valid ? await canPay(check, { signer, now: io.now }) : undefined;
  const final = p && !p.ok ? EXIT.rule : code;
  if (values.json) {
    io.out(JSON.stringify({ ...v, ...(p ? { pay: p } : {}), exitCode: final }, null, 2));
    return final;
  }

  const seller = (check.seller as { address?: string } | null)?.address;
  if (v.valid) {
    io.out(v.signer === VINDEXA_SIGNER ? "Valid. Vindexa signed this check." : `Valid. ${v.signer} signed this check.`);
    io.out(`Verdict:  ${v.verdict}`);
    if (seller) io.out(`Seller:   ${seller}`);
    io.out(`Amount:   ${check.amount === null ? "none" : `${check.amount} USDG`}`);
    io.out(`Checked:  ${check.checkedAt} (${Math.round((v.ageMs ?? 0) / 1000)} s ago)`);
    io.out(`Signer:   ${v.signer}`);
  } else {
    io.out("Not valid.");
    for (const p of v.problems) io.out(`- ${p}`);
  }
  if (p?.ok) io.out(`Pay:      allowed, ${p.amount} USDG to ${p.seller}`);
  else if (p) {
    io.out("Pay:      not allowed");
    for (const problem of p.problems) io.out(`- ${problem}`);
  }
  return final;
}

function exitCode(check: Check, v: Awaited<ReturnType<typeof verifyCheck>>): number {
  if (v.valid) return EXIT.valid;
  if (v.ageMs === null || missingFields(check).length) return EXIT.input;
  if (v.recovered !== v.signer || check.signer !== v.signer) return EXIT.signature;
  return EXIT.rule;
}
