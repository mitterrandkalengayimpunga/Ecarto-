-- =====================================================================
-- 0001_init.sql · Socle
-- Aucune table métier ici : elles arrivent dans 0002.
-- Ce fichier ne se modifie plus une fois appliqué : toute évolution
-- passe par une nouvelle migration.
-- =====================================================================

-- Schéma « prive » : fonctions internes (contrôle des droits, triggers).
-- Il n'est PAS exposé par l'API Supabase (seul « public » l'est), donc
-- personne ne peut appeler ces fonctions directement depuis le navigateur.
create schema if not exists prive;

revoke all on schema prive from public;
revoke all on schema prive from anon;
-- Les policies RLS des utilisateurs connectés appellent ces fonctions :
-- il leur faut le droit d'usage du schéma, rien de plus.
grant usage on schema prive to authenticated;

-- Par défaut, une nouvelle fonction est exécutable par tout le monde.
-- On retire ce droit : chaque fonction devra l'accorder explicitement.
alter default privileges in schema prive revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon;

-- Le rôle « anon » (visiteur non connecté) ne lit rien dans Ecarto.
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;

comment on schema prive is
  'Fonctions internes d''Ecarto (droits, verrous, journal). Non exposé par l''API.';
