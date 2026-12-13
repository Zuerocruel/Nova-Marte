'use client';

import { useEffect, useRef } from 'react';
import { astronautaNovo, bandeiraNova, comercioNovo, espanadorNovo, formigaNova, habitacaoNova, modoLonge, moduloPousoNovo, outdoorNovo, petNovo, predioNovo, rodinhaNovo, roverNovo, tatuNovo } from '@/lib/arte-nova';
import { coresDoSeed } from './ColonoNovo';

/**
 * Capa animada da página inicial no ESTILO NOVO (13/12/2026), no lugar da paisagem em pixel:
 * céu com degradê, estrelas piscando, a Terra e Fobos passando, morros em camadas, a fileira de casas da colônia
 * (as mesmas do mapa ao vivo) com janelas acendendo, antena e estufa com luz, colonos andando nas cores do
 * cadastro, um rover e um pet. Com "reduzir movimento" fica parada.
 */
function rnd(s: number) { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
const CORES_CASA = ['#3f8efc', '#f06a2c', '#45d3c8', '#ffb547', '#b48cff', '#4ed37a', '#ff7aa8'];
// prédios de verdade da colônia (mesmos tipos e tamanhos do mapa); o laboratório no progresso real da obra
const PREDIOS: { tipo: string; w: number; h: number; p?: number }[] = [
  { tipo: 'antena', w: 3, h: 4 }, { tipo: 'estufa', w: 5, h: 4 }, { tipo: 'comando', w: 3, h: 3 }, { tipo: 'pouso', w: 4, h: 4 },
  { tipo: 'oficina', w: 5, h: 3 }, { tipo: 'laboratorio', w: 4, h: 3, p: 0.87 }, { tipo: 'cantina', w: 4, h: 3 },
  { tipo: 'oxigenio', w: 3, h: 3 }, { tipo: 'gelo', w: 4, h: 3 }, { tipo: 'enfermaria', w: 3, h: 3 }, { tipo: 'abrigo', w: 4, h: 3 },
];

export default function CapaAnimada({ colonos = 10 }: { colonos?: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current!, x = c.getContext('2d')!;
    const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, W = 1200, H = 520, dpr = 1, k = 3.4;
    const n = Math.max(6, Math.min(14, colonos));
    const gente = Array.from({ length: n }, (_, i) => ({
      x: rnd(i + 1), prof: rnd(i + 9), v: (0.012 + rnd(i + 4) * 0.02) * (rnd(i + 7) > 0.5 ? 1 : -1),
      cores: { ...coresDoSeed(1 + Math.floor(rnd(i + 21) * 9000)), cabeca: undefined }, pausa: 0, acao: 'anda' as string, f: rnd(i) * 9,
    }));
    const estrelas = Array.from({ length: 160 }, (_, i) => ({ x: rnd(i + 50), y: rnd(i + 90) * 0.55, b: rnd(i + 130), r: 0.5 + rnd(i + 170) * 1.1 }));
    const medir = () => {
      const r = c.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(320, r.width); H = Math.max(240, r.height);
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      k = Math.max(2.2, Math.min(4.2, H / 150));   // px por unidade da arte nova (colono ~ 40 px no computador)
    };
    medir();
    const ro = new ResizeObserver(medir); ro.observe(c);

    const morro = (base: number, amp: number, s: number, cor: string, desloc: number) => {
      x.fillStyle = cor; x.beginPath(); x.moveTo(0, H);
      for (let i = 0; i <= 80; i++) {
        const px = (W * i) / 80, u = i * 0.3 + desloc;
        x.lineTo(px, H * base - amp * (0.6 + 0.4 * Math.sin(u * 0.9 + s) + 0.25 * Math.sin(u * 2.7 + s * 2)));
      }
      x.lineTo(W, H); x.closePath(); x.fill();
    };

    let ultimo = performance.now(), tempo = 0;
    const quadro = (agora: number) => {
      const dt = Math.min(0.05, (agora - ultimo) / 1000); ultimo = agora; tempo += parado ? 0 : dt;
      const t = tempo;
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.imageSmoothingEnabled = true;
      // céu
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#0d0f15'); g.addColorStop(0.42, '#2c2333'); g.addColorStop(0.62, '#7a4639'); g.addColorStop(0.7, '#c27a55');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (const e of estrelas) {   // o céu inteiro desce devagar (as mais brilhantes, mais perto, descem mais rápido)
        const yy = ((e.y + t * (0.006 + e.b * 0.018)) % 0.62);
        const b = (0.25 + 0.6 * Math.abs(Math.sin(t * (0.6 + e.b) + e.b * 20))) * Math.min(1, (0.62 - yy) * 4);
        x.fillStyle = `rgba(255,255,255,${b})`; x.beginPath(); x.arc(e.x * W, yy * H, e.r, 0, 7); x.fill();
      }
      // chuva de estrelas cadentes: várias ao mesmo tempo, rastro dourado que some
      for (let i = 0; i < 7; i++) {
        const per = 2.2 + rnd(i + 900) * 2.6, fase = (t + rnd(i + 950) * per) / per, ciclo = Math.floor(fase), q = fase - ciclo;
        if (q > 0.45) continue;
        const a = q / 0.45, sx = (rnd(i * 7 + ciclo * 13) * 1.1 - 0.05) * W, sy = rnd(i * 11 + ciclo * 17) * H * 0.3;
        const ang = 0.5 + rnd(i + ciclo) * 0.35, len = H * (0.22 + rnd(i * 3 + ciclo) * 0.18);
        const hx = sx + Math.cos(ang) * len * a, hy = sy + Math.sin(ang) * len * a;
        const cauda = 60 + rnd(i + 77) * 70, tx = hx - Math.cos(ang) * cauda, ty = hy - Math.sin(ang) * cauda;
        const al = Math.sin(a * Math.PI);
        const gr = x.createLinearGradient(tx, ty, hx, hy); gr.addColorStop(0, 'rgba(255,220,150,0)'); gr.addColorStop(1, `rgba(255,245,220,${0.9 * al})`);
        x.strokeStyle = gr; x.lineWidth = 1.8; x.lineCap = 'round'; x.beginPath(); x.moveTo(tx, ty); x.lineTo(hx, hy); x.stroke();
        const cb = x.createRadialGradient(hx, hy, 0, hx, hy, 6); cb.addColorStop(0, `rgba(255,255,255,${al})`); cb.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = cb; x.beginPath(); x.arc(hx, hy, 6, 0, 7); x.fill();
      }
      // sol baixo, Terra e Fobos passando devagar
      const sol = x.createRadialGradient(W * 0.72, H * 0.6, 0, W * 0.72, H * 0.6, H * 0.6);
      sol.addColorStop(0, 'rgba(255,230,200,0.7)'); sol.addColorStop(0.12, 'rgba(255,200,160,0.35)'); sol.addColorStop(1, 'rgba(255,180,140,0)');
      x.fillStyle = sol; x.fillRect(0, 0, W, H);
      const terra = x.createRadialGradient(W * 0.14 - 2, H * 0.16 - 2, 0.5, W * 0.14, H * 0.16, 5);
      terra.addColorStop(0, '#d8f0ff'); terra.addColorStop(1, '#3f8efc'); x.fillStyle = terra; x.beginPath(); x.arc(W * 0.14, H * 0.16, 4, 0, 7); x.fill();
      const fx = ((0.55 + t * 0.006) % 1.2) * W - W * 0.1, fy = H * (0.2 + 0.06 * Math.sin(t * 0.03));
      const fob = x.createRadialGradient(fx - 4, fy - 4, 1, fx, fy, 13); fob.addColorStop(0, '#e9dccb'); fob.addColorStop(1, '#6f5f52');
      x.fillStyle = fob; x.beginPath(); x.arc(fx, fy, 12, 0, 7); x.fill();
      // morros com parallax lento
      morro(0.64, H * 0.08, 1, '#8a4a38', t * 0.01);
      morro(0.7, H * 0.06, 4, '#7a3a28', t * 0.02);
      const neb = x.createLinearGradient(0, H * 0.55, 0, H * 0.75); neb.addColorStop(0, 'rgba(230,150,110,0)'); neb.addColorStop(1, 'rgba(230,150,110,0.25)');
      x.fillStyle = neb; x.fillRect(0, H * 0.55, W, H * 0.2);
      // chão
      const chaoY = H * 0.72;
      const ch = x.createLinearGradient(0, chaoY, 0, H); ch.addColorStop(0, '#b9643c'); ch.addColorStop(1, '#5e2812');
      x.fillStyle = ch; x.fillRect(0, chaoY, W, H - chaoY);
      x.fillStyle = 'rgba(60,20,8,0.18)';
      for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(rnd(i + 300) * W, chaoY + 8 + rnd(i + 340) * (H - chaoY - 10), 8 + rnd(i + 380) * 26, 2.5 + rnd(i + 420) * 3, 0, 0, 7); x.fill(); }

      modoLonge(9);
      // FUNDO: fileira dos prédios da colônia, do tamanho que couber na tela, centrada no Módulo de Pouso
      const kb = k * 0.42, gap = 10;
      const largura = (p: { w: number }) => (p.w * 16 + gap) * kb;
      const lista: typeof PREDIOS = [];
      let total = 0;
      for (const p of PREDIOS) { if (total + largura(p) > W * 1.02) break; lista.push(p); total += largura(p); }
      let bx = (W - total) / 2 + gap * kb / 2;
      const baseFundo = chaoY + k * 6;
      for (const p of lista) {
        const Hm = p.h * 16;
        x.save(); x.translate(bx, baseFundo - Hm * kb); x.scale(kb, kb);
        if (p.tipo === 'pouso') moduloPousoNovo(x, { x: 0, y: 0, w: p.w, h: p.h }, true, true, kb * dpr, t);
        else predioNovo(x, { tipo: p.tipo, slug: p.tipo, x: 0, y: 0, w: p.w, h: p.h }, p.p ?? 1, true, kb * dpr, t);
        x.restore();
        bx += largura(p);
      }
      // FRENTE: casas de colonos alternadas com quiosque, bandeira e outdoor (nada repetido lado a lado)
      const frente = ['casa', 'comercio', 'casa', 'bandeira', 'casa', 'outdoor', 'casa', 'comercio', 'casa'];
      const nf = Math.max(4, Math.min(frente.length, Math.floor(W / (k * 30))));
      for (let i = 0; i < nf; i++) {
        const tipo = frente[i], fx = W * (0.06 + (0.88 * i) / Math.max(1, nf - 1)), fy = chaoY + k * 15 + (i % 2) * k * 3;
        x.save(); x.translate(fx, fy); x.scale(k, k);
        if (tipo === 'casa') habitacaoNova(x, -9, -20, CORES_CASA[(i / 2) % CORES_CASA.length], Math.sin(t * 0.25 + i * 1.7) > -0.3, k * dpr, t);
        else if (tipo === 'comercio') comercioNovo(x, 0, 0, t, CORES_CASA[(i + 3) % CORES_CASA.length]);
        else if (tipo === 'bandeira') bandeiraNova(x, 0, 0, t, ['#f06a2c', '#f5f3ef', '#45d3c8']);
        else outdoorNovo(x, 0, 0, t, 'MARTE ZERO');
        x.restore();
      }

      // rover indo e voltando na frente
      const rv = Math.sin(t * 0.12), rdir = Math.cos(t * 0.12) >= 0 ? 1 : -1;
      const pessoas: { y: number; d: () => void }[] = [];
      const rx = W * (0.5 + rv * 0.38), ry = H * 0.93;
      pessoas.push({ y: ry, d: () => { x.save(); x.translate(rx, ry); x.scale(k * 0.95, k * 0.95); roverNovo(x, 0, 0, rdir, t, true, '#f06a2c'); x.restore(); } });
      // os 4 robôs da colônia passando, cada um no seu ritmo
      const robos = [
        (rx2: number, d: number) => tatuNovo(x, rx2, 0, d, t, { anda: true }),
        (rx2: number, d: number) => formigaNova(x, rx2, 0, d, t, { anda: true }),
        (rx2: number, d: number) => espanadorNovo(x, rx2, 0, d, t, { anda: true }),
        (rx2: number, d: number) => rodinhaNovo(x, rx2, 0, d, t, { anda: true }),
      ];
      robos.forEach((r, i) => {
        const vel = 0.018 + i * 0.006, d = i % 2 ? -1 : 1, pos = ((t * vel + i * 0.27) % 1.2) - 0.1;
        const rx2 = (d > 0 ? pos : 1 - pos) * W, ry2 = H * (0.82 + i * 0.035);
        pessoas.push({ y: ry2, d: () => { x.save(); x.translate(rx2, ry2); x.scale(k * 0.9, k * 0.9); r(0, d); x.restore(); } });
      });
      // pet correndo atrás de um colono
      const px = ((t * 0.035) % 1.3) * W - W * 0.15, py = H * 0.86;
      pessoas.push({ y: py, d: () => { x.save(); x.translate(px, py); x.scale(k * 1.1, k * 1.1); petNovo(x, 0, 0, { especie: 'cachorro', seed: 3, dir: 1, t, pose: 'correndo', pulo: 0 }); x.restore(); } });
      // colonos andando (cores do cadastro), param de vez em quando para olhar o céu ou conversar
      for (const p of gente) {
        if (p.pausa > 0) p.pausa -= dt;
        else {
          p.x += p.v * dt;
          if (p.x < -0.05 || p.x > 1.05) p.v *= -1;
          if (rnd(Math.floor(t * 2) + p.f * 100) < dt * 0.5) { p.pausa = 2 + rnd(p.f + t) * 3; p.acao = rnd(p.f + t * 3) > 0.5 ? 'ceu' : 'conversa'; }
        }
        const andando = p.pausa <= 0;
        const yy = H * (0.78 + p.prof * 0.17), esc = k * (0.85 + p.prof * 0.35), xx = p.x * W;
        pessoas.push({ y: yy, d: () => {
          x.save(); x.translate(xx, yy); x.scale(esc, esc);
          astronautaNovo(x, 0, 0, andando ? (p.v > 0 ? 'l' : 'o') : 's', andando ? 'anda' : p.acao, t * 7 + p.f, p.cores, true, t);
          x.restore();
        } });
      }
      pessoas.sort((a, b) => a.y - b.y).forEach((p) => p.d());
      // poeira fina passando
      x.fillStyle = 'rgba(255,220,190,0.12)';
      for (let i = 0; i < 30; i++) { const dx = ((rnd(i + 600) * W + t * (20 + rnd(i) * 30)) % (W + 40)) - 20; x.beginPath(); x.arc(dx, H * (0.5 + rnd(i + 640) * 0.5), 1 + rnd(i + 680) * 1.5, 0, 7); x.fill(); }
      if (!parado) raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [colonos]);
  return <canvas ref={cv} className="capa-anim" aria-hidden="true" />;
}
