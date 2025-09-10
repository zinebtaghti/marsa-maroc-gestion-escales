-- Insertion d'escales d'exemple
INSERT IGNORE INTO escale (numero, navire_id, terminal_id, date_arrivee_prevue, statut, document_ad, document_dap, created_by, created_at) VALUES
('20250714-001', 1, 1, '2025-07-20 08:00:00', 'PREVUE', 'ad_001.pdf', 'dap_001.pdf', 'SYSTEM', NOW()),
('20250714-002', 2, 2, '2025-07-21 14:30:00', 'VALIDEE', 'ad_002.pdf', 'dap_002.pdf', 'SYSTEM', NOW());