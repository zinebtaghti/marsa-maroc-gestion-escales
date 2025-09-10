-- data.sql - VERSION CORRIGÉE POUR MYSQL
-- Insertion des types de marchandises par défaut avec gestion des doublons

-- Option 1: INSERT IGNORE (recommandée)
INSERT IGNORE INTO cargo_type (code, designation, description, created_by, created_at) VALUES
('CNT', 'Conteneurs', 'Cargaison conteneurisée standard', 'SYSTEM', NOW()),
('ROR', 'RoRo', 'Véhicules, engins roulants, remorques', 'SYSTEM', NOW()),
('DIV', 'Divers', 'Colis, vrac solide, vrac liquide', 'SYSTEM', NOW());