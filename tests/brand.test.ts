import { test } from "node:test";
import assert from "node:assert/strict";
import { BRAND } from "../src/lib/brand";
import { DAILY_PHRASES, greetingFor, phraseForDay } from "../src/lib/greeting";

test("marca Trix Pro com o nicho", () => {
  assert.equal(BRAND.name, "Trix Pro");
  assert.equal(BRAND.tagline, "Gestão para higienizadores de estofados");
  assert.equal(BRAND.company, "Trix Tech");
});

test("saudação conforme a hora", () => {
  assert.equal(greetingFor(0), "Boa noite");
  assert.equal(greetingFor(4), "Boa noite");
  assert.equal(greetingFor(5), "Bom dia");
  assert.equal(greetingFor(11), "Bom dia");
  assert.equal(greetingFor(12), "Boa tarde");
  assert.equal(greetingFor(17), "Boa tarde");
  assert.equal(greetingFor(18), "Boa noite");
  assert.equal(greetingFor(23), "Boa noite");
});

test("uma frase diferente para cada dia do mês", () => {
  assert.equal(DAILY_PHRASES.length, 31);
  assert.equal(new Set(DAILY_PHRASES).size, 31);
  for (let d = 1; d <= 31; d++) assert.equal(phraseForDay(d), DAILY_PHRASES[d - 1]);
  assert.notEqual(phraseForDay(1), phraseForDay(2));
  assert.equal(phraseForDay(0), DAILY_PHRASES[0]);
  assert.equal(phraseForDay(99), DAILY_PHRASES[30]);
});
