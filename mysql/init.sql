DROP TABLE IF EXISTS items;

CREATE TABLE IF NOT EXISTS items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sku VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(191) NOT NULL,
  qty INT NOT NULL DEFAULT 0,
  unit VARCHAR(32) NOT NULL DEFAULT 'pcs',
  image_url VARCHAR(512) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO items (sku, name, qty, unit, image_url) VALUES
('SKU-001', 'สายชาร์จ USB-C', 20, 'pcs', 'https://images.unsplash.com/photo-1605901309584-818e25960a8b'),
('SKU-002', 'หัวแปลงปลั๊ก', 15, 'pcs', 'https://images.unsplash.com/photo-1541534401786-2077eed87a81'),
('SKU-003', 'พัดลม USB 5V', 8,  'pcs', 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b');
