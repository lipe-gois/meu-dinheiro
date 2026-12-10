import Link from 'next/link';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, ChartNoAxesColumnIncreasing, ListChecks, Target } from 'lucide-react';
import { Brand } from '@/components/brand';
import { ThemeToggle } from '@/components/theme-toggle';
import { ShaderBackground } from '@/components/ui/simplex-noise-first-contact';

const features = [
  { icon: ListChecks, title: 'Registre em segundos', copy: 'Use o formulário ou escreva como você fala. Confira o lançamento e pronto.' },
  { icon: ChartNoAxesColumnIncreasing, title: 'Veja onde gastou', copy: 'Entenda seus gastos por categoria e compare o que entrou e saiu em cada mês.' },
  { icon: Target, title: 'Crie metas reais', copy: 'Escolha quanto quer gastar em cada categoria e acompanhe o limite ao longo do mês.' },
];

export default function Home() {
  return <div className="landing">
    <header className="public-header wrap">
      <Brand />
      <div className="public-actions">
        <nav aria-label="Conta"><Link className="button button-plain" href="/login">Entrar</Link><Link className="button button-primary" href="/cadastro">Criar conta</Link></nav>
        <ThemeToggle />
      </div>
    </header>
    <main id="conteudo">
      <section className="hero wrap">
        <div className="hero-copy">
          <h1>Entenda para onde <em>seu dinheiro vai.</em></h1>
          <p>Em menos de um minuto por dia, registre o que entra e sai, acompanhe seus gastos e crie metas que cabem no seu bolso.</p>
          <Link className="button button-primary hero-button" href="/cadastro">Começar agora <ArrowRight size={19} aria-hidden /></Link>
        </div>
        <div className="hero-visual relative isolate overflow-hidden">
          <ShaderBackground className="landing-shader pointer-events-none absolute inset-0" />
          <div className="preview relative">
            <div className="row spread preview-head"><strong>Visão geral</strong><span>Mês de exemplo</span></div>
            <div className="preview-balance"><span>Resultado do mês</span><strong>R$ 320,00</strong></div>
            <div className="preview-metrics">
              <div><ArrowDownLeft size={17} aria-hidden /><span>Entradas</span><strong>R$ 780,00</strong></div>
              <div><ArrowUpRight size={17} aria-hidden /><span>Despesas</span><strong>R$ 460,00</strong></div>
            </div>
            <div className="preview-chart">
              <div className="row spread"><strong>Despesas por categoria</strong><ChartNoAxesColumnIncreasing size={17} aria-hidden /></div>
              <div className="preview-bar" aria-hidden><span/><span/><span/></div>
              <div className="preview-legend"><span>Comida</span><span>Lazer</span><span>Outros</span></div>
            </div>
          </div>
        </div>
      </section>
      <section className="features wrap" aria-label="Recursos">
        {features.map(({ icon: Icon, title, copy }) => <article key={title}><span className="feature-icon"><Icon size={22} aria-hidden /></span><h2>{title}</h2><p>{copy}</p></article>)}
      </section>
    </main>
    <footer className="public-footer wrap"><Brand /><nav aria-label="Informações"><Link href="/privacidade">Privacidade</Link><Link href="/termos">Termos de uso</Link></nav></footer>
  </div>;
}
