import { ShaderBackground } from '@/components/ui/simplex-noise-first-contact';

export default function ShaderBackgroundDemo() {
  return (
    <main
      id="conteudo"
      aria-label="Demonstração do efeito Simplex Noise"
      className="relative h-dvh w-full overflow-hidden bg-linear-to-tr from-rose-200 via-amber-50 to-indigo-300"
    >
      <ShaderBackground className="pointer-events-none absolute inset-0" />
    </main>
  );
}
