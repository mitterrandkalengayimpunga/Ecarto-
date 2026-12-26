export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      abonnements: {
        Row: {
          cree_le: string
          entreprise_id: string
          essai_fin: string | null
          fin_periode: string | null
          modifie_le: string
          motif_suspension: string | null
          plan: string
          statut: string
        }
        ComputedFields: never
        Insert: {
          cree_le?: string
          entreprise_id: string
          essai_fin?: string | null
          fin_periode?: string | null
          modifie_le?: string
          motif_suspension?: string | null
          plan?: string
          statut?: string
        }
        Update: {
          cree_le?: string
          entreprise_id?: string
          essai_fin?: string | null
          fin_periode?: string | null
          modifie_le?: string
          motif_suspension?: string | null
          plan?: string
          statut?: string
        }
        Relationships: [
          {
            foreignKeyName: "abonnements_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: true
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
        ]
      }
      admins: {
        Row: {
          cree_le: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cree_le?: string
          user_id: string
        }
        Update: {
          cree_le?: string
          user_id?: string
        }
        Relationships: []
      }
      affectations: {
        Row: {
          cree_le: string
          entreprise_id: string
          id: string
          pistolet_id: string
          poste_id: string
          station_id: string
          vendeur_id: string
        }
        ComputedFields: never
        Insert: {
          cree_le?: string
          entreprise_id: string
          id?: string
          pistolet_id: string
          poste_id: string
          station_id: string
          vendeur_id: string
        }
        Update: {
          cree_le?: string
          entreprise_id?: string
          id?: string
          pistolet_id?: string
          poste_id?: string
          station_id?: string
          vendeur_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "affectations_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affectations_pistolet_id_fkey"
            columns: ["pistolet_id"]
            isOneToOne: false
            referencedRelation: "pistolets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affectations_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "ecarts_cuves"
            referencedColumns: ["poste_id"]
          },
          {
            foreignKeyName: "affectations_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "ecarts_postes"
            referencedColumns: ["poste_id"]
          },
          {
            foreignKeyName: "affectations_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "postes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affectations_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affectations_vendeur_id_fkey"
            columns: ["vendeur_id"]
            isOneToOne: false
            referencedRelation: "membres"
            referencedColumns: ["id"]
          },
        ]
      }
      connexions_echouees: {
        Row: {
          bloque_jusqua: string | null
          echecs: number
          identifiant: string
          maj: string
        }
        ComputedFields: never
        Insert: {
          bloque_jusqua?: string | null
          echecs?: number
          identifiant: string
          maj?: string
        }
        Update: {
          bloque_jusqua?: string | null
          echecs?: number
          identifiant?: string
          maj?: string
        }
        Relationships: []
      }
      corrections: {
        Row: {
          ancienne_valeur: NonNullable<Json>
          cree_le: string
          demandee_par: string | null
          entreprise_id: string
          id: string
          ligne_id: string
          nouvelle_valeur: NonNullable<Json>
          poste_id: string
          raison: string
          station_id: string
          statut: Database["public"]["Enums"]["statut_correction"]
          table_cible: string
          valide_le: string | null
          validee_par: string | null
        }
        ComputedFields: never
        Insert: {
          ancienne_valeur?: NonNullable<Json>
          cree_le?: string
          demandee_par?: string | null
          entreprise_id: string
          id?: string
          ligne_id: string
          nouvelle_valeur: NonNullable<Json>
          poste_id: string
          raison: string
          station_id: string
          statut?: Database["public"]["Enums"]["statut_correction"]
          table_cible: string
          valide_le?: string | null
          validee_par?: string | null
        }
        Update: {
          ancienne_valeur?: NonNullable<Json>
          cree_le?: string
          demandee_par?: string | null
          entreprise_id?: string
          id?: string
          ligne_id?: string
          nouvelle_valeur?: NonNullable<Json>
          poste_id?: string
          raison?: string
          station_id?: string
          statut?: Database["public"]["Enums"]["statut_correction"]
          table_cible?: string
          valide_le?: string | null
          validee_par?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "corrections_demandee_par_fkey"
            columns: ["demandee_par"]
            isOneToOne: false
            referencedRelation: "membres"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corrections_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corrections_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "ecarts_cuves"
            referencedColumns: ["poste_id"]
          },
          {
            foreignKeyName: "corrections_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "ecarts_postes"
            referencedColumns: ["poste_id"]
          },
          {
            foreignKeyName: "corrections_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "postes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corrections_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corrections_validee_par_fkey"
            columns: ["validee_par"]
            isOneToOne: false
            referencedRelation: "membres"
            referencedColumns: ["id"]
          },
        ]
      }
      cuves: {
        Row: {
          bareme: NonNullable<Json>
          capacite_litres: number
          cree_le: string
          entreprise_id: string
          id: string
          nom: string | null
          produit: Database["public"]["Enums"]["produit"]
          station_id: string
        }
        ComputedFields: never
        Insert: {
          bareme?: NonNullable<Json>
          capacite_litres: number
          cree_le?: string
          entreprise_id: string
          id?: string
          nom?: string | null
          produit: Database["public"]["Enums"]["produit"]
          station_id: string
        }
        Update: {
          bareme?: NonNullable<Json>
          capacite_litres?: number
          cree_le?: string
          entreprise_id?: string
          id?: string
          nom?: string | null
          produit?: Database["public"]["Enums"]["produit"]
          station_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cuves_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cuves_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      demandes_inscription: {
        Row: {
          adresse: string
          cree_le: string
          dg_email: string | null
          dg_nom_complet: string
          dg_telephone: string
          dg_user_id: string | null
          email: string
          email_verifie_le: string | null
          entreprise_id: string | null
          forme_juridique: string
          id: string
          id_nat: string | null
          message: string | null
          motif_refus: string | null
          nif: string | null
          nombre_stations: number
          offre: string
          province: string
          raison_sociale: string
          rccm: string
          sigle: string | null
          statut: Database["public"]["Enums"]["statut_demande"]
          telephone: string
          traitee_le: string | null
          traitee_par: string | null
          ville: string
        }
        ComputedFields: never
        Insert: {
          adresse: string
          cree_le?: string
          dg_email?: string | null
          dg_nom_complet: string
          dg_telephone: string
          dg_user_id?: string | null
          email: string
          email_verifie_le?: string | null
          entreprise_id?: string | null
          forme_juridique: string
          id?: string
          id_nat?: string | null
          message?: string | null
          motif_refus?: string | null
          nif?: string | null
          nombre_stations: number
          offre: string
          province: string
          raison_sociale: string
          rccm: string
          sigle?: string | null
          statut?: Database["public"]["Enums"]["statut_demande"]
          telephone: string
          traitee_le?: string | null
          traitee_par?: string | null
          ville: string
        }
        Update: {
          adresse?: string
          cree_le?: string
          dg_email?: string | null
          dg_nom_complet?: string
          dg_telephone?: string
          dg_user_id?: string | null
          email?: string
          email_verifie_le?: string | null
          entreprise_id?: string | null
          forme_juridique?: string
          id?: string
          id_nat?: string | null
          message?: string | null
          motif_refus?: string | null
          nif?: string | null
          nombre_stations?: number
          offre?: string
          province?: string
          raison_sociale?: string
          rccm?: string
          sigle?: string | null
          statut?: Database["public"]["Enums"]["statut_demande"]
          telephone?: string
          traitee_le?: string | null
          traitee_par?: string | null
          ville?: string
        }
        Relationships: [
          {
            foreignKeyName: "demandes_inscription_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demandes_inscription_traitee_par_fkey"
            columns: ["traitee_par"]
            isOneToOne: false
            referencedRelation: "operateurs"
            referencedColumns: ["user_id"]
          },
        ]
      }
      essais_ip: {
        Row: {
          cle: string
          id: number
          le: string
        }
        ComputedFields: never
        Insert: {
          cle: string
          id?: never
          le?: string
        }
        Update: {
          cle?: string
          id?: never
          le?: string
        }
        Relationships: []
      }
      encaissements: {
        Row: {
          client_uuid: string
          cree_le: string
          entreprise_id: string
          id: string
          montant: number
          moyen: Database["public"]["Enums"]["moyen_paiement"]
          recu_le: string
          saisi_le: string | null
          service_id: string
          station_id: string
        }
        ComputedFields: never
        Insert: {
          client_uuid: string
          cree_le?: string
          entreprise_id: string
          id?: string
          montant: number
          moyen: Database["public"]["Enums"]["moyen_paiement"]
          recu_le?: string
          saisi_le?: string | null
          service_id: string
          station_id: string
        }
        Update: {
          client_uuid?: string
          cree_le?: string
          entreprise_id?: string
          id?: string
          montant?: number
          moyen?: Database["public"]["Enums"]["moyen_paiement"]
          recu_le?: string
          saisi_le?: string | null
          service_id?: string
          station_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "encaissements_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encaissements_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "ecarts_vendeurs"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "encaissements_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services_vendeur"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encaissements_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      entreprises: {
        Row: {
          adresse: string | null
          code_connexion: string
          cree_le: string
          devise: string
          email: string | null
          forme_juridique: string | null
          fuseau: string
          id: string
          id_nat: string | null
          nif: string | null
          nom: string
          province: string | null
          rccm: string | null
          seuil_caisse: number
          seuil_cuve_pct: number
          sigle: string | null
          telephone: string | null
          ville: string | null
        }
        ComputedFields: never
        Insert: {
          adresse?: string | null
          code_connexion?: string
          cree_le?: string
          devise?: string
          email?: string | null
          forme_juridique?: string | null
          fuseau?: string
          id?: string
          id_nat?: string | null
          nif?: string | null
          nom: string
          province?: string | null
          rccm?: string | null
          seuil_caisse?: number
          seuil_cuve_pct?: number
          sigle?: string | null
          telephone?: string | null
          ville?: string | null
        }
        Update: {
          adresse?: string | null
          code_connexion?: string
          cree_le?: string
          devise?: string
          email?: string | null
          forme_juridique?: string | null
          fuseau?: string
          id?: string
          id_nat?: string | null
          nif?: string | null
          nom?: string
          province?: string | null
          rccm?: string | null
          seuil_caisse?: number
          seuil_cuve_pct?: number
          sigle?: string | null
          telephone?: string | null
          ville?: string | null
        }
        Relationships: []
      }
      jauges: {
        Row: {
          client_uuid: string
          cree_le: string
          cuve_id: string
          entreprise_id: string
          id: string
          litres: number
          mesure_cm: number
          moment: Database["public"]["Enums"]["moment_jauge"]
          poste_id: string
          recu_le: string
          saisi_le: string | null
          station_id: string
        }
        ComputedFields: never
        Insert: {
          client_uuid: string
          cree_le?: string
          cuve_id: string
          entreprise_id: string
          id?: string
          litres?: number
          mesure_cm: number
          moment: Database["public"]["Enums"]["moment_jauge"]
          poste_id: string
          recu_le?: string
          saisi_le?: string | null
          station_id: string
        }
        Update: {
          client_uuid?: string
          cree_le?: string
          cuve_id?: string
          entreprise_id?: string
          id?: string
          litres?: number
          mesure_cm?: number
          moment?: Database["public"]["Enums"]["moment_jauge"]
          poste_id?: string
          recu_le?: string
          saisi_le?: string | null
          station_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jauges_cuve_id_fkey"
            columns: ["cuve_id"]
            isOneToOne: false
            referencedRelation: "cuves"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jauges_cuve_id_fkey"
            columns: ["cuve_id"]
            isOneToOne: false
            referencedRelation: "ecarts_cuves"
            referencedColumns: ["cuve_id"]
          },
          {
            foreignKeyName: "jauges_cuve_id_fkey"
            columns: ["cuve_id"]
            isOneToOne: false
            referencedRelation: "litres_releves"
            referencedColumns: ["cuve_id"]
          },
          {
            foreignKeyName: "jauges_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jauges_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "ecarts_cuves"
            referencedColumns: ["poste_id"]
          },
          {
            foreignKeyName: "jauges_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "ecarts_postes"
            referencedColumns: ["poste_id"]
          },
          {
            foreignKeyName: "jauges_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "postes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jauges_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_admin: {
        Row: {
          action: string
          admin_id: string
          cible: string | null
          cree_le: string
          details: NonNullable<Json>
          entreprise_id: string | null
          id: number
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id: string
          cible?: string | null
          cree_le?: string
          details?: NonNullable<Json>
          entreprise_id?: string | null
          id?: never
        }
        Update: {
          action?: string
          admin_id?: string
          cible?: string | null
          cree_le?: string
          details?: NonNullable<Json>
          entreprise_id?: string | null
          id?: never
        }
        Relationships: [
          {
            foreignKeyName: "journal_admin_admin_id_fkey"
            columns: ["admin_id"]
            isOneToOne: false
            referencedRelation: "admins"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "journal_admin_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_audit: {
        Row: {
          action: string
          cree_le: string
          details: NonNullable<Json>
          entreprise_id: string | null
          id: number
          ligne_id: string | null
          table_cible: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          cree_le?: string
          details?: NonNullable<Json>
          entreprise_id?: string | null
          id?: never
          ligne_id?: string | null
          table_cible: string
          user_id?: string | null
        }
        Update: {
          action?: string
          cree_le?: string
          details?: NonNullable<Json>
          entreprise_id?: string | null
          id?: never
          ligne_id?: string | null
          table_cible?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "journal_audit_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
        ]
      }
      livraisons: {
        Row: {
          client_uuid: string
          cree_le: string
          cuve_id: string
          entreprise_id: string
          id: string
          litres: number
          numero_bon: string
          photo_bon: string | null
          poste_id: string
          recu_le: string
          saisi_le: string | null
          station_id: string
        }
        ComputedFields: never
        Insert: {
          client_uuid: string
          cree_le?: string
          cuve_id: string
          entreprise_id: string
          id?: string
          litres: number
          numero_bon: string
          photo_bon?: string | null
          poste_id: string
          recu_le?: string
          saisi_le?: string | null
          station_id: string
        }
        Update: {
          client_uuid?: string
          cree_le?: string
          cuve_id?: string
          entreprise_id?: string
          id?: string
          litres?: number
          numero_bon?: string
          photo_bon?: string | null
          poste_id?: string
          recu_le?: string
          saisi_le?: string | null
          station_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "livraisons_cuve_id_fkey"
            columns: ["cuve_id"]
            isOneToOne: false
            referencedRelation: "cuves"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "livraisons_cuve_id_fkey"
            columns: ["cuve_id"]
            isOneToOne: false
            referencedRelation: "ecarts_cuves"
            referencedColumns: ["cuve_id"]
          },
          {
            foreignKeyName: "livraisons_cuve_id_fkey"
            columns: ["cuve_id"]
            isOneToOne: false
            referencedRelation: "litres_releves"
            referencedColumns: ["cuve_id"]
          },
          {
            foreignKeyName: "livraisons_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "livraisons_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "ecarts_cuves"
            referencedColumns: ["poste_id"]
          },
          {
            foreignKeyName: "livraisons_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "ecarts_postes"
            referencedColumns: ["poste_id"]
          },
          {
            foreignKeyName: "livraisons_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "postes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "livraisons_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      membres: {
        Row: {
          actif: boolean
          cree_le: string
          derniere_activite: string | null
          entreprise_id: string
          id: string
          matricule: string
          nom_complet: string
          role: Database["public"]["Enums"]["role_membre"]
          station_id: string | null
          telephone: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actif?: boolean
          cree_le?: string
          derniere_activite?: string | null
          entreprise_id: string
          id?: string
          matricule: string
          nom_complet: string
          role: Database["public"]["Enums"]["role_membre"]
          station_id?: string | null
          telephone?: string | null
          user_id: string
        }
        Update: {
          actif?: boolean
          cree_le?: string
          derniere_activite?: string | null
          entreprise_id?: string
          id?: string
          matricule?: string
          nom_complet?: string
          role?: Database["public"]["Enums"]["role_membre"]
          station_id?: string | null
          telephone?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "membres_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "membres_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      messages_contact: {
        Row: {
          email: string | null
          entreprise: string | null
          id: string
          message: string
          nom: string
          recu_le: string
          sujet: string
          telephone: string | null
          traite: boolean
        }
        ComputedFields: never
        Insert: {
          email?: string | null
          entreprise?: string | null
          id?: string
          message: string
          nom: string
          recu_le?: string
          sujet: string
          telephone?: string | null
          traite?: boolean
        }
        Update: {
          email?: string | null
          entreprise?: string | null
          id?: string
          message?: string
          nom?: string
          recu_le?: string
          sujet?: string
          telephone?: string | null
          traite?: boolean
        }
        Relationships: []
      }
      operateurs: {
        Row: {
          actif: boolean
          cree_le: string
          nom_complet: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actif?: boolean
          cree_le?: string
          nom_complet: string
          user_id: string
        }
        Update: {
          actif?: boolean
          cree_le?: string
          nom_complet?: string
          user_id?: string
        }
        Relationships: []
      }
      paiements: {
        Row: {
          cree_le: string
          devise: string
          enregistre_par: string | null
          entreprise_id: string
          fournisseur: string
          id: string
          jours: number | null
          montant_centimes: number
          recu_le: string
          reference: string
          statut: string
        }
        ComputedFields: never
        Insert: {
          cree_le?: string
          devise?: string
          enregistre_par?: string | null
          entreprise_id: string
          fournisseur: string
          id?: string
          jours?: number | null
          montant_centimes: number
          recu_le?: string
          reference: string
          statut?: string
        }
        Update: {
          cree_le?: string
          devise?: string
          enregistre_par?: string | null
          entreprise_id?: string
          fournisseur?: string
          id?: string
          jours?: number | null
          montant_centimes?: number
          recu_le?: string
          reference?: string
          statut?: string
        }
        Relationships: [
          {
            foreignKeyName: "paiements_enregistre_par_fkey"
            columns: ["enregistre_par"]
            isOneToOne: false
            referencedRelation: "admins"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "paiements_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
        ]
      }
      pistolets: {
        Row: {
          actif: boolean
          cree_le: string
          cuve_id: string
          dernier_index: number
          entreprise_id: string
          id: string
          index_max: number | null
          numero: string
          station_id: string
        }
        ComputedFields: never
        Insert: {
          actif?: boolean
          cree_le?: string
          cuve_id: string
          dernier_index?: number
          entreprise_id: string
          id?: string
          index_max?: number | null
          numero: string
          station_id: string
        }
        Update: {
          actif?: boolean
          cree_le?: string
          cuve_id?: string
          dernier_index?: number
          entreprise_id?: string
          id?: string
          index_max?: number | null
          numero?: string
          station_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pistolets_cuve_id_fkey"
            columns: ["cuve_id"]
            isOneToOne: false
            referencedRelation: "cuves"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pistolets_cuve_id_fkey"
            columns: ["cuve_id"]
            isOneToOne: false
            referencedRelation: "ecarts_cuves"
            referencedColumns: ["cuve_id"]
          },
          {
            foreignKeyName: "pistolets_cuve_id_fkey"
            columns: ["cuve_id"]
            isOneToOne: false
            referencedRelation: "litres_releves"
            referencedColumns: ["cuve_id"]
          },
          {
            foreignKeyName: "pistolets_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pistolets_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      postes: {
        Row: {
          chef_site_id: string | null
          client_uuid: string
          cloture_le: string | null
          cloture_par: string | null
          cree_le: string
          date_poste: string
          entreprise_id: string
          id: string
          observation: string | null
          periode: Database["public"]["Enums"]["periode_poste"]
          recu_le: string
          saisi_le: string | null
          station_id: string
          statut: Database["public"]["Enums"]["statut_poste"]
        }
        ComputedFields: never
        Insert: {
          chef_site_id?: string | null
          client_uuid: string
          cloture_le?: string | null
          cloture_par?: string | null
          cree_le?: string
          date_poste: string
          entreprise_id: string
          id?: string
          observation?: string | null
          periode: Database["public"]["Enums"]["periode_poste"]
          recu_le?: string
          saisi_le?: string | null
          station_id: string
          statut?: Database["public"]["Enums"]["statut_poste"]
        }
        Update: {
          chef_site_id?: string | null
          client_uuid?: string
          cloture_le?: string | null
          cloture_par?: string | null
          cree_le?: string
          date_poste?: string
          entreprise_id?: string
          id?: string
          observation?: string | null
          periode?: Database["public"]["Enums"]["periode_poste"]
          recu_le?: string
          saisi_le?: string | null
          station_id?: string
          statut?: Database["public"]["Enums"]["statut_poste"]
        }
        Relationships: [
          {
            foreignKeyName: "postes_chef_site_id_fkey"
            columns: ["chef_site_id"]
            isOneToOne: false
            referencedRelation: "membres"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "postes_cloture_par_fkey"
            columns: ["cloture_par"]
            isOneToOne: false
            referencedRelation: "membres"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "postes_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "postes_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      prix_produits: {
        Row: {
          cree_le: string
          depuis: string
          entreprise_id: string
          id: string
          prix_litre: number
          produit: Database["public"]["Enums"]["produit"]
        }
        ComputedFields: never
        Insert: {
          cree_le?: string
          depuis: string
          entreprise_id: string
          id?: string
          prix_litre: number
          produit: Database["public"]["Enums"]["produit"]
        }
        Update: {
          cree_le?: string
          depuis?: string
          entreprise_id?: string
          id?: string
          prix_litre?: number
          produit?: Database["public"]["Enums"]["produit"]
        }
        Relationships: [
          {
            foreignKeyName: "prix_produits_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
        ]
      }
      rapports_envoyes: {
        Row: {
          cree_le: string
          date_rapport: string
          destinataires: string[]
          entreprise_id: string
          envoye_le: string | null
          erreur: string | null
          id: string
          statut: string
        }
        ComputedFields: never
        Insert: {
          cree_le?: string
          date_rapport: string
          destinataires?: string[]
          entreprise_id: string
          envoye_le?: string | null
          erreur?: string | null
          id?: string
          statut?: string
        }
        Update: {
          cree_le?: string
          date_rapport?: string
          destinataires?: string[]
          entreprise_id?: string
          envoye_le?: string | null
          erreur?: string | null
          id?: string
          statut?: string
        }
        Relationships: [
          {
            foreignKeyName: "rapports_envoyes_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
        ]
      }
      releves_index: {
        Row: {
          client_uuid: string
          cree_le: string
          entreprise_id: string
          id: string
          index_debut: number
          index_fin: number | null
          photo_debut: string | null
          photo_fin: string | null
          pistolet_id: string
          recu_le: string
          remise_zero: boolean
          saisi_le: string | null
          service_id: string
          station_id: string
        }
        ComputedFields: never
        Insert: {
          client_uuid: string
          cree_le?: string
          entreprise_id: string
          id?: string
          index_debut: number
          index_fin?: number | null
          photo_debut?: string | null
          photo_fin?: string | null
          pistolet_id: string
          recu_le?: string
          remise_zero?: boolean
          saisi_le?: string | null
          service_id: string
          station_id: string
        }
        Update: {
          client_uuid?: string
          cree_le?: string
          entreprise_id?: string
          id?: string
          index_debut?: number
          index_fin?: number | null
          photo_debut?: string | null
          photo_fin?: string | null
          pistolet_id?: string
          recu_le?: string
          remise_zero?: boolean
          saisi_le?: string | null
          service_id?: string
          station_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "releves_index_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "releves_index_pistolet_id_fkey"
            columns: ["pistolet_id"]
            isOneToOne: false
            referencedRelation: "pistolets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "releves_index_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "ecarts_vendeurs"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "releves_index_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services_vendeur"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "releves_index_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      services_vendeur: {
        Row: {
          client_uuid: string
          cree_le: string
          entreprise_id: string
          id: string
          poste_id: string
          recu_le: string
          rendu_le: string | null
          saisi_le: string | null
          station_id: string
          statut: Database["public"]["Enums"]["statut_service"]
          vendeur_id: string
        }
        ComputedFields: never
        Insert: {
          client_uuid: string
          cree_le?: string
          entreprise_id: string
          id?: string
          poste_id: string
          recu_le?: string
          rendu_le?: string | null
          saisi_le?: string | null
          station_id: string
          statut?: Database["public"]["Enums"]["statut_service"]
          vendeur_id: string
        }
        Update: {
          client_uuid?: string
          cree_le?: string
          entreprise_id?: string
          id?: string
          poste_id?: string
          recu_le?: string
          rendu_le?: string | null
          saisi_le?: string | null
          station_id?: string
          statut?: Database["public"]["Enums"]["statut_service"]
          vendeur_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_vendeur_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "services_vendeur_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "ecarts_cuves"
            referencedColumns: ["poste_id"]
          },
          {
            foreignKeyName: "services_vendeur_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "ecarts_postes"
            referencedColumns: ["poste_id"]
          },
          {
            foreignKeyName: "services_vendeur_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "postes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "services_vendeur_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "services_vendeur_vendeur_id_fkey"
            columns: ["vendeur_id"]
            isOneToOne: false
            referencedRelation: "membres"
            referencedColumns: ["id"]
          },
        ]
      }
      stations: {
        Row: {
          adresse: string | null
          cree_le: string
          entreprise_id: string
          id: string
          nom: string
          ville: string | null
        }
        ComputedFields: never
        Insert: {
          adresse?: string | null
          cree_le?: string
          entreprise_id: string
          id?: string
          nom: string
          ville?: string | null
        }
        Update: {
          adresse?: string | null
          cree_le?: string
          entreprise_id?: string
          id?: string
          nom?: string
          ville?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stations_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
        ]
      }
      stations_suivies: {
        Row: {
          cree_le: string
          entreprise_id: string
          id: string
          membre_id: string
          station_id: string
        }
        ComputedFields: never
        Insert: {
          cree_le?: string
          entreprise_id: string
          id?: string
          membre_id: string
          station_id: string
        }
        Update: {
          cree_le?: string
          entreprise_id?: string
          id?: string
          membre_id?: string
          station_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stations_suivies_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stations_suivies_membre_id_fkey"
            columns: ["membre_id"]
            isOneToOne: false
            referencedRelation: "membres"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stations_suivies_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      ecarts_cuves: {
        Row: {
          cuve_id: string | null
          ecart_litres: number | null
          entreprise_id: string | null
          litres_livres: number | null
          litres_sortis: number | null
          litres_vendus: number | null
          poste_id: string | null
          produit: Database["public"]["Enums"]["produit"] | null
          station_id: string | null
          stock_fermeture: number | null
          stock_ouverture: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "postes_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "postes_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      ecarts_postes: {
        Row: {
          alerte: boolean | null
          date_poste: string | null
          ecart_caisse: number | null
          ecart_cuve: number | null
          entreprise_id: string | null
          litres_sortis_cuves: number | null
          litres_vendus_index: number | null
          montant_attendu: number | null
          montant_encaisse: number | null
          periode: Database["public"]["Enums"]["periode_poste"] | null
          poste_id: string | null
          station_id: string | null
          statut: Database["public"]["Enums"]["statut_poste"] | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "postes_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "postes_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
        ]
      }
      ecarts_vendeurs: {
        Row: {
          date_poste: string | null
          ecart_caisse: number | null
          entreprise_id: string | null
          litres_vendus: number | null
          montant_attendu: number | null
          montant_encaisse: number | null
          periode: Database["public"]["Enums"]["periode_poste"] | null
          poste_id: string | null
          prix_manquant: boolean | null
          service_id: string | null
          station_id: string | null
          statut: Database["public"]["Enums"]["statut_service"] | null
          vendeur_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "services_vendeur_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "services_vendeur_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "ecarts_cuves"
            referencedColumns: ["poste_id"]
          },
          {
            foreignKeyName: "services_vendeur_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "ecarts_postes"
            referencedColumns: ["poste_id"]
          },
          {
            foreignKeyName: "services_vendeur_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "postes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "services_vendeur_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "services_vendeur_vendeur_id_fkey"
            columns: ["vendeur_id"]
            isOneToOne: false
            referencedRelation: "membres"
            referencedColumns: ["id"]
          },
        ]
      }
      litres_releves: {
        Row: {
          cuve_id: string | null
          entreprise_id: string | null
          litres: number | null
          pistolet_id: string | null
          poste_id: string | null
          produit: Database["public"]["Enums"]["produit"] | null
          releve_id: string | null
          service_id: string | null
          station_id: string | null
          vendeur_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "releves_index_entreprise_id_fkey"
            columns: ["entreprise_id"]
            isOneToOne: false
            referencedRelation: "entreprises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "releves_index_pistolet_id_fkey"
            columns: ["pistolet_id"]
            isOneToOne: false
            referencedRelation: "pistolets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "releves_index_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "ecarts_vendeurs"
            referencedColumns: ["service_id"]
          },
          {
            foreignKeyName: "releves_index_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services_vendeur"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "releves_index_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "services_vendeur_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "ecarts_cuves"
            referencedColumns: ["poste_id"]
          },
          {
            foreignKeyName: "services_vendeur_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "ecarts_postes"
            referencedColumns: ["poste_id"]
          },
          {
            foreignKeyName: "services_vendeur_poste_id_fkey"
            columns: ["poste_id"]
            isOneToOne: false
            referencedRelation: "postes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "services_vendeur_vendeur_id_fkey"
            columns: ["vendeur_id"]
            isOneToOne: false
            referencedRelation: "membres"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      accepter_demande: {
        Args: {
          p_demande: string
          p_dg_matricule: string
          p_dg_user_id: string
          p_operateur: string
        }
        Returns: string
      }
      admin_activer: {
        Args: {
          p_admin: string
          p_devise?: string
          p_entreprise: string
          p_fournisseur: string
          p_jours: number
          p_montant_centimes: number
          p_reference: string
        }
        Returns: string
      }
      admin_changer_plan: {
        Args: { p_admin: string; p_entreprise: string; p_plan: string }
        Returns: undefined
      }
      admin_prolonger: {
        Args: {
          p_admin: string
          p_entreprise: string
          p_jours: number
          p_motif: string
        }
        Returns: string
      }
      admin_suspendre: {
        Args: { p_admin: string; p_entreprise: string; p_motif: string }
        Returns: undefined
      }
      connexion_autorisee: { Args: { p_identifiant: string }; Returns: boolean }
      essai_ip_autorise: {
        Args: { p_cle: string; p_max: number; p_minutes: number }
        Returns: boolean
      }
      est_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      inscrire_entreprise: {
        Args: {
          p_dg_matricule: string
          p_dg_nom_complet: string
          p_dg_telephone: string
          p_dg_user_id: string
          p_nom_entreprise: string
          p_operateur: string
        }
        Returns: string
      }
      noter_activite: { Args: { p_user: string }; Returns: undefined }
      noter_connexion: {
        Args: { p_identifiant: string; p_reussie: boolean }
        Returns: undefined
      }
      tenter_connexion: { Args: { p_identifiant: string }; Returns: boolean }
      reserver_rapport: {
        Args: { p_date: string; p_entreprise: string }
        Returns: string
      }
    }
    Enums: {
      moment_jauge: "ouverture" | "fermeture"
      moyen_paiement: "especes" | "mobile_money" | "carte" | "bon_credit"
      periode_poste: "matin" | "soir" | "nuit"
      produit: "essence" | "gasoil" | "petrole"
      role_membre:
        | "vendeur"
        | "chef_site"
        | "comptable"
        | "directeur_financier"
        | "directeur_general"
        | "agent_comptable"
      statut_correction: "en_attente" | "validee" | "refusee"
      statut_demande: "en_attente" | "acceptee" | "refusee"
      statut_poste: "ouvert" | "cloture"
      statut_service: "en_cours" | "caisse_rendue"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      moment_jauge: ["ouverture", "fermeture"],
      moyen_paiement: ["especes", "mobile_money", "carte", "bon_credit"],
      periode_poste: ["matin", "soir", "nuit"],
      produit: ["essence", "gasoil", "petrole"],
      role_membre: [
        "vendeur",
        "chef_site",
        "comptable",
        "directeur_financier",
        "directeur_general",
        "agent_comptable",
      ],
      statut_correction: ["en_attente", "validee", "refusee"],
      statut_demande: ["en_attente", "acceptee", "refusee"],
      statut_poste: ["ouvert", "cloture"],
      statut_service: ["en_cours", "caisse_rendue"],
    },
  },
} as const
