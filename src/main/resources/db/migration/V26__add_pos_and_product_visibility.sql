-- V26: Do'kon kassasi (POS), faqat kassada ko'rinadigan mahsulotlar va erkin narxli qatorlar

ALTER TABLE products
    ADD COLUMN IF NOT EXISTS pos_only BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_products_pos_only ON products (pos_only);

ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS order_source VARCHAR(20) NOT NULL DEFAULT 'ONLINE',
    ADD COLUMN IF NOT EXISTS cashier_username VARCHAR(80);

CREATE INDEX IF NOT EXISTS idx_orders_order_source_created ON orders (order_source, created_at);

-- Bazada yo'q (erkin narxli) mahsulot qatorlari uchun product_id ixtiyoriy bo'lishi kerak
ALTER TABLE order_items
    ALTER COLUMN product_id DROP NOT NULL;
