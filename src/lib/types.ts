// Types de la base Supabase.
// À régénérer après chaque migration appliquée (outil generate_typescript_types).
// Le socle n'a encore aucune table métier : le schéma public est vide.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
