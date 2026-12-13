'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Animação de entrada do site: o foguete na plataforma em Marte liga os propulsores enquanto a barra carrega
 * (sem viagem Terra → Marte). A fumaça nasce no meio e some ANTES de chegar nas bordas (nunca é cortada).
 * Aparece uma vez por sessão; "pular" a qualquer momento. `previa` repete sem parar (aba do painel).
 */
const DURA = 3600;

export default function Entrada({ previa = false }: { previa?: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [visivel, setVisivel] = useState(previa);
  const [saindo, setSaindo] = useState(false);
  const caminho = usePathname();

  useEffect(() => {
    if (previa || /^\/(entrada|jogar|painel)/.test(caminho ?? '')) return;   // prévia e testes do painel: sem entrada
    try { if (sessionStorage.getItem('omz_entrada')) return; sessionStorage.setItem('omz_entrada', '1'); } catch { return; }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setVisivel(true);
  }, [previa, caminho]);

  useEffect(() => {
    if (!visivel) return;
    const c = cv.current!, x = c.getContext('2d')!;
    let raf = 0, t0 = performance.now();
    const fumaca: { x: number; y: number; vx: number; vy: number; r: number; v: number }[] = [];
    const estrelas = Array.from({ length: 70 }, (_, i) => ({ x: (i * 137.5) % 1, y: ((i * 61.7) % 1) * 0.55, b: (i % 4) / 4 }));

    const quadro = (agora: number) => {
      const W = c.width = c.clientWidth * Math.min(2, devicePixelRatio || 1), H = c.height = c.clientHeight * Math.min(2, devicePixelRatio || 1);
      const u = Math.min(W, H) / 100;   // unidade: 1% do menor lado (tudo escala junto)
      let t = agora - t0;
      if (previa && t > DURA + 1200) { t0 = agora; t = 0; fumaca.length = 0; }
      const k = Math.min(1, t / DURA);
      x.imageSmoothingEnabled = true;
      // céu de Marte (estilo novo, 13/12/2026: degradês suaves, sem pixel)
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0f1118'); g.addColorStop(0.45, '#3a2a3c'); g.addColorStop(0.72, '#b8664a'); g.addColorStop(0.8, '#e0a07a');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (const e of estrelas) { x.fillStyle = `rgba(255,255,255,${0.25 + 0.55 * e.b})`; x.beginPath(); x.arc(e.x * W, e.y * H, u * (0.12 + 0.18 * e.b), 0, 7); x.fill(); }
      const sol = x.createRadialGradient(W * 0.78, H * 0.58, 0, W * 0.78, H * 0.58, u * 40);
      sol.addColorStop(0, 'rgba(255,236,210,0.85)'); sol.addColorStop(0.15, 'rgba(255,210,170,0.45)'); sol.addColorStop(1, 'rgba(255,190,150,0)');
      x.fillStyle = sol; x.fillRect(0, 0, W, H);
      const fb = x.createRadialGradient(W * 0.8 - u, H * 0.18 - u, u * 0.5, W * 0.8, H * 0.18, u * 3.2);
      fb.addColorStop(0, '#eadccb'); fb.addColorStop(1, '#7d6c5e'); x.fillStyle = fb; x.beginPath(); x.arc(W * 0.8, H * 0.18, u * 3, 0, 7); x.fill();   // Fobos
      // morros (2 camadas) e chão
      const morro = (base: number, amp: number, s: number, cor: string) => {
        x.fillStyle = cor; x.beginPath(); x.moveTo(0, H);
        for (let i = 0; i <= 60; i++) { const px = (W * i) / 60; x.lineTo(px, H * base - u * amp * (0.6 + 0.4 * Math.sin(i * 0.37 + s) + 0.25 * Math.sin(i * 1.3 + s * 2))); }
        x.lineTo(W, H); x.closePath(); x.fill();
      };
      morro(0.74, 9, 1, '#8a4532'); morro(0.8, 5, 4, '#7a3a26');
      const ch = x.createLinearGradient(0, H * 0.8, 0, H);
      ch.addColorStop(0, '#b85f38'); ch.addColorStop(1, '#6e2f16'); x.fillStyle = ch; x.fillRect(0, H * 0.8, W, H * 0.2);
      // plataforma de lançamento (concreto escuro com faixa tracejada e luzes nos cantos)
      const cx = W / 2, base = H * 0.82;
      x.fillStyle = 'rgba(30,8,4,0.35)'; x.beginPath(); x.ellipse(cx + u * 2, base + u * 0.6, u * 20, u * 2.4, 0, 0, 7); x.fill();
      const pg = x.createLinearGradient(0, base - u * 3, 0, base); pg.addColorStop(0, '#5d6068'); pg.addColorStop(1, '#2a2c32');
      x.fillStyle = pg; x.beginPath(); x.roundRect(cx - u * 17, base - u * 3, u * 34, u * 3, u * 0.8); x.fill();
      x.fillStyle = '#ffb547'; for (let i = -14; i <= 13; i += 4) { x.beginPath(); x.roundRect(cx + i * u, base - u * 1.9, u * 2, u * 0.5, u * 0.2); x.fill(); }
      for (const s of [-1, 1]) { const b = 0.5 + 0.5 * Math.sin(t / 220 + s); x.fillStyle = `rgba(255,90,60,${0.5 + 0.5 * b})`; x.beginPath(); x.arc(cx + s * u * 16, base - u * 3, u * 0.5, 0, 7); x.fill(); }
      // torre de serviço (treliça)
      const tg = x.createLinearGradient(cx + u * 9, 0, cx + u * 12, 0); tg.addColorStop(0, '#9aa2b2'); tg.addColorStop(1, '#4a5060');
      x.fillStyle = tg; x.fillRect(cx + u * 10, base - u * 34, u * 1.6, u * 31);
      x.strokeStyle = '#6d7484'; x.lineWidth = u * 0.3;
      for (let y = 0; y < 30; y += 3) { x.beginPath(); x.moveTo(cx + u * 10, base - u * (4 + y)); x.lineTo(cx + u * 11.6, base - u * (7 + y)); x.stroke(); }
      x.fillStyle = '#8a92a2'; x.fillRect(cx + u * 3.2, base - u * 20, u * 7, u * 0.7);
      x.fillStyle = Math.floor(t / 400) % 2 ? '#ff5a3c' : '#7a1d1d'; x.beginPath(); x.arc(cx + u * 10.8, base - u * 34.6, u * 0.6, 0, 7); x.fill();
      // fumaça (cresce com a carga; some antes das bordas)
      const forca = Math.min(1, k * 1.4);
      for (let i = 0; i < Math.round(1 + forca * 5); i++) {
        fumaca.push({ x: cx + (Math.random() - 0.5) * u * 4, y: base - u * 1.5, vx: (Math.random() - 0.5) * u * (0.4 + forca * 1.6),
                      vy: -Math.random() * u * 0.25, r: u * (1.5 + Math.random() * 2), v: 1 });
      }
      const limite = Math.min(cx, W - cx) * 0.92;   // nunca passa de 92% da distância até a borda
      for (const f of fumaca) {
        f.x += f.vx; f.y += f.vy; f.r += u * 0.12; f.vx *= 0.985;
        const d = Math.abs(f.x - cx) + f.r;
        f.v -= 0.012 + (d > limite * 0.75 ? 0.05 : 0);
        if (d > limite) f.v = 0;
      }
      for (let i = fumaca.length - 1; i >= 0; i--) if (fumaca[i].v <= 0) fumaca.splice(i, 1);
      for (const f of fumaca) {
        const a = Math.max(0, f.v) * 0.5, fg = x.createRadialGradient(f.x - f.r * 0.3, f.y - f.r * 0.3, 0, f.x, f.y, f.r);
        fg.addColorStop(0, `rgba(250,244,240,${a})`); fg.addColorStop(1, `rgba(220,200,195,0)`);
        x.fillStyle = fg; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 7); x.fill();
      }
      // foguete (treme quando os propulsores ligam)
      const treme = k > 0.35 ? (Math.random() - 0.5) * u * 0.35 * forca : 0;
      const fx = cx + treme, fy = base - u * 3;
      if (k > 0.2) {   // chama com degradê
        const alt = u * (3 + forca * 9) * (0.85 + Math.random() * 0.3);
        const cg = x.createLinearGradient(0, fy, 0, fy + alt);
        cg.addColorStop(0, '#fff6d0'); cg.addColorStop(0.3, '#ffc83d'); cg.addColorStop(0.7, '#ff7a2f'); cg.addColorStop(1, 'rgba(255,90,40,0)');
        x.fillStyle = cg; x.beginPath(); x.moveTo(fx - u * 2.2, fy); x.quadraticCurveTo(fx - u * 1.2, fy + alt * 0.6, fx, fy + alt); x.quadraticCurveTo(fx + u * 1.2, fy + alt * 0.6, fx + u * 2.2, fy); x.closePath(); x.fill();
        const br = x.createRadialGradient(fx, fy + u, 0, fx, fy + u, u * 14 * forca + u);
        br.addColorStop(0, `rgba(255,190,110,${0.35 * forca})`); br.addColorStop(1, 'rgba(255,190,110,0)');
        x.fillStyle = br; x.fillRect(fx - u * 16, fy - u * 14, u * 32, u * 30);
      }
      const corpo = x.createLinearGradient(fx - u * 3, 0, fx + u * 3, 0);
      corpo.addColorStop(0, '#ffffff'); corpo.addColorStop(0.55, '#e6e9ef'); corpo.addColorStop(1, '#a9b0be');
      x.fillStyle = '#c64f24';   // aletas
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(fx + s * u * 3, fy - u * 9); x.quadraticCurveTo(fx + s * u * 6.4, fy - u * 4, fx + s * u * 6.4, fy); x.lineTo(fx + s * u * 3, fy - u * 1.5); x.closePath(); x.fill(); }
      x.fillStyle = corpo; x.beginPath(); x.roundRect(fx - u * 3, fy - u * 22, u * 6, u * 22, u * 1.2); x.fill();
      const bico = x.createLinearGradient(fx - u * 3, 0, fx + u * 3, 0); bico.addColorStop(0, '#ff8a4a'); bico.addColorStop(1, '#b9461a');
      x.fillStyle = bico; x.beginPath(); x.moveTo(fx - u * 3, fy - u * 21.6); x.quadraticCurveTo(fx - u * 2.4, fy - u * 28, fx, fy - u * 30); x.quadraticCurveTo(fx + u * 2.4, fy - u * 28, fx + u * 3, fy - u * 21.6); x.closePath(); x.fill();
      x.fillStyle = '#f06a2c'; x.fillRect(fx - u * 3, fy - u * 11, u * 6, u * 1.2);
      x.fillStyle = '#2a2f38'; x.beginPath(); x.arc(fx, fy - u * 16, u * 1.7, 0, 7); x.fill();
      const vid = x.createRadialGradient(fx - u * 0.5, fy - u * 16.5, 0, fx, fy - u * 16, u * 1.3);
      vid.addColorStop(0, '#bfefff'); vid.addColorStop(1, '#1d5a7a'); x.fillStyle = vid; x.beginPath(); x.arc(fx, fy - u * 16, u * 1.25, 0, 7); x.fill();
      x.fillStyle = '#3a3f4a'; x.beginPath(); x.roundRect(fx - u * 2, fy - u * 0.8, u * 4, u * 1.6, u * 0.4); x.fill();
      // título e barra de carregamento (mesmas fontes do site)
      const raiz = getComputedStyle(document.documentElement);
      const fTit = raiz.getPropertyValue('--font-pixel').trim() || 'system-ui', fTxt = raiz.getPropertyValue('--font-terminal').trim() || 'system-ui';
      const fs = Math.max(20, u * 6);
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${fs}px ${fTit}, system-ui, sans-serif`;
      x.save(); x.shadowColor = 'rgba(240,106,44,0.55)'; x.shadowBlur = u * 3; x.fillStyle = '#ffb547'; x.fillText('OPERAÇÃO MARTE ZERO', W / 2, H * 0.13); x.restore();
      const bw = Math.min(W * 0.7, u * 70), bx = (W - bw) / 2, by = H * 0.9, bh = Math.max(8, u * 1.4);
      x.fillStyle = 'rgba(18,20,25,0.7)'; x.beginPath(); x.roundRect(bx - 3, by - 3, bw + 6, bh + 6, bh); x.fill();
      const bg = x.createLinearGradient(bx, 0, bx + bw, 0); bg.addColorStop(0, '#ffb547'); bg.addColorStop(1, '#f06a2c');
      x.fillStyle = bg; x.beginPath(); x.roundRect(bx, by, Math.max(bh, bw * k), bh, bh / 2); x.fill();
      x.font = `600 ${Math.max(12, u * 2)}px ${fTxt}, system-ui, sans-serif`; x.fillStyle = '#eef1f5';
      const txt = k < 0.35 ? 'Checando os sistemas' : k < 0.75 ? 'Ligando os propulsores' : k < 1 ? 'Pronto para a colônia' : 'Bem-vindo a Marte!';
      x.fillText(`${txt}  ${Math.round(k * 100)}%`, W / 2, by - u * 2.2);
      if (!previa && t > DURA + 350 && !saindo) setSaindo(true);
      raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    return () => cancelAnimationFrame(raf);
  }, [visivel, previa, saindo]);

  useEffect(() => { if (saindo) { const id = setTimeout(() => setVisivel(false), 450); return () => clearTimeout(id); } }, [saindo]);

  if (!visivel) return null;
  return (
    <div className={`entrada ${saindo ? 'saindo' : ''} ${previa ? 'previa' : ''}`} aria-hidden="true">
      <canvas ref={cv} />
      {!previa && <button type="button" className="entrada-pular" onClick={() => setSaindo(true)}>pular ›</button>}
    </div>
  );
}
