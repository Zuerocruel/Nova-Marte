'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Os 3 minigames da colônia, desenhados em canvas no estilo novo (sem imagens externas):
 *   laser    → toque para disparar o laser no drone que se mexe (errou = perde coração)
 *   meteoros → arraste/setas para desviar dos meteoros e pegar cristais de gelo
 *   reator   → toque quando a agulha estiver na faixa verde
 * Partida de 45 s com 3 corações. Acabou o tempo = "terminou" (sem trava). Perdeu os 3 corações = "perdeu_coracoes"
 * e AQUELE jogo trava 12 h (no banco). Sair no meio = pop-up DENTRO do jogo avisando que perde os corações.
 * Modo teste (painel): joga sem login e sem gravar nada.
 */
export type ResultadoPartida = 'terminou' | 'perdeu_coracoes' | 'abandonou';
type Props = { jogo: string; teste?: boolean; aoFechar: () => void; aoTerminar?: (r: { pontos: number; resultado: ResultadoPartida }) => void };

const W = 360, H = 520, DURACAO = 45, CORACOES = 3, ESCALA = 2;
const COR = { ceu: '#0d0f15', ceu2: '#1c1f26', borda: '#343a46', ouro: '#ffb547', agua: '#45d3c8', marte: '#f06a2c', ok: '#4ed37a', erro: '#ff4d4d', texto: '#eef1f5', areia: '#f6d7a7' };
const NOMES: Record<string, string> = { laser: 'Laser de Precisão', meteoros: 'Chuva de Meteoros', reator: 'Estabilize o Reator' };
const DICAS: Record<string, string> = {
  laser: 'Toque na tela (ou espaço) para disparar quando o drone passar na mira.',
  meteoros: 'Arraste (ou use ← →) para desviar dos meteoros. Cristais azuis valem pontos.',
  reator: 'Toque (ou espaço) quando a agulha estiver na faixa verde.',
};

type Estado = {
  t: number; pontos: number; coracoes: number; combo: number; fim: boolean; resultado?: ResultadoPartida;
  efeitos: { x: number; y: number; t0: number; cor: string; txt?: string }[];
  // laser
  alvoX: number; alvoV: number; tiro: number;
  // meteoros
  naveX: number; alvoNave: number; meteoros: { x: number; y: number; v: number; r: number; cristal: boolean }[]; proximo: number; invul: number;
  // reator
  agulha: number; agV: number; zona: number; zonaL: number;
};

function novoEstado(): Estado {
  return { t: 0, pontos: 0, coracoes: CORACOES, combo: 0, fim: false, efeitos: [],
    alvoX: W / 2, alvoV: 90, tiro: -1, naveX: W / 2, alvoNave: W / 2, meteoros: [], proximo: 0.6, invul: 0,
    agulha: 0.1, agV: 0.7, zona: 0.5, zonaL: 0.24 };
}

export default function Minigame({ jogo, teste, aoFechar, aoTerminar }: Props) {
  const cv = useRef<HTMLCanvasElement>(null);
  const est = useRef<Estado>(novoEstado());
  const [fase, setFase] = useState<'pronto' | 'jogando' | 'fim'>('pronto');
  const [sair, setSair] = useState(false);
  const [placar, setPlacar] = useState({ pontos: 0, resultado: '' as ResultadoPartida | '' });
  const pausado = useRef(false);

  const terminar = useCallback((resultado: ResultadoPartida) => {
    const e = est.current;
    if (e.fim) return;
    e.fim = true; e.resultado = resultado;
    setPlacar({ pontos: e.pontos, resultado });
    setFase('fim');
    aoTerminar?.({ pontos: e.pontos, resultado });
  }, [aoTerminar]);

  const perderCoracao = useCallback((x: number, y: number) => {
    const e = est.current;
    e.coracoes -= 1; e.combo = 0;
    e.efeitos.push({ x, y, t0: e.t, cor: COR.erro, txt: '-1 ♥' });
    if (e.coracoes <= 0) terminar('perdeu_coracoes');
  }, [terminar]);

  const acao = useCallback(() => {   // toque / espaço
    const e = est.current;
    if (fase !== 'jogando' || e.fim || pausado.current) return;
    if (jogo === 'laser') {
      e.tiro = e.t;
      if (Math.abs(e.alvoX - W / 2) < 22) {
        e.combo += 1; const g = 10 + Math.min(e.combo, 5) * 2; e.pontos += g;
        e.efeitos.push({ x: e.alvoX, y: 130, t0: e.t, cor: COR.ouro, txt: `+${g}` });
        e.alvoV = Math.sign(e.alvoV || 1) * Math.min(260, Math.abs(e.alvoV) + 14) * (Math.random() < 0.5 ? -1 : 1);
      } else perderCoracao(W / 2, 140);
    } else if (jogo === 'reator') {
      const d = Math.abs(e.agulha - e.zona);
      if (d < e.zonaL / 2) {
        const perfeito = d < e.zonaL / 8, g = perfeito ? 20 : 10;
        e.combo += 1; e.pontos += g;
        e.efeitos.push({ x: 40 + e.agulha * (W - 80), y: 250, t0: e.t, cor: perfeito ? COR.ouro : COR.ok, txt: perfeito ? `PERFEITO +${g}` : `+${g}` });
        e.zona = 0.15 + Math.random() * 0.7; e.zonaL = Math.max(0.09, e.zonaL * 0.94); e.agV = Math.sign(e.agV) * Math.min(2.2, Math.abs(e.agV) + 0.07);
      } else perderCoracao(40 + e.agulha * (W - 80), 250);
    }
  }, [fase, jogo, perderCoracao]);

  // laço do jogo
  useEffect(() => {
    if (fase !== 'jogando') return;
    let raf = 0, ultimo = performance.now();
    const passo = (agora: number) => {
      const dt = Math.min(0.05, (agora - ultimo) / 1000); ultimo = agora;
      const e = est.current;
      if (!pausado.current && !e.fim) {
        e.t += dt;
        if (e.t >= DURACAO) terminar('terminou');
        if (jogo === 'laser') {
          e.alvoX += e.alvoV * dt;
          if (e.alvoX < 30 || e.alvoX > W - 30) { e.alvoV *= -1; e.alvoX = Math.max(30, Math.min(W - 30, e.alvoX)); }
          if (Math.random() < dt * 0.6) e.alvoV *= -1;   // muda de direção de surpresa
        } else if (jogo === 'meteoros') {
          e.naveX += (e.alvoNave - e.naveX) * Math.min(1, dt * 12);
          e.proximo -= dt;
          if (e.proximo <= 0) {
            const cristal = Math.random() < 0.3;
            e.meteoros.push({ x: 20 + Math.random() * (W - 40), y: -20, v: 140 + e.t * 4 + Math.random() * 80, r: cristal ? 8 : 10 + Math.random() * 8, cristal });
            e.proximo = Math.max(0.28, 0.75 - e.t * 0.01);
          }
          e.invul = Math.max(0, e.invul - dt);
          for (const m of e.meteoros) m.y += m.v * dt;
          for (const m of e.meteoros) {
            if (m.y > H - 92 && m.y < H - 52 && Math.abs(m.x - e.naveX) < m.r + 14) {
              m.y = H + 99;
              if (m.cristal) { e.pontos += 15; e.efeitos.push({ x: m.x, y: H - 110, t0: e.t, cor: COR.agua, txt: '+15' }); }
              else if (e.invul <= 0) { e.invul = 1.2; perderCoracao(m.x, H - 110); }
            }
          }
          e.meteoros = e.meteoros.filter((m) => m.y < H + 30);
          e.pontos += dt * 2;   // sobreviver também conta
        } else {
          e.agulha += e.agV * dt;
          if (e.agulha < 0 || e.agulha > 1) { e.agV *= -1; e.agulha = Math.max(0, Math.min(1, e.agulha)); }
        }
      }
      desenhar();
      raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [fase, jogo, terminar, perderCoracao]); // eslint-disable-line react-hooks/exhaustive-deps

  // teclado e "fechar a aba no meio"
  useEffect(() => {
    const tecla = (ev: KeyboardEvent) => {
      if (ev.code === 'Space') { ev.preventDefault(); acao(); }
      if (jogo === 'meteoros') {
        if (ev.key === 'ArrowLeft') est.current.alvoNave = Math.max(20, est.current.alvoNave - 60);
        if (ev.key === 'ArrowRight') est.current.alvoNave = Math.min(W - 20, est.current.alvoNave + 60);
      }
      if (ev.key === 'Escape' && fase === 'jogando') { pausado.current = true; setSair(true); }
    };
    const antesDeSair = (ev: BeforeUnloadEvent) => { if (fase === 'jogando' && !est.current.fim) { ev.preventDefault(); ev.returnValue = ''; } };
    window.addEventListener('keydown', tecla);
    window.addEventListener('beforeunload', antesDeSair);
    return () => { window.removeEventListener('keydown', tecla); window.removeEventListener('beforeunload', antesDeSair); };
  }, [acao, fase, jogo]);

  useEffect(() => { desenhar(); }); // eslint-disable-line react-hooks/exhaustive-deps

  function desenhar() {
    const c = cv.current?.getContext('2d');
    if (!c) return;
    const e = est.current;
    // estilo novo (13/12/2026): formas suaves, degradês e brilho (a tela tem o dobro de pixels: nítida no celular)
    c.setTransform(ESCALA, 0, 0, ESCALA, 0, 0); c.imageSmoothingEnabled = true;
    const ceu = c.createLinearGradient(0, 0, 0, H);
    ceu.addColorStop(0, '#0d0f15'); ceu.addColorStop(0.7, '#2a2234'); ceu.addColorStop(1, '#5a3330');
    c.fillStyle = ceu; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) {
      const x = (i * 97) % W, y = (i * 53 + e.t * (i % 3 + 1) * 6) % H, b = 0.25 + 0.5 * Math.abs(Math.sin(e.t * 1.5 + i));
      c.fillStyle = `rgba(255,255,255,${b})`; c.beginPath(); c.arc(x, y, i % 5 ? 0.9 : 1.6, 0, 7); c.fill();
    }
    c.fillStyle = '#7a3a26'; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 10) c.lineTo(x, H - 44 - 8 * Math.sin(x / 50) - 4 * Math.sin(x / 17)); c.lineTo(W, H); c.closePath(); c.fill();
    const chao = c.createLinearGradient(0, H - 34, 0, H); chao.addColorStop(0, '#b85f38'); chao.addColorStop(1, '#6e2f16');
    c.fillStyle = chao; c.fillRect(0, H - 34, W, 34);
    const brilho = (x: number, y: number, r: number, cor: string, a = 0.6) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 1;
    };
    const metal = (x: number, y: number, w: number, h: number, r: number) => {
      const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#d9dde5'); g.addColorStop(0.5, '#9aa2b2'); g.addColorStop(1, '#5c6370');
      c.fillStyle = g; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
    };
    if (jogo === 'laser') {
      const y = 130, x = e.alvoX;   // drone
      c.strokeStyle = 'rgba(255,255,255,0.22)'; c.setLineDash([4, 6]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(W / 2, y + 20); c.lineTo(W / 2, H - 80); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x, y + 18, 24, 4, 0, 0, 7); c.fill();
      for (const s of [-1, 1]) {   // braços e hélices girando
        c.strokeStyle = '#6d7484'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + s * 12, y - 2); c.lineTo(x + s * 24, y - 9); c.stroke();
        const a = Math.abs(Math.sin(e.t * 40 + s)); c.fillStyle = 'rgba(220,230,240,0.55)'; c.beginPath(); c.ellipse(x + s * 24, y - 10, 4 + 9 * a, 2, 0, 0, 7); c.fill();
      }
      metal(x - 20, y - 9, 40, 18, 9);
      brilho(x, y, 16, '#ff4d4d', 0.7); c.fillStyle = '#ff4d4d'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.fillStyle = '#ffd0d0'; c.beginPath(); c.arc(x - 1.5, y - 1.5, 1.6, 0, 7); c.fill();
      metal(W / 2 - 18, H - 78, 36, 40, 10);   // canhão
      c.fillStyle = '#3a3f4a'; c.beginPath(); c.roundRect(W / 2 - 6, H - 96, 12, 24, 4); c.fill();
      brilho(W / 2, H - 96, 14, '#45d3c8', 0.8);
      if (e.tiro >= 0 && e.t - e.tiro < 0.12) {
        const g = c.createLinearGradient(W / 2 - 8, 0, W / 2 + 8, 0); g.addColorStop(0, 'rgba(69,211,200,0)'); g.addColorStop(0.5, 'rgba(160,240,255,0.95)'); g.addColorStop(1, 'rgba(69,211,200,0)');
        c.fillStyle = g; c.fillRect(W / 2 - 8, 100, 16, H - 196); c.fillStyle = '#ffffff'; c.fillRect(W / 2 - 1, 100, 2, H - 196);
      }
    } else if (jogo === 'meteoros') {
      for (const m of e.meteoros) {
        if (m.cristal) {
          brilho(m.x, m.y, 18, '#45d3c8', 0.6);
          const g = c.createLinearGradient(m.x - 6, m.y - 9, m.x + 6, m.y + 9); g.addColorStop(0, '#e6fbff'); g.addColorStop(1, '#2bb5c9');
          c.fillStyle = g; c.beginPath(); c.moveTo(m.x, m.y - 10); c.lineTo(m.x + 7, m.y); c.lineTo(m.x, m.y + 10); c.lineTo(m.x - 7, m.y); c.closePath(); c.fill();
        } else {
          const cauda = c.createLinearGradient(0, m.y - m.r - 30, 0, m.y);
          cauda.addColorStop(0, 'rgba(255,200,80,0)'); cauda.addColorStop(1, 'rgba(255,140,60,0.75)');
          c.fillStyle = cauda; c.beginPath(); c.moveTo(m.x - m.r * 0.7, m.y); c.lineTo(m.x, m.y - m.r - 34); c.lineTo(m.x + m.r * 0.7, m.y); c.closePath(); c.fill();
          const g = c.createRadialGradient(m.x - m.r * 0.35, m.y - m.r * 0.35, 1, m.x, m.y, m.r);
          g.addColorStop(0, '#b0603e'); g.addColorStop(1, '#4a1e10');
          c.fillStyle = g; c.beginPath(); c.arc(m.x, m.y, m.r, 0, 7); c.fill();
          c.fillStyle = 'rgba(30,10,5,0.45)'; c.beginPath(); c.arc(m.x + m.r * 0.3, m.y + m.r * 0.15, m.r * 0.25, 0, 7); c.fill();
        }
      }
      if (!(e.invul > 0 && Math.floor(e.t * 12) % 2)) {   // nave (o foguete da abertura)
        const x = e.naveX, y = H - 72, chama = 10 + (Math.floor(e.t * 20) % 2) * 4;
        const fg = c.createLinearGradient(0, y + 10, 0, y + 10 + chama); fg.addColorStop(0, '#fff6d0'); fg.addColorStop(0.5, '#ffb547'); fg.addColorStop(1, 'rgba(255,90,40,0)');
        c.fillStyle = fg; c.beginPath(); c.moveTo(x - 5, y + 10); c.quadraticCurveTo(x, y + 10 + chama * 1.6, x + 5, y + 10); c.fill();
        c.fillStyle = '#c64f24';
        for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 6, y - 2); c.quadraticCurveTo(x + s * 15, y + 4, x + s * 14, y + 12); c.lineTo(x + s * 6, y + 9); c.closePath(); c.fill(); }
        const corpo = c.createLinearGradient(x - 7, 0, x + 7, 0); corpo.addColorStop(0, '#ffffff'); corpo.addColorStop(1, '#a9b0be');
        c.fillStyle = corpo; c.beginPath(); c.roundRect(x - 7, y - 14, 14, 26, 4); c.fill();
        c.fillStyle = '#f06a2c'; c.beginPath(); c.moveTo(x - 7, y - 13); c.quadraticCurveTo(x, y - 30, x + 7, y - 13); c.fill();
        c.fillStyle = '#1d5a7a'; c.beginPath(); c.arc(x, y - 5, 3.4, 0, 7); c.fill(); c.fillStyle = '#bfefff'; c.beginPath(); c.arc(x - 1, y - 6, 1.2, 0, 7); c.fill();
      }
    } else {
      const x0 = 40, x1 = W - 40, y = 250, L = x1 - x0;
      c.fillStyle = '#1c1f26'; c.beginPath(); c.roundRect(x0 - 8, y - 28, L + 16, 56, 14); c.fill();
      c.fillStyle = '#4d1f24'; c.beginPath(); c.roundRect(x0, y - 18, L, 36, 10); c.fill();
      c.save(); c.beginPath(); c.roundRect(x0, y - 18, L, 36, 10); c.clip();
      const zx = x0 + (e.zona - e.zonaL / 2) * L, zw = e.zonaL * L;
      const zg = c.createLinearGradient(zx, 0, zx + zw, 0); zg.addColorStop(0, '#2f9a58'); zg.addColorStop(0.5, '#4ed37a'); zg.addColorStop(1, '#2f9a58');
      c.fillStyle = zg; c.fillRect(zx, y - 18, zw, 36);
      c.fillStyle = 'rgba(200,255,220,0.8)'; c.fillRect(x0 + (e.zona - e.zonaL / 8) * L, y - 18, (e.zonaL / 4) * L, 36);
      c.restore();
      const ax = x0 + e.agulha * L;
      brilho(ax, y, 22, '#ffffff', 0.35); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(ax - 2.5, y - 32, 5, 64, 2.5); c.fill();
      metal(W / 2 - 46, 326, 92, 100, 18);   // reator
      c.fillStyle = '#2a2f38'; c.beginPath(); c.roundRect(W / 2 - 32, 340, 64, 72, 12); c.fill();
      const cor = e.coracoes > 1 ? '#45d3c8' : '#ff4d4d', pulso = 26 + Math.sin(e.t * 6) * 4;
      brilho(W / 2, 376, pulso * 2, cor, 0.55);
      const ng = c.createRadialGradient(W / 2 - 6, 370, 2, W / 2, 376, pulso); ng.addColorStop(0, '#ffffff'); ng.addColorStop(0.35, cor); ng.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = ng; c.beginPath(); c.arc(W / 2, 376, pulso, 0, 7); c.fill();
    }
    // efeitos de texto
    const fonte = getComputedStyle(document.documentElement).getPropertyValue('--font-pixel').trim() || 'system-ui';
    c.font = `700 17px ${fonte}, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    e.efeitos = e.efeitos.filter((f) => e.t - f.t0 < 0.9);
    for (const f of e.efeitos) { c.globalAlpha = 1 - (e.t - f.t0) / 0.9; c.fillStyle = f.cor; c.fillText(f.txt ?? '', f.x, f.y - (e.t - f.t0) * 40); }
    c.globalAlpha = 1;
    // HUD
    c.fillStyle = 'rgba(12,14,18,0.78)'; c.beginPath(); c.roundRect(8, 8, W - 16, 36, 18); c.fill();
    c.font = `700 18px ${fonte}, system-ui, sans-serif`;
    c.textAlign = 'left'; c.fillStyle = COR.ouro; c.fillText(`${Math.floor(e.pontos)} PTS`, 22, 32);
    c.textAlign = 'center'; c.fillStyle = COR.texto; c.fillText(`${Math.max(0, Math.ceil(DURACAO - e.t))}s`, W / 2, 32);
    c.textAlign = 'right'; c.fillStyle = COR.erro; c.fillText('♥'.repeat(Math.max(0, e.coracoes)) + '♡'.repeat(CORACOES - Math.max(0, e.coracoes)), W - 54, 32);
  }

  function comecar() {
    est.current = novoEstado();
    setPlacar({ pontos: 0, resultado: '' });
    setFase('jogando');
  }

  function pedirParaSair() {
    if (fase === 'jogando' && !est.current.fim) { pausado.current = true; setSair(true); }
    else aoFechar();
  }

  const mover = (ev: React.PointerEvent) => {
    if (jogo !== 'meteoros' || fase !== 'jogando') return;
    const r = cv.current!.getBoundingClientRect();
    est.current.alvoNave = Math.max(20, Math.min(W - 20, ((ev.clientX - r.left) / r.width) * W));
  };

  return (
    <div className="minigame">
      <div className="minigame-tela">
        <canvas ref={cv} width={W * ESCALA} height={H * ESCALA} onPointerDown={(ev) => { mover(ev); acao(); }} onPointerMove={(ev) => { if (ev.buttons || ev.pointerType !== 'mouse') mover(ev); }} />
        <button type="button" className="minigame-x" onClick={pedirParaSair} aria-label="Sair do minigame">✕</button>
        {fase === 'pronto' && (
          <div className="minigame-camada">
            <h3>{NOMES[jogo]}</h3>
            <p>{DICAS[jogo]}</p>
            <p className="mudo">45 segundos · 3 corações. Perdeu os 3 corações: este jogo trava por 12 h.{teste ? ' (modo teste: nada é gravado)' : ''}</p>
            <button type="button" className="btn" onClick={comecar}>▶ Jogar</button>
          </div>
        )}
        {fase === 'fim' && (
          <div className="minigame-camada">
            <h3>{placar.resultado === 'terminou' ? 'FIM DE TURNO!' : 'SEM CORAÇÕES!'}</h3>
            <p className="pixel" style={{ color: COR.ouro, fontSize: 18 }}>{Math.floor(placar.pontos)} pontos</p>
            {placar.resultado !== 'terminou' && <p className="mudo">Este minigame descansa por 12 h. Os outros continuam liberados!</p>}
            <div className="linha-botoes">
              {(teste || placar.resultado === 'terminou') && <button type="button" className="btn" onClick={comecar}>↻ De novo</button>}
              <button type="button" className="btn sec" onClick={aoFechar}>Voltar</button>
            </div>
          </div>
        )}
        {sair && (
          <div className="minigame-camada alerta">
            <h3>SAIR DA PARTIDA?</h3>
            <p>Se você sair agora, <b>perde os {CORACOES} corações</b> e este minigame fica travado por 12 horas.</p>
            <div className="linha-botoes">
              <button type="button" className="btn" onClick={() => { pausado.current = false; setSair(false); }}>Continuar jogando</button>
              <button type="button" className="btn sec" onClick={() => { setSair(false); terminar('abandonou'); aoFechar(); }}>Sair e perder</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
