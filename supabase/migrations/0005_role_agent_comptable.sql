-- =====================================================================
-- 0005_role_agent_comptable.sql · Nouveau rôle : agent comptable
--
-- Les subalternes du comptable général. Chacun suit seulement les stations
-- auxquelles la direction l'affecte (table stations_suivies, migration 0006),
-- en lecture seule.
--
-- Seule instruction de ce fichier : Postgres n'autorise pas l'usage d'une
-- nouvelle valeur d'énumération dans la transaction qui la crée.
-- =====================================================================

alter type public.role_membre add value if not exists 'agent_comptable';
