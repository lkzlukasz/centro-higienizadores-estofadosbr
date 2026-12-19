"""Converte a apostila (markdown extraído do PDF com pymupdf4llm) em SQL de carga do curso.

Uso:
  python3 -c "import pymupdf4llm,sys;open('apostila.md','w').write(pymupdf4llm.to_markdown(sys.argv[1],ignore_images=True))" apostila.pdf
  python3 scripts/build_course_seed.py apostila.md supabase/migrations/20261219000005_course_content.sql
"""
import json, re, sys

src, out = sys.argv[1], sys.argv[2]
text = open(src, encoding="utf-8").read()

# --- limpeza ------------------------------------------------------------
text = re.sub(r"^[ \t]*\d+ / 82[ \t]*$", "", text, flags=re.M)                 # números de página
text = re.sub(r"^(Aula \d+\.\d+: .+?)[ \t]*$", r"### \1", text, flags=re.M)  # títulos de aula perdidos
text = re.sub(r"^(Módulo \d+: .+?)[ \t]*$", r"## \1", text, flags=re.M)  # títulos de módulo perdidos
text = re.sub(r"</?u>", "", text)
text = re.sub(r"^(#+ .*?)[ \t]+$", r"\1", text, flags=re.M)
text = text.rsplit("Anexo: prompts de imagem e vídeo", 1)[0]                  # anexo interno (produção)

def fix_tables(md: str) -> str:
    lines, out, header = md.split("\n"), [], None
    i = 0
    while i < len(lines):
        ln = lines[i]
        if ln.startswith("|"):
            # início de tabela: cabeçalho + separador
            if i + 1 < len(lines) and re.match(r"^\|[-|: ]+\|$", lines[i + 1]):
                # tabela continuada após quebra de página (mesmo cabeçalho)
                prev = next((x for x in reversed(out) if x.strip()), "")
                if header == ln and prev.startswith("|"):
                    while out and not out[-1].strip():
                        out.pop()
                    i += 2
                    continue
                header = ln
            row = ln.replace("<br>", " ")
            if not (row.startswith("|") and row in out[-40:] and not re.match(r"^\|[-|: ]+\|$", row)):
                out.append(row)
            i += 1
            continue
        if ln.strip():
            header = header if ln.startswith("|") else None
        out.append(ln)
        i += 1
    return "\n".join(out)

text = fix_tables(text)
text = re.sub(r"\n{3,}", "\n\n", text)

# --- estrutura ------------------------------------------------------------
sections = re.split(r"^## ", text, flags=re.M)[1:]
modules = []
for sec in sections:
    title, _, body = sec.partition("\n")
    title = title.strip()
    if title == "Sumário":
        continue
    parts = re.split(r"^### ", body, flags=re.M)
    intro = parts[0].strip()
    lessons = []
    for p in parts[1:]:
        lt, _, lb = p.partition("\n")
        lessons.append({"title": lt.strip(), "content": lb.strip()})
    modules.append({"title": title, "intro": intro, "lessons": lessons})

# Boas-vindas: um módulo "Comece aqui" com uma aula única
welcome = modules[0]
assert welcome["title"].startswith("Boas-vindas")
welcome_md = welcome["intro"] + "\n\n" + "\n\n".join(f"## {l['title']}\n\n{l['content']}" for l in welcome["lessons"])
modules[0] = {"title": "Comece aqui", "intro": "Como o curso funciona, como estudar e o plano de 12 semanas.",
              "lessons": [{"title": "Boas-vindas: como este curso funciona", "content": welcome_md}]}

# Foto real do processo de secagem na Aula 1.8
for m in modules:
    for l in m["lessons"]:
        if l["title"].startswith("Aula 1.8"):
            l["content"] = l["content"].replace(
                "Exemplo de secagem forçada (passo 14)",
                "![Secagem forçada com sopradores](/images/processo-sofa.jpg)\n\nExemplo de secagem forçada (passo 14)", 1)

def _cells(row: str) -> list[str]:
    r = row.strip()
    return [c.strip() for c in r[1:-1].split("|")]

def _is_row(l: str) -> bool:
    return l.startswith("|") and not l.startswith("|---")

def repair_tables(md: str) -> str:
    """Junta linhas de tabela quebradas na conversão do PDF (continuação de célula em nova linha)."""
    out: list[str] = []
    for l in md.split("\n"):
        if _is_row(l) and out:
            c = _cells(l); c0 = c[0]
            cont = (c0 == "" or re.match(r"^[a-zà-ú(]", c0)) and c0 != "pH"
            if not cont and _is_row(out[-1]):
                # célula anterior terminou "pendurada": preposição/conjunção ou parêntese aberto
                cont = any(re.search(r"(?:^|\s)(?:do|da|de|dos|das|em|a|e|ou|com|para)$", x) or x.count("(") > x.count(")")
                           for x in _cells(out[-1]))
            prev_i = len(out) - 1
            if cont and out[prev_i].startswith("|---") and prev_i >= 1 and _is_row(out[prev_i - 1]):
                prev_i -= 1  # continuação do cabeçalho
            if cont and _is_row(out[prev_i]):
                p = _cells(out[prev_i])
                if len(p) == len(c):
                    out[prev_i] = "|" + "|".join((a + " " + b).strip() for a, b in zip(p, c)) + "|"
                    continue
        out.append(l)
    # tabelas consecutivas com o mesmo cabeçalho viram uma só
    text = "\n".join(out)
    text = re.sub(r"(\n(\|[^\n]+\|)\n\|[-|]+\|\n(?:\|[^\n]+\|\n?)+)\n+\2\n\|[-|]+\|\n", r"\1", text)
    return text

AULA_1_4 = """Cinco grupos de equipamento formam a base do trabalho. A compra, os modelos e os preços ficam no Módulo 2; aqui você aprende a função de cada um.

|Equipamento|Função|Dica de uso|
|---|---|---|
|Extratora (injeção e sucção)|Injeta solução e aspira a água suja|Principal ferramenta; escolha pela potência de sucção e pela capacidade do tanque|
|Aspirador de pó (de preferência com filtro HEPA)|Remove sujeira seca antes de molhar|Aspirar bem reduz a lama de sujeira na extração|
|Pulverizador (borrifador)|Aplica pré-tratamento e solução limpadora de forma uniforme|Mantenha um por produto, identificado|
|Escovas macia, média e rotativa|Agitação mecânica para soltar a sujeira|Escovas ásperas só em carpetes e tecidos resistentes|
|Panos de microfibra, lona, calços e EPIs|Acabamento, proteção do piso e segurança|Leve sempre panos extras e uma lona maior que o sofá|"""

AULA_1_5_ROWS = """|Detergente neutro (pH próximo de 7)|Limpeza geral leve|Tecidos delicados, couro sintético, acabamento|Pouco poder contra gordura pesada|
|Detergente alcalino desengordurante|Remove gordura e sujeira pesada|Sintéticos resistentes, carpetes, bancos de carro|Pode desbotar, endurecer fibras; exige enxágue|
"""

for m in modules:
    for l in m["lessons"]:
        if l["title"].startswith("Aula 1.4:"):
            l["content"] = AULA_1_4  # a tabela original foi embaralhada na conversão (mesma página da Aula 1.5)
        elif l["title"].startswith("Aula 1.5:"):
            l["content"] = l["content"].replace("|Produto|Função|Onde usar|Cuidado|\n|---|---|---|---|\n",
                                                "|Produto|Função|Onde usar|Cuidado|\n|---|---|---|---|\n" + AULA_1_5_ROWS, 1)
        l["content"] = repair_tables(l["content"])

def minutes(md: str) -> int:
    return max(3, round(len(re.findall(r"\w+", md)) / 120))

def q(s: str) -> str:
    assert "$c$" not in s
    return "$c$" + s + "$c$"

covers = {i: f"/images/modulo-{i}.jpg" for i in range(1, 8)}
sql = ["-- Conteúdo do curso gerado por scripts/build_course_seed.py a partir da apostila. Idempotente.",
       "do $seed$", "declare v_course uuid; v_mod uuid;", "begin",
       "  if exists (select 1 from public.courses where slug = 'higienizacao-de-estofados-e-gestao') then return; end if;",
       "  insert into public.courses (slug, title, subtitle, description, cover_url, level, status, sort_order) values ("
       "'higienizacao-de-estofados-e-gestao', 'Profissional de higienização de estofados e gestão de negócios', "
       + q("Do primeiro serviço à empresa organizada: técnica, preço, clientes, anúncios, atendimento e gestão.") + ", "
       + q("Este curso leva você do zero ao primeiro cliente pagante e, depois, a uma operação organizada de higienização de estofados, "
           "com preço certo, agenda cheia e anúncios que geram conversas no WhatsApp. São sete módulos com aulas numeradas, "
           "exemplos em reais (R$), exercícios e um entregável que você produz para a sua própria empresa.") +
       ", '/images/modulo-1.jpg', 'Do iniciante ao gestor', 'published', 1) returning id into v_course;",
       "  insert into public.plan_courses (plan_id, course_id) select id, v_course from public.plans where slug = 'profissional' on conflict do nothing;"]

total = 0
for mi, m in enumerate(modules):
    num = re.match(r"Módulo (\d+)", m["title"])
    cover = covers.get(int(num.group(1))) if num else None
    sql.append(f"  insert into public.course_modules (course_id, title, description, cover_url, sort_order) values (v_course, {q(m['title'])}, {q(m['intro'][:600]) if m['intro'] else 'null'}, {('\'' + cover + '\'') if cover else 'null'}, {mi}) returning id into v_mod;")
    for li, l in enumerate(m["lessons"]):
        free = bool(re.match(r"Aula 1\.[123]:", l["title"])) or m["title"] == "Comece aqui"
        summary = re.sub(r"[#*|>\[\]!]", "", l["content"]).strip().split("\n")[0][:240]
        sql.append(f"  insert into public.lessons (course_id, module_id, title, summary, content_md, duration_minutes, is_free_preview, sort_order) values "
                   f"(v_course, v_mod, {q(l['title'])}, {q(summary)}, {q(l['content'])}, {minutes(l['content'])}, {str(free).lower()}, {li});")
        total += 1
sql.append("  insert into public.lesson_assets (course_id, lesson_id, kind, title, storage_path, sort_order) values "
           "(v_course, null, 'pdf', 'Apostila completa do aluno (PDF)', 'courses/' || v_course || '/apostila.pdf', 0);")
sql += ["end", "$seed$;"]
open(out, "w", encoding="utf-8").write("\n".join(sql) + "\n")
print(json.dumps({"modules": len(modules), "lessons": total, "titles": [m["title"] for m in modules]}, ensure_ascii=False, indent=1))
