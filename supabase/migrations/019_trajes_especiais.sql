-- 019 — Trajes especiais (lib/trajes-pagos.json): R$ 7,90 cada. Preço definido pelo dono em 13/12/2026.
-- Produtos criados na Cakto e marcados no webhook em 13/12/2026 (sem isso a venda acontece e o site não fica sabendo).
insert into produtos (slug, nome, descricao, preco_centavos, tipo, ordem, ativo, cakto_product_id, checkout_url) values
  ('traje-minerador-de-blocos',      'Minerador de Blocos',      'Capacete quadrado coberto de grama e roupa em blocos de terra, para quem gosta de cavar.', 790, 'pago', 20, true, '8c52af63-a6d8-4f62-845f-94cc2d1fdfa8', 'https://pay.cakto.com.br/9ib4sbz_1460623'),
  ('traje-tripulante-suspeito',      'Tripulante Suspeito',      'Traje vermelho com visor largo e claro. Ninguém sabe bem o que esse tripulante anda fazendo.', 790, 'pago', 21, true, '0a1e5c6a-6ec2-4e41-8e02-d94eefc9fe9f', 'https://pay.cakto.com.br/35qkikc_1460632'),
  ('traje-zona-segura',              'Zona Segura',              'Camuflado do deserto com colete, capacete tático e chamas acesas nas botas.', 790, 'pago', 22, true, '3bc91d98-410c-4e7a-8fdd-ed04c76c21cf', 'https://pay.cakto.com.br/jrj9yxx_1460638'),
  ('traje-construtor-da-tempestade', 'Construtor da Tempestade', 'Traje roxo com um raio aceso no peito e picareta nas costas.', 790, 'pago', 23, true, 'f1db8db4-c1ea-47f7-8d7e-50d0ca106971', 'https://pay.cakto.com.br/bpcdgxp_1460643'),
  ('traje-treinador-de-marte',       'Treinador de Marte',       'Jaqueta de explorador e capacete vermelho e branco com lanterna.', 790, 'pago', 24, true, '56d9baf9-df2f-4354-988b-cf3ab4ecb47f', 'https://pay.cakto.com.br/3bz8yvk_1460649')
on conflict (slug) do update set nome = excluded.nome, descricao = excluded.descricao, preco_centavos = excluded.preco_centavos, ordem = excluded.ordem,
  ativo = excluded.ativo, cakto_product_id = excluded.cakto_product_id, checkout_url = excluded.checkout_url;
