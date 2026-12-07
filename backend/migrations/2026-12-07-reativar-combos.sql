SELECT pg_advisory_xact_lock(hashtext('deliveryapp:catalog-price-migrations'));

WITH migration AS (
  INSERT INTO catalog_price_migrations (name)
  VALUES ('2026-12-07-reativar-combos')
  ON CONFLICT DO NOTHING
  RETURNING name
)
UPDATE produtos AS product
SET ativo = true
FROM migration
WHERE product.ativo = false
  AND (
    (product.id = 108 AND lower(btrim(product.nome)) = 'combo lb')
    OR lower(translate(btrim(product.nome), 'Íí', 'Ii')) = 'rodizio na caixa lb'
  );
