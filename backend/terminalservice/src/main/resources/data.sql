-- Insertion de terminaux d'exemple
INSERT IGNORE INTO terminal (code, designation, description, port_id, cargo_type_code, created_by, created_at) VALUES
('T01', 'Terminal Conteneurs 1', 'Terminal principal pour conteneurs', 1, 'CNT', 'SYSTEM', NOW()),
('T02', 'Terminal RoRo', 'Terminal pour véhicules roulants', 1, 'ROR', 'SYSTEM', NOW()),
('B01', 'Terminal Divers', 'Terminal pour marchandises diverses', 2, 'DIV', 'SYSTEM', NOW());