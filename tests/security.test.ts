// Testes de segurança de redirecionamento e utilidades.
import assert from "node:assert/strict";
import { test } from "node:test";
import { safeRedirectPath } from "../src/lib/safe-redirect";

test("aceita caminhos internos", () => {
  assert.equal(safeRedirectPath("/dashboard"), "/dashboard");
  assert.equal(safeRedirectPath("/auth/redefinir-senha"), "/auth/redefinir-senha");
  assert.equal(safeRedirectPath("/cursos/x?aula=2#topo"), "/cursos/x?aula=2#topo");
});

test("bloqueia redirecionamento para outros sites", () => {
  for (const bad of ["//evil.com", "/\\evil.com", "\\\\evil.com", "https://evil.com", "javascript:alert(1)", "/\tevil", "", null, undefined]) {
    assert.equal(safeRedirectPath(bad as string), "/dashboard", String(bad));
  }
});

test("safeRedirectPath bloqueia barra invertida vinda do link de login (?next=/%5Cevil.com)", () => {
  const next = new URLSearchParams("next=/%5Cevil.com").get("next");
  assert.equal(safeRedirectPath(next), "/dashboard");
});
