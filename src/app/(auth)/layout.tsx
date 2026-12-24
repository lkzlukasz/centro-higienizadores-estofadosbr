import Image from "next/image";
import Link from "next/link";
import { Logo, Seal } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-navy-900 lg:block">
        <Image src="/images/hero-higienizacao.jpg" alt="Profissional higienizando sofá com extratora" fill priority className="object-cover opacity-35" sizes="50vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-900/70 to-navy-900/30" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link href="/"><Logo dark /></Link>
          <div className="max-w-lg">
            <Seal />
            <h2 className="mt-5 text-4xl font-extrabold leading-tight text-white">
              Orçamentos, agenda e financeiro do seu negócio, no celular.
            </h2>
            <p className="mt-4 text-navy-100/80">
              Para quem presta serviço em casa, carro, beleza, saúde e bem-estar: monte orçamentos em minutos, marque na agenda e veja o dinheiro entrar no caixa.
            </p>
          </div>
          <p className="text-xs text-navy-100/50">© {new Date().getFullYear()} Trix Tech · Trix Pro, gestão para prestadores de serviço</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md animate-fade-in">
          <div className="mb-8 lg:hidden"><Link href="/"><Logo /></Link></div>
          {children}
        </div>
      </div>
    </div>
  );
}
