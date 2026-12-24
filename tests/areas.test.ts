import { test } from "node:test";
import assert from "node:assert/strict";
import { AREAS, areaById, parseArea, showsForArea } from "../src/lib/areas";
import { BRAND } from "../src/lib/brand";

test("marca: aplicativo Trix Pro da empresa Trix Tech, para prestadores de serviço", () => {
  assert.equal(BRAND.name, "Trix Pro");
  assert.equal(BRAND.company, "Trix Tech");
  assert.equal(BRAND.tagline, "Gestão para prestadores de serviço");
});

test("cinco áreas: casa, carro, beleza, saúde e bem-estar, cada uma com a sua cor", () => {
  assert.deepEqual(AREAS.map((a) => a.id), ["casa", "carro", "beleza", "saude", "bem-estar"]);
  assert.equal(new Set(AREAS.map((a) => a.colors[500])).size, 5);
  assert.equal(areaById("casa").colors[500], "#2563eb");      // higienização: azul
  assert.equal(areaById("beleza").colors[500], "#db2777");    // beleza: rosa
});

test("só a área Casa (higienização) tem o curso", () => {
  assert.deepEqual(AREAS.filter((a) => a.hasCourse).map((a) => a.id), ["casa"]);
});

test("parseArea aceita só áreas conhecidas", () => {
  assert.equal(parseArea("beleza"), "beleza");
  assert.equal(parseArea("BELEZA"), null);
  assert.equal(parseArea("pets"), null);
  assert.equal(parseArea(undefined), null);
  assert.equal(parseArea(42), null);
});

test("itens só da higienização aparecem apenas para a área Casa", () => {
  assert.equal(showsForArea(["casa"], "casa"), true);
  assert.equal(showsForArea(["casa"], "carro"), false);
  assert.equal(showsForArea(undefined, "carro"), true);
  assert.equal(showsForArea(["casa"], null), true); // equipe sem área vê tudo
});
