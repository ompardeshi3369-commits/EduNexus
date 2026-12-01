export type VoiceCommand = { roll: string; present: boolean };

const WORDS: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  to: "2",
  too: "2",
  three: "3",
  four: "4",
  for: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
  thirteen: "13",
  fourteen: "14",
  fifteen: "15",
  sixteen: "16",
  seventeen: "17",
  eighteen: "18",
  nineteen: "19",
  twenty: "20",
};

/**
 * Parses spoken roll calls, supporting:
 * - "roll number 1", "roll no 135", "roll 201" (defaults to present)
 * - "135", "201", "1" (direct number call, defaults to present)
 * - "roll 5 absent", "roll no 12 present", "5 yes", "8 no"
 */
export function parseVoiceCommands(text: string): VoiceCommand[] {
  let t = text.toLowerCase().replace(/[,.-]/g, " ");
  const words = t.split(/\s+/).map((w) => WORDS[w] ?? w);
  t = words.join(" ");

  const out: VoiceCommand[] = [];
  const handledRolls = new Set<string>();

  // 1. Explicit: e.g. "roll 201 present", "roll 201 absent", "5 yes", "8 no"
  const explicitRe = /(?:roll\s*(?:number|no|num)?\s*)?(\d+)\s*(?:is\s*)?(present|absent|p|a|yes|no)\b/gi;
  for (const m of t.matchAll(explicitRe)) {
    const roll = m[1];
    if (!roll) continue;
    const status = m[2]?.toLowerCase() ?? "present";
    const present = ["present", "p", "yes"].includes(status);
    out.push({ roll, present });
    handledRolls.add(roll);
  }

  // 2. Roll call phrases without explicit status (defaults to present):
  // e.g. "roll number 135", "roll no 201", "roll 1"
  const rollCallRe = /roll\s*(?:number|no|num)?\s*(\d+)\b/gi;
  for (const m of t.matchAll(rollCallRe)) {
    const roll = m[1];
    if (roll && !handledRolls.has(roll)) {
      out.push({ roll, present: true });
      handledRolls.add(roll);
    }
  }

  // 3. Standalone numbers if just calling numbers (e.g. "135", "201", "1")
  if (out.length === 0) {
    const standaloneRe = /\b(\d{1,4})\b/g;
    for (const m of t.matchAll(standaloneRe)) {
      const roll = m[1];
      if (roll && !handledRolls.has(roll)) {
        out.push({ roll, present: true });
        handledRolls.add(roll);
      }
    }
  }

  return out;
}

/**
 * Matches a spoken number against full student roll numbers:
 * - Exact match: "MC2628201" === "MC2628201"
 * - Suffix match: "MC2628201" ends with "201"
 * - Last 3 digits as number: "MC2628001" -> 1 === 1 ("roll 1")
 * - Trailing digits: "DEMO005" -> 5 === 5 ("roll 5")
 */
export function matchRoll(studentRoll: string, spoken: string): boolean {
  const sNorm = studentRoll.trim().toUpperCase();
  const spNorm = spoken.trim().toUpperCase();

  // 1. Exact match
  if (sNorm === spNorm) return true;

  // 2. Direct suffix string match (e.g. MC2628201 ends with 201, MC2628135 ends with 135)
  if (sNorm.endsWith(spNorm)) return true;

  // 3. Match numeric trailing portion
  const numMatch = sNorm.match(/(\d+)$/);
  if (numMatch && numMatch[1]) {
    const studentDigits = numMatch[1];
    const spokenNum = parseInt(spNorm, 10);

    if (!isNaN(spokenNum)) {
      // Check last 3 digits as integer (e.g. "MC2628001" -> "001" -> 1 matches spoken "1")
      const last3 = studentDigits.length >= 3 ? studentDigits.slice(-3) : studentDigits;
      if (parseInt(last3, 10) === spokenNum) return true;

      // Check full trailing digits as integer
      if (parseInt(studentDigits, 10) === spokenNum) return true;
    }
  }

  return false;
}
