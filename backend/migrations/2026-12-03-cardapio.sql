SELECT pg_advisory_xact_lock(hashtext('deliveryapp:catalog-price-migrations'));

CREATE TABLE IF NOT EXISTS catalog_price_migrations (
  name text PRIMARY KEY
);

WITH migration AS (
  INSERT INTO catalog_price_migrations (name)
  VALUES ('2026-12-03-cardapio')
  ON CONFLICT DO NOTHING
  RETURNING name
), prices (id, nome, preco) AS (
  VALUES
    (1, 'Cheese', 33.00),
    (2, 'CATUPIRY', 36.00),
    (3, 'DORITOS', 39.00),
    (4, 'TRADICIONAL', 37.00),
    (5, 'BARBECUE', 35.00),
    (6, 'BACON', 39.00),
    (7, 'Chicken', 35.00),
    (8, 'CHICKEN CARAMELIZADO', 38.00),
    (9, 'KIDS', 31.00),
    (10, 'MEXICANO', 38.00),
    (11, 'ONION', 36.00),
    (12, '4 QUEIJOS', 38.00),
    (13, 'AMERICAN', 36.00),
    (14, 'ITALIAN', 45.00),
    (15, 'CAMAR??O PICANTE BURGUER', 55.00),
    (16, 'CAMAR??O CARAMELIZADO BURGUER', 60.00),
    (17, 'CAMAR??O AO SHOYO BURGUER', 52.00),
    (18, 'Duplo Barbecue', 47.00),
    (19, 'DUPLO BACON', 49.00),
    (20, 'DUPLO CATUPIRY', 48.00),
    (21, 'DUPLO CHICKEN', 46.00),
    (22, 'DUPLO CHICKEN CARAMELIZADO', 49.00),
    (23, 'DUPLO CHEESE', 45.00),
    (24, 'DUPLO ONION', 47.00),
    (25, 'DUPLO 4 QUEIJOS', 50.00),
    (26, 'HAWAIANO', 44.00),
    (27, 'CALIF??RNIA', 42.00),
    (28, 'TROPICAL', 48.00),
    (29, 'PEACH', 39.00),
    (30, 'ROMEU E JULIETA', 32.00),
    (31, 'SWEET CHILLI', 40.00),
    (32, 'DUPLO SWEET CHILLI', 50.00),
    (33, 'SWEET PINEAPPLE', 42.00),
    (34, 'DUPLO SWEET PINEAPPLE', 52.00),
    (35, 'MORANGO CHILLI BURGUER', 40.00),
    (36, 'MARACUJ?? CHILLI', 43.00),
    (37, 'BANOFFEE', 32.00),
    (38, 'NUTELLA', 36.00),
    (39, 'PARRILLERO', 36.00),
    (40, 'Batata Frita 250g', 27.00),
    (41, 'Batata Frita 500g', 42.00),
    (42, 'Polenta 250g', 30.00),
    (43, 'Aneis de Cebola 250g', 36.00),
    (44, 'Batata de 250g com cheddar', 34.00),
    (45, 'Batata de 250g com bacon', 38.00),
    (46, 'Batata de 250g com cheddar e bacon', 45.00),
    (47, 'Original Garrafa 600ml', 20.00),
    (48, 'Heineken Garrafa 600ml', 22.00),
    (49, 'Coca-Cola Lata 350ml', 8.00),
    (50, 'Coca-Cola zero Lata 350ml', 8.00),
    (51, 'Fanta Laranja Lata 350ml', 8.00),
    (52, 'Guaran?? Lata 350ml', 8.00),
    (53, 'Sprite Lata 350ml', 8.00),
    (54, 'Coca-Cola PET 2L', 18.00),
    (55, 'Coca-Cola Zero PET 2L', 18.00),
    (56, 'Fanta Laranja PET 2L', 15.00),
    (57, 'Guaran?? PET 2L', 15.00),
    (58, 'Sprite PET 2L', 15.00),
    (59, 'agua Mineral com Gas', 5.00),
    (60, 'agua Mineral sem Gas', 5.00),
    (61, 'Suco Natural de Laranja 350ml', 12.00),
    (63, 'Refrigerante Guarana Antarctica Zero 350ml', 8.00),
    (65, 'STEAK BURGUER', 42.00),
    (79, 'Salmão Burguer', 66.00),
    (80, 'Carnê fit burguer', 40.00),
    (81, 'Chicken fit burguer', 40.00),
    (82, 'Combo kids', 36.00),
    (103, 'Majestade', 45.00),
    (104, 'Majestade', 45.00),
    (105, 'Uruguaio Burguer', 48.00),
    (106, 'Choriburguer', 50.00),
    (107, 'Panceta', 37.00),
    (108, 'Combo LB', 80.00)
)
UPDATE produtos AS produto
SET preco = prices.preco
FROM prices, migration
WHERE produto.id = prices.id
  AND btrim(produto.nome) = prices.nome
  AND produto.preco IS DISTINCT FROM prices.preco;
