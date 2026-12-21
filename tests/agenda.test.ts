// Testes das funções de calendário da agenda.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addMinutes, depositFromPercent, gridRange, groupByDay, monthGrid, overlaps, suggestDuration, toMinutes, weekDays, whatsappConfirmUrl,
} from "../src/lib/agenda";

test("duração sugerida: 60 min por unidade, entre 60 e 480", () => {
  assert.equal(suggestDuration(0), 60);
  assert.equal(suggestDuration(3), 180);
  assert.equal(suggestDuration(20), 480);
});

test("soma minutos ao horário sem passar da meia-noite", () => {
  assert.equal(addMinutes("09:00", 150), "11:30");
  assert.equal(addMinutes("23:00", 120), "23:59");
  assert.equal(addMinutes("09:00:00", 30), "09:30");
  assert.equal(toMinutes("10:30:00"), 630);
});

test("sobreposição de horários", () => {
  assert.equal(overlaps("09:00", 120, "10:30", 60), true);
  assert.equal(overlaps("09:00", 120, "11:00", 60), false);
});

test("semana começa na segunda e mês tem 6 semanas", () => {
  const w = weekDays("2027-01-13");
  assert.equal(w.length, 7);
  assert.equal(w[0], "2027-01-11");
  assert.equal(w[6], "2027-01-17");
  const m = monthGrid("2027-01-13");
  assert.equal(m.length, 42);
  assert.equal(m[0], "2026-12-28");
});

test("sinal em porcentagem arredonda para centavos", () => {
  assert.equal(depositFromPercent(333.33, 20), 66.67);
});

test("groupByDay separa sem horário", () => {
  const g = groupByDay([
    { id: "a", service_date: "2027-01-11", start_time: "14:00:00" },
    { id: "b", service_date: "2027-01-11", start_time: null },
    { id: "c", service_date: "2027-01-11", start_time: "08:00:00" },
    { id: "d", service_date: "2027-01-12", start_time: "09:00" },
  ]);
  assert.deepEqual(g["2027-01-11"].timed.map((x) => x.id), ["c", "a"]);
  assert.deepEqual(g["2027-01-11"].untimed.map((x) => x.id), ["b"]);
  assert.equal(g["2027-01-12"].timed.length, 1);
});

test("link de confirmação pelo WhatsApp", () => {
  const url = whatsappConfirmUrl("(11) 98888-7777", { client: "Ana", date: "2027-01-11", time: "09:00:00" });
  assert.ok(url?.startsWith("https://wa.me/5511988887777?text="));
  const text = decodeURIComponent(url!.split("?text=")[1]);
  assert.ok(text.includes("11/01/2027 às 09:00"));
  assert.ok(text.startsWith("Olá, Ana!"));
  assert.equal(whatsappConfirmUrl(null, { client: "Ana", date: "2027-01-11", time: null }), null);
  const semHora = decodeURIComponent(whatsappConfirmUrl("5511988887777", { client: "Ana", date: "2027-01-11", time: null })!.split("?text=")[1]);
  assert.equal(semHora, "Olá, Ana! Confirmando a higienização em 11/01/2027. Qualquer imprevisto, me avise por aqui.");
});

test("grade da semana se estende para serviços fora de 07:00–20:00", () => {
  assert.deepEqual(gridRange([]), { startH: 7, endH: 20 });
  assert.deepEqual(gridRange([{ start_time: "05:30:00", duration_minutes: 60 }]), { startH: 5, endH: 20 });
  assert.deepEqual(gridRange([{ start_time: "19:00", duration_minutes: 180 }]), { startH: 7, endH: 22 });
  assert.deepEqual(gridRange([{ start_time: "23:00", duration_minutes: 120 }, { start_time: null, duration_minutes: 60 }]), { startH: 7, endH: 24 });
});
