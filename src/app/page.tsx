import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, BarChart3, BookOpen, Calculator, CheckCircle2, Headphones, LifeBuoy, Package, PlayCircle, Star, Wallet,
} from "lucide-react";
import { Logo, Seal } from "@/components/logo";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const revalidate = 300;

const MODULES = [
  { n: 1, t: "Fundamentos da higienização", d: "Tecidos, químicos, diluições, processo completo e segurança.", img: "/images/modulo-1.jpg" },
  { n: 2, t: "Equipamentos e investimento inicial", d: "Kits em três níveis, fornecedores e cálculo do investimento.", img: "/images/modulo-2.jpg" },
  { n: 3, t: "Precificação dos serviços", d: "Custo real, lucro líquido, tabela de preços e deslocamento.", img: "/images/modulo-3.jpg" },
  { n: 4, t: "Como conseguir clientes", d: "Canais gratuitos, parcerias, ofertas e fechamento.", img: "/images/modulo-4.jpg" },
  { n: 5, t: "Tráfego pago e anúncios", d: "Campanhas para WhatsApp, testes e escala com controle.", img: "/images/modulo-5.jpg" },
  { n: 6, t: "Atendimento, agenda e pós-venda", d: "Scripts, rotas, avaliações, garantia e recompra.", img: "/images/modulo-6.jpg" },
  { n: 7, t: "Administração e crescimento", d: "MEI, fluxo de caixa, metas, equipe e expansão.", img: "/images/modulo-7.jpg" },
];

const TOOLS = [
  { icon: BookOpen, t: "Escola digital", d: "Aulas em vídeo, áudio MP3 e apostilas em PDF, com progresso salvo." },
  { icon: Calculator, t: "Calculadora de orçamentos", d: "Orçamentos por peça, lugar ou m², em PDF e direto no WhatsApp." },
  { icon: Wallet, t: "Gestão financeira", d: "Entradas, saídas e saldo calculados automaticamente." },
  { icon: BarChart3, t: "Dashboard do negócio", d: "Faturamento, serviços e ticket médio em gráficos." },
  { icon: Package, t: "Produtos e equipamentos", d: "Recomendações de químicos, extratoras e acessórios." },
  { icon: LifeBuoy, t: "Suporte e mentorias", d: "Chamados com acompanhamento e mentorias com especialistas." },
];

async function getPublicData() {
  if (!isSupabaseConfigured) return { reviews: [] as Review[] };
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("public_reviews").select("*").order("is_featured", { ascending: false }).order("created_at", { ascending: false }).limit(6);
    return { reviews: (data ?? []) as Review[] };
  } catch {
    return { reviews: [] as Review[] };
  }
}
interface Review { id: string; rating: number; body: string; display_name: string; photo_url: string | null; plan_name: string | null }

export default async function Home() {
  const { reviews } = await getPublicData();
  return (
    <div className="bg-white">
      {/* Header */}
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Logo dark />
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link href="/login" className="rounded-xl px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">Entrar</Link>
            <Link href="/cadastro" className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-brand-500/30 hover:bg-brand-600">Criar conta</Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-900">
        <Image src="/images/modulo-1.jpg" alt="Profissional higienizando sofá com extratora" fill priority className="object-cover object-right opacity-40" sizes="100vw" />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-900/90 to-navy-900/30" />
        <div className="relative mx-auto max-w-7xl px-5 pb-24 pt-36 sm:px-8 lg:pb-32 lg:pt-44">
          <div className="max-w-2xl animate-fade-in">
            <Seal />
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] text-white sm:text-5xl lg:text-6xl">
              A escola e o centro de apoio do <span className="text-brand-400">higienizador de estofados</span>.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-navy-100/85">
              Aprenda a técnica, precifique com segurança, controle suas finanças e acompanhe seus resultados.
              Tudo o que você precisa para transformar a higienização em uma empresa organizada.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/cadastro" className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 font-semibold text-white shadow-xl shadow-brand-500/30 transition hover:bg-brand-600">
                Começar grátis <ArrowRight className="size-5" />
              </Link>
              <a href="#curso" className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-6 py-3.5 font-semibold text-white transition hover:bg-white/10">
                <PlayCircle className="size-5" /> Conhecer o curso
              </a>
            </div>
            <ul className="mt-10 grid gap-3 text-sm text-navy-100/80 sm:grid-cols-3">
              {["7 módulos completos", "Vídeo, áudio MP3 e PDF", "Ferramentas de gestão"].map((t) => (
                <li key={t} className="flex items-center gap-2"><CheckCircle2 className="size-4 text-brand-400" />{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Tools */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-widest text-brand-600">Muito mais que um curso</p>
          <h2 className="mt-3 text-3xl font-extrabold text-navy-900 sm:text-4xl">Formação, gestão e apoio no mesmo lugar</h2>
          <p className="mt-4 text-slate-600">Do primeiro serviço à empresa organizada: a plataforma acompanha cada etapa do seu negócio.</p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map(({ icon: Icon, t, d }) => (
            <div key={t} className="group rounded-2xl border border-slate-200 p-6 transition hover:-translate-y-0.5 hover:border-navy-100 hover:shadow-xl hover:shadow-navy-900/5">
              <span className="grid size-12 place-items-center rounded-xl bg-navy-900 text-brand-400 transition group-hover:bg-brand-500 group-hover:text-white"><Icon className="size-6" /></span>
              <h3 className="mt-5 text-lg font-bold text-navy-900">{t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Course */}
      <section id="curso" className="bg-navy-50 py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid items-end gap-6 lg:grid-cols-2">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-brand-600">Curso principal</p>
              <h2 className="mt-3 text-3xl font-extrabold text-navy-900 sm:text-4xl">Profissional de higienização de estofados e gestão de negócios</h2>
            </div>
            <p className="text-slate-600 lg:pb-1">
              Sete módulos com aulas numeradas, exemplos em reais, exercícios e um entregável para a sua própria empresa.
              Assista em vídeo, ouça em MP3 ou estude pela apostila.
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {MODULES.map((m) => (
              <article key={m.n} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70">
                <div className="relative aspect-video"><Image src={m.img} alt={`Capa do módulo ${m.n}`} fill className="object-cover" sizes="(min-width:1024px) 25vw, 50vw" /></div>
                <div className="p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-600">Módulo {m.n}</p>
                  <h3 className="mt-1 font-bold text-navy-900">{m.t}</h3>
                  <p className="mt-1.5 text-sm text-slate-600">{m.d}</p>
                </div>
              </article>
            ))}
            <article className="flex flex-col justify-between rounded-2xl bg-navy-900 p-6 text-white">
              <div>
                <Headphones className="size-8 text-brand-400" />
                <h3 className="mt-4 text-lg font-bold">Materiais de apoio</h3>
                <p className="mt-2 text-sm text-navy-100/80">Checklists, modelo de orçamento, termo de ciência, contrato, planilha financeira e plano de 90 dias.</p>
              </div>
              <Link href="/cadastro" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-400 hover:underline">Acessar <ArrowRight className="size-4" /></Link>
            </article>
          </div>
        </div>
      </section>

      {/* Real photo + process */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:py-28">
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-2xl shadow-navy-900/20">
          <Image src="/images/processo-sofa.jpg" alt="Sofá em secagem com sopradores após a higienização" fill className="object-cover" sizes="(min-width:1024px) 50vw, 100vw" />
        </div>
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-brand-600">Prática de verdade</p>
          <h2 className="mt-3 text-3xl font-extrabold text-navy-900 sm:text-4xl">Do diagnóstico do tecido à secagem final</h2>
          <ul className="mt-6 space-y-4 text-slate-700">
            {[
              "Identifique o tecido e escolha o produto e a diluição corretos.",
              "Siga um processo padronizado, com vistoria antes e depois.",
              "Calcule o preço com base no seu custo real e no seu lucro.",
              "Registre cada serviço e acompanhe o faturamento automaticamente.",
            ].map((t) => (
              <li key={t} className="flex gap-3"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand-500" />{t}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Reviews (somente aprovadas e autorizadas) */}
      {reviews.length > 0 && (
        <section className="bg-navy-50 py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <h2 className="text-3xl font-extrabold text-navy-900">O que dizem os profissionais</h2>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {reviews.map((r) => (
                <figure key={r.id} className="card p-6">
                  <div className="flex gap-0.5 text-brand-500">{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`size-4 ${i < r.rating ? "fill-current" : "opacity-25"}`} />)}</div>
                  <blockquote className="mt-3 text-sm leading-relaxed text-slate-700">“{r.body}”</blockquote>
                  <figcaption className="mt-4 text-sm font-semibold text-navy-900">{r.display_name}{r.plan_name && <span className="font-normal text-slate-500"> · Plano {r.plan_name}</span>}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-navy-900 px-8 py-14 text-center sm:px-16">
          <div className="absolute -right-24 -top-24 size-72 rounded-full bg-brand-500/20 blur-3xl" />
          <h2 className="relative text-3xl font-extrabold text-white sm:text-4xl">Comece hoje, no plano gratuito</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-navy-100/80">Crie sua conta, monte sua tabela de preços e registre seus primeiros serviços. Evolua para o plano pago quando quiser.</p>
          <Link href="/cadastro" className="relative mt-8 inline-flex items-center gap-2 rounded-xl bg-brand-500 px-7 py-3.5 font-semibold text-white shadow-xl shadow-brand-500/30 hover:bg-brand-600">
            Criar conta grátis <ArrowRight className="size-5" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 text-sm text-slate-500 sm:flex-row sm:px-8">
          <Logo />
          <p>© {new Date().getFullYear()} Centro Profissional de Formação de Higienizadores de Estofados</p>
        </div>
      </footer>
    </div>
  );
}
