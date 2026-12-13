-- 019 — Trajes especiais (lib/trajes-pagos.json): R$ 7,90 cada. Preço definido pelo dono em 13/12/2026.
-- Entram DESLIGADOS (ativo = false): só ligar depois de ter o produto na Cakto, com cakto_product_id e checkout_url
-- preenchidos e o produto marcado na lista do webhook (sem isso a venda acontece e o site não fica sabendo).
insert into produtos (slug, nome, descricao, preco_centavos, tipo, ordem, ativo) values
  ('traje-minerador-de-blocos',      'Minerador de Blocos',      'Capacete quadrado coberto de grama e roupa em blocos de terra, para quem gosta de cavar.', 790, 'pago', 20, false),
  ('traje-tripulante-suspeito',      'Tripulante Suspeito',      'Traje vermelho com visor largo e claro. Ninguém sabe bem o que esse tripulante anda fazendo.', 790, 'pago', 21, false),
  ('traje-zona-segura',              'Zona Segura',              'Camuflado do deserto com colete, capacete tático e chamas acesas nas botas.', 790, 'pago', 22, false),
  ('traje-construtor-da-tempestade', 'Construtor da Tempestade', 'Traje roxo com um raio aceso no peito e picareta nas costas.', 790, 'pago', 23, false),
  ('traje-treinador-de-marte',       'Treinador de Marte',       'Jaqueta de explorador e capacete vermelho e branco com lanterna.', 790, 'pago', 24, false)
on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, preco_centavos = excluded.preco_centavos, ordem = excluded.ordem;
