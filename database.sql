-- SubastaLumina: Charity Online Auction
-- Safe to import multiple times. Do NOT include CREATE DATABASE or USE.

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS winners;
DROP TABLE IF EXISTS bids;
DROP TABLE IF EXISTS auction_items;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- Demo password for all seeded users below: Password@123
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'bidder') NOT NULL DEFAULT 'bidder',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE auction_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    starting_price DECIMAL(10,2) NOT NULL,
    min_increment DECIMAL(10,2) NOT NULL DEFAULT 50.00,
    current_highest_bid DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    closing_time DATETIME NOT NULL,
    donor_id INT NULL,
    status ENUM('open', 'closed', 'cancelled') NOT NULL DEFAULT 'open',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_items_donor FOREIGN KEY (donor_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE bids (
    id INT AUTO_INCREMENT PRIMARY KEY,
    item_id INT NOT NULL,
    bidder_id INT NOT NULL,
    bid_amount DECIMAL(10,2) NOT NULL,
    status ENUM('valid', 'outbid', 'rejected') NOT NULL DEFAULT 'valid',
    bid_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_bids_item FOREIGN KEY (item_id) REFERENCES auction_items(id) ON DELETE CASCADE,
    CONSTRAINT fk_bids_bidder FOREIGN KEY (bidder_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE winners (
    id INT AUTO_INCREMENT PRIMARY KEY,
    item_id INT NOT NULL UNIQUE,
    bid_id INT NOT NULL,
    bidder_id INT NOT NULL,
    winning_bid DECIMAL(10,2) NOT NULL,
    declared_by INT NOT NULL,
    declared_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_winners_item FOREIGN KEY (item_id) REFERENCES auction_items(id) ON DELETE CASCADE,
    CONSTRAINT fk_winners_bid FOREIGN KEY (bid_id) REFERENCES bids(id) ON DELETE CASCADE,
    CONSTRAINT fk_winners_bidder FOREIGN KEY (bidder_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_winners_admin FOREIGN KEY (declared_by) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO users (full_name, email, password_hash, role) VALUES
('Auction Admin', 'admin@subastalumina.org', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin'),
('Maria Santos', 'maria.bidder@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'bidder'),
('Juan Dela Cruz', 'juan.bidder@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'bidder'),
('Carlo Reyes', 'carlo.bidder@example.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'bidder');

INSERT INTO auction_items (title, description, starting_price, min_increment, current_highest_bid, closing_time, donor_id, status) VALUES
('Classic Seiko Watch', 'Donated alumni collector watch in working condition.', 1000.00, 100.00, 1200.00, DATE_ADD(NOW(), INTERVAL 5 DAY), 1, 'open'),
('Handmade Ceramic Tea Set', 'Wheel-thrown stoneware set donated by an alumnus.', 500.00, 50.00, 0.00, DATE_ADD(NOW(), INTERVAL 3 DAY), 2, 'open'),
('Signed LCC Basketball Jersey', 'Autographed team jersey from charity exhibition.', 1500.00, 100.00, 1800.00, DATE_SUB(NOW(), INTERVAL 2 DAY), 1, 'closed'),
('Acoustic Concert Guitar', 'Solid spruce top guitar donated for scholarship fund.', 2500.00, 150.00, 2950.00, DATE_SUB(NOW(), INTERVAL 1 DAY), 1, 'closed');

INSERT INTO bids (item_id, bidder_id, bid_amount, status) VALUES
(1, 3, 1100.00, 'outbid'),
(1, 2, 1200.00, 'valid'),
(3, 3, 1600.00, 'outbid'),
(3, 4, 1800.00, 'valid'),
(4, 2, 2650.00, 'outbid'),
(4, 3, 2950.00, 'valid');

INSERT INTO winners (item_id, bid_id, bidder_id, winning_bid, declared_by) VALUES
(4, 6, 3, 2950.00, 1);