import { readFileSync } from "node:fs";
import type { Check } from "../src/message.js";

export const fixture = (name: "pay" | "stop"): Check => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), "utf8"));
