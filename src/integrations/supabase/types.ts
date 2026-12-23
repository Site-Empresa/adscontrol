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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      activity_log: {
        Row: {
          action: string
          codigo_interno: string | null
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          id: string
          modulo: string | null
          paciente_id: string | null
          resultado: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          codigo_interno?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          modulo?: string | null
          paciente_id?: string | null
          resultado?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          codigo_interno?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          modulo?: string | null
          paciente_id?: string | null
          resultado?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      adm_administracoes: {
        Row: {
          aprazamento_id: string | null
          assinatura_hash: string | null
          cliente_uuid: string | null
          codigo_lido: string | null
          created_at: string
          created_by: string | null
          dispositivo: Database["public"]["Enums"]["adm_dispositivo"]
          dose_administrada: number | null
          dose_unidade: string | null
          horario_efetivo: string
          horario_programado: string | null
          id: string
          item_id: string
          lote_id: string | null
          motivo: Database["public"]["Enums"]["adm_motivo"] | null
          motivo_descricao: string | null
          observacao: string | null
          origem_leitura: Database["public"]["Enums"]["adm_origem_leitura"]
          paciente_id: string
          prescricao_item_id: string
          profissional_id: string | null
          sincronizado_em: string | null
          status: Database["public"]["Enums"]["adm_administracao_status"]
          substituida_por: string | null
          updated_at: string
          validade_snapshot: string | null
          via: string | null
        }
        ComputedFields: never
        Insert: {
          aprazamento_id?: string | null
          assinatura_hash?: string | null
          cliente_uuid?: string | null
          codigo_lido?: string | null
          created_at?: string
          created_by?: string | null
          dispositivo?: Database["public"]["Enums"]["adm_dispositivo"]
          dose_administrada?: number | null
          dose_unidade?: string | null
          horario_efetivo?: string
          horario_programado?: string | null
          id?: string
          item_id: string
          lote_id?: string | null
          motivo?: Database["public"]["Enums"]["adm_motivo"] | null
          motivo_descricao?: string | null
          observacao?: string | null
          origem_leitura?: Database["public"]["Enums"]["adm_origem_leitura"]
          paciente_id: string
          prescricao_item_id: string
          profissional_id?: string | null
          sincronizado_em?: string | null
          status: Database["public"]["Enums"]["adm_administracao_status"]
          substituida_por?: string | null
          updated_at?: string
          validade_snapshot?: string | null
          via?: string | null
        }
        Update: {
          aprazamento_id?: string | null
          assinatura_hash?: string | null
          cliente_uuid?: string | null
          codigo_lido?: string | null
          created_at?: string
          created_by?: string | null
          dispositivo?: Database["public"]["Enums"]["adm_dispositivo"]
          dose_administrada?: number | null
          dose_unidade?: string | null
          horario_efetivo?: string
          horario_programado?: string | null
          id?: string
          item_id?: string
          lote_id?: string | null
          motivo?: Database["public"]["Enums"]["adm_motivo"] | null
          motivo_descricao?: string | null
          observacao?: string | null
          origem_leitura?: Database["public"]["Enums"]["adm_origem_leitura"]
          paciente_id?: string
          prescricao_item_id?: string
          profissional_id?: string | null
          sincronizado_em?: string | null
          status?: Database["public"]["Enums"]["adm_administracao_status"]
          substituida_por?: string | null
          updated_at?: string
          validade_snapshot?: string | null
          via?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "adm_administracoes_aprazamento_id_fkey"
            columns: ["aprazamento_id"]
            isOneToOne: false
            referencedRelation: "adm_aprazamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_administracoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_administracoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_administracoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_administracoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_administracoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_administracoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_administracoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_administracoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "adm_administracoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "adm_administracoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "adm_administracoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_administracoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_administracoes_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_administracoes_prescricao_item_id_fkey"
            columns: ["prescricao_item_id"]
            isOneToOne: false
            referencedRelation: "adm_prescricao_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_administracoes_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_administracoes_substituida_por_fkey"
            columns: ["substituida_por"]
            isOneToOne: false
            referencedRelation: "adm_administracoes"
            referencedColumns: ["id"]
          },
        ]
      }
      adm_aprazamentos: {
        Row: {
          created_at: string
          dose: number
          dose_unidade: string
          gerado_em: string
          gerado_por: string | null
          horario_programado: string
          id: string
          item_id: string
          observacoes: string | null
          paciente_id: string
          prescricao_item_id: string
          status_agenda: Database["public"]["Enums"]["adm_aprazamento_status"]
          updated_at: string
          via: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dose: number
          dose_unidade: string
          gerado_em?: string
          gerado_por?: string | null
          horario_programado: string
          id?: string
          item_id: string
          observacoes?: string | null
          paciente_id: string
          prescricao_item_id: string
          status_agenda?: Database["public"]["Enums"]["adm_aprazamento_status"]
          updated_at?: string
          via: string
        }
        Update: {
          created_at?: string
          dose?: number
          dose_unidade?: string
          gerado_em?: string
          gerado_por?: string | null
          horario_programado?: string
          id?: string
          item_id?: string
          observacoes?: string | null
          paciente_id?: string
          prescricao_item_id?: string
          status_agenda?: Database["public"]["Enums"]["adm_aprazamento_status"]
          updated_at?: string
          via?: string
        }
        Relationships: [
          {
            foreignKeyName: "adm_aprazamentos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_aprazamentos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_aprazamentos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_aprazamentos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_aprazamentos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_aprazamentos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_aprazamentos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_aprazamentos_prescricao_item_id_fkey"
            columns: ["prescricao_item_id"]
            isOneToOne: false
            referencedRelation: "adm_prescricao_itens"
            referencedColumns: ["id"]
          },
        ]
      }
      adm_correcoes: {
        Row: {
          administracao_nova_id: string | null
          administracao_original_id: string
          aprovada_em: string | null
          aprovador_id: string | null
          created_at: string
          id: string
          motivo: string
          snapshot_anterior: NonNullable<Json>
          snapshot_novo: Json | null
          solicitante_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          administracao_nova_id?: string | null
          administracao_original_id: string
          aprovada_em?: string | null
          aprovador_id?: string | null
          created_at?: string
          id?: string
          motivo: string
          snapshot_anterior: NonNullable<Json>
          snapshot_novo?: Json | null
          solicitante_id?: string | null
          updated_at?: string
        }
        Update: {
          administracao_nova_id?: string | null
          administracao_original_id?: string
          aprovada_em?: string | null
          aprovador_id?: string | null
          created_at?: string
          id?: string
          motivo?: string
          snapshot_anterior?: NonNullable<Json>
          snapshot_novo?: Json | null
          solicitante_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "adm_correcoes_administracao_nova_id_fkey"
            columns: ["administracao_nova_id"]
            isOneToOne: false
            referencedRelation: "adm_administracoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_correcoes_administracao_original_id_fkey"
            columns: ["administracao_original_id"]
            isOneToOne: false
            referencedRelation: "adm_administracoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_correcoes_aprovador_id_fkey"
            columns: ["aprovador_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_correcoes_solicitante_id_fkey"
            columns: ["solicitante_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      adm_prescricao_itens: {
        Row: {
          condicao_uso: string | null
          created_at: string
          created_by: string | null
          dose: number
          dose_unidade: string
          fator_conversao_dose_para_unidade: number | null
          frequencia_tipo: Database["public"]["Enums"]["adm_frequencia_tipo"]
          frequencia_valor: NonNullable<Json>
          id: string
          inicio: string
          item_id: string
          observacoes: string | null
          prescricao_id: string
          status: Database["public"]["Enums"]["adm_item_status"]
          termino: string | null
          updated_at: string
          updated_by: string | null
          via: string
        }
        ComputedFields: never
        Insert: {
          condicao_uso?: string | null
          created_at?: string
          created_by?: string | null
          dose: number
          dose_unidade: string
          fator_conversao_dose_para_unidade?: number | null
          frequencia_tipo: Database["public"]["Enums"]["adm_frequencia_tipo"]
          frequencia_valor?: NonNullable<Json>
          id?: string
          inicio: string
          item_id: string
          observacoes?: string | null
          prescricao_id: string
          status?: Database["public"]["Enums"]["adm_item_status"]
          termino?: string | null
          updated_at?: string
          updated_by?: string | null
          via: string
        }
        Update: {
          condicao_uso?: string | null
          created_at?: string
          created_by?: string | null
          dose?: number
          dose_unidade?: string
          fator_conversao_dose_para_unidade?: number | null
          frequencia_tipo?: Database["public"]["Enums"]["adm_frequencia_tipo"]
          frequencia_valor?: NonNullable<Json>
          id?: string
          inicio?: string
          item_id?: string
          observacoes?: string | null
          prescricao_id?: string
          status?: Database["public"]["Enums"]["adm_item_status"]
          termino?: string | null
          updated_at?: string
          updated_by?: string | null
          via?: string
        }
        Relationships: [
          {
            foreignKeyName: "adm_prescricao_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_prescricao_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_prescricao_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_prescricao_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_prescricao_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_prescricao_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_prescricao_itens_prescricao_id_fkey"
            columns: ["prescricao_id"]
            isOneToOne: false
            referencedRelation: "adm_prescricoes"
            referencedColumns: ["id"]
          },
        ]
      }
      adm_prescricoes: {
        Row: {
          assinatura_hash: string | null
          created_at: string
          created_by: string | null
          encerrada_em: string | null
          encerrada_por: string | null
          id: string
          motivo_suspensao: string | null
          observacoes: string | null
          origem_documento_id: string | null
          paciente_id: string
          pad_id: string | null
          prescritor_id: string | null
          status: Database["public"]["Enums"]["adm_prescricao_status"]
          suspensa_em: string | null
          suspensa_por: string | null
          tipo: Database["public"]["Enums"]["adm_prescricao_tipo"]
          updated_at: string
          updated_by: string | null
          validada_em: string | null
          validada_por: string | null
          vigencia_fim: string | null
          vigencia_inicio: string | null
        }
        ComputedFields: never
        Insert: {
          assinatura_hash?: string | null
          created_at?: string
          created_by?: string | null
          encerrada_em?: string | null
          encerrada_por?: string | null
          id?: string
          motivo_suspensao?: string | null
          observacoes?: string | null
          origem_documento_id?: string | null
          paciente_id: string
          pad_id?: string | null
          prescritor_id?: string | null
          status?: Database["public"]["Enums"]["adm_prescricao_status"]
          suspensa_em?: string | null
          suspensa_por?: string | null
          tipo: Database["public"]["Enums"]["adm_prescricao_tipo"]
          updated_at?: string
          updated_by?: string | null
          validada_em?: string | null
          validada_por?: string | null
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Update: {
          assinatura_hash?: string | null
          created_at?: string
          created_by?: string | null
          encerrada_em?: string | null
          encerrada_por?: string | null
          id?: string
          motivo_suspensao?: string | null
          observacoes?: string | null
          origem_documento_id?: string | null
          paciente_id?: string
          pad_id?: string | null
          prescritor_id?: string | null
          status?: Database["public"]["Enums"]["adm_prescricao_status"]
          suspensa_em?: string | null
          suspensa_por?: string | null
          tipo?: Database["public"]["Enums"]["adm_prescricao_tipo"]
          updated_at?: string
          updated_by?: string | null
          validada_em?: string | null
          validada_por?: string | null
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "adm_prescricoes_encerrada_por_fkey"
            columns: ["encerrada_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_prescricoes_origem_documento_id_fkey"
            columns: ["origem_documento_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_prescricoes_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_prescricoes_pad_fk"
            columns: ["pad_id"]
            isOneToOne: false
            referencedRelation: "pads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_prescricoes_prescritor_id_fkey"
            columns: ["prescritor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_prescricoes_suspensa_por_fkey"
            columns: ["suspensa_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_prescricoes_validada_por_fkey"
            columns: ["validada_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      adm_saldo_domiciliar: {
        Row: {
          atualizado_em: string
          item_id: string
          lote_id: string
          paciente_id: string
          quantidade_estimada: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          item_id: string
          lote_id: string
          paciente_id: string
          quantidade_estimada?: number
        }
        Update: {
          atualizado_em?: string
          item_id?: string
          lote_id?: string
          paciente_id?: string
          quantidade_estimada?: number
        }
        Relationships: [
          {
            foreignKeyName: "adm_saldo_domiciliar_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      adm_sync_fila: {
        Row: {
          administracao_id: string | null
          cliente_uuid: string
          created_at: string
          erro_detalhe: string | null
          id: string
          payload: NonNullable<Json>
          processado_em: string | null
          profissional_id: string | null
          recebido_em: string
          resultado: Database["public"]["Enums"]["adm_sync_resultado"] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          administracao_id?: string | null
          cliente_uuid: string
          created_at?: string
          erro_detalhe?: string | null
          id?: string
          payload: NonNullable<Json>
          processado_em?: string | null
          profissional_id?: string | null
          recebido_em?: string
          resultado?: Database["public"]["Enums"]["adm_sync_resultado"] | null
          updated_at?: string
        }
        Update: {
          administracao_id?: string | null
          cliente_uuid?: string
          created_at?: string
          erro_detalhe?: string | null
          id?: string
          payload?: NonNullable<Json>
          processado_em?: string | null
          profissional_id?: string | null
          recebido_em?: string
          resultado?: Database["public"]["Enums"]["adm_sync_resultado"] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "adm_sync_fila_administracao_id_fkey"
            columns: ["administracao_id"]
            isOneToOne: false
            referencedRelation: "adm_administracoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_sync_fila_profissional_id_fkey"
            columns: ["profissional_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_correcoes: {
        Row: {
          campo: string
          corrigido_em: string
          corrigido_por: string
          id: string
          motivo: string
          registro_id: string
          tabela: string
          valor_anterior: string | null
          valor_novo: string | null
        }
        ComputedFields: never
        Insert: {
          campo: string
          corrigido_em?: string
          corrigido_por?: string
          id?: string
          motivo: string
          registro_id: string
          tabela: string
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Update: {
          campo?: string
          corrigido_em?: string
          corrigido_por?: string
          id?: string
          motivo?: string
          registro_id?: string
          tabela?: string
          valor_anterior?: string | null
          valor_novo?: string | null
        }
        Relationships: []
      }
      admin_lixeira: {
        Row: {
          criado_em: string
          criado_por: string | null
          expira_em: string
          expurgado_em: string | null
          expurgado_por: string | null
          id: string
          motivo: string
          ref_id: string
          restaurado_em: string | null
          restaurado_por: string | null
          snapshot: NonNullable<Json>
          tipo: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          expira_em?: string
          expurgado_em?: string | null
          expurgado_por?: string | null
          id?: string
          motivo: string
          ref_id: string
          restaurado_em?: string | null
          restaurado_por?: string | null
          snapshot: NonNullable<Json>
          tipo: string
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          expira_em?: string
          expurgado_em?: string | null
          expurgado_por?: string | null
          id?: string
          motivo?: string
          ref_id?: string
          restaurado_em?: string | null
          restaurado_por?: string | null
          snapshot?: NonNullable<Json>
          tipo?: string
        }
        Relationships: []
      }
      alertas_config: {
        Row: {
          ativo: boolean
          descricao: string | null
          dias_alerta: number[]
          id: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          descricao?: string | null
          dias_alerta?: number[]
          id?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          descricao?: string | null
          dias_alerta?: number[]
          id?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      auditoria_itens: {
        Row: {
          auditoria_id: string
          created_at: string
          criterio: string | null
          evidencia_url: string | null
          id: string
          observacao: string | null
          ordem: number
          plano_acao: string | null
          prazo: string | null
          requisito: string
          responsavel: string | null
          status: Database["public"]["Enums"]["auditoria_item_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auditoria_id: string
          created_at?: string
          criterio?: string | null
          evidencia_url?: string | null
          id?: string
          observacao?: string | null
          ordem?: number
          plano_acao?: string | null
          prazo?: string | null
          requisito: string
          responsavel?: string | null
          status?: Database["public"]["Enums"]["auditoria_item_status"]
          updated_at?: string
        }
        Update: {
          auditoria_id?: string
          created_at?: string
          criterio?: string | null
          evidencia_url?: string | null
          id?: string
          observacao?: string | null
          ordem?: number
          plano_acao?: string | null
          prazo?: string | null
          requisito?: string
          responsavel?: string | null
          status?: Database["public"]["Enums"]["auditoria_item_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "auditoria_itens_auditoria_id_fkey"
            columns: ["auditoria_id"]
            isOneToOne: false
            referencedRelation: "auditorias"
            referencedColumns: ["id"]
          },
        ]
      }
      auditorias: {
        Row: {
          auditor_lider: string | null
          created_at: string
          created_by: string | null
          data_conclusao: string | null
          data_execucao: string | null
          data_planejada: string | null
          escopo: string | null
          id: string
          norma: string | null
          observacoes: string | null
          percentual_conformidade: number | null
          status: Database["public"]["Enums"]["auditoria_status"]
          titulo: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          auditor_lider?: string | null
          created_at?: string
          created_by?: string | null
          data_conclusao?: string | null
          data_execucao?: string | null
          data_planejada?: string | null
          escopo?: string | null
          id?: string
          norma?: string | null
          observacoes?: string | null
          percentual_conformidade?: number | null
          status?: Database["public"]["Enums"]["auditoria_status"]
          titulo: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          auditor_lider?: string | null
          created_at?: string
          created_by?: string | null
          data_conclusao?: string | null
          data_execucao?: string | null
          data_planejada?: string | null
          escopo?: string | null
          id?: string
          norma?: string | null
          observacoes?: string | null
          percentual_conformidade?: number | null
          status?: Database["public"]["Enums"]["auditoria_status"]
          titulo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      calibrations: {
        Row: {
          calibration_date: string
          certificate_number: string | null
          certificate_url: string | null
          company: string | null
          created_at: string
          created_by: string | null
          documento_ged_id: string | null
          equipment_id: string
          fornecedor_id: string | null
          fotos: NonNullable<Json>
          id: string
          laudo_url: string | null
          next_calibration_date: string
          nota_fiscal_url: string | null
          notes: string | null
          periodicidade_meses: number | null
          registro_profissional: string | null
          responsavel_tecnico: string | null
          resultado: string | null
          situacao: string
          tipo: string | null
          updated_at: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          calibration_date: string
          certificate_number?: string | null
          certificate_url?: string | null
          company?: string | null
          created_at?: string
          created_by?: string | null
          documento_ged_id?: string | null
          equipment_id: string
          fornecedor_id?: string | null
          fotos?: NonNullable<Json>
          id?: string
          laudo_url?: string | null
          next_calibration_date: string
          nota_fiscal_url?: string | null
          notes?: string | null
          periodicidade_meses?: number | null
          registro_profissional?: string | null
          responsavel_tecnico?: string | null
          resultado?: string | null
          situacao?: string
          tipo?: string | null
          updated_at?: string
          valor?: number | null
        }
        Update: {
          calibration_date?: string
          certificate_number?: string | null
          certificate_url?: string | null
          company?: string | null
          created_at?: string
          created_by?: string | null
          documento_ged_id?: string | null
          equipment_id?: string
          fornecedor_id?: string | null
          fotos?: NonNullable<Json>
          id?: string
          laudo_url?: string | null
          next_calibration_date?: string
          nota_fiscal_url?: string | null
          notes?: string | null
          periodicidade_meses?: number | null
          registro_profissional?: string | null
          responsavel_tecnico?: string | null
          resultado?: string | null
          situacao?: string
          tipo?: string | null
          updated_at?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "calibrations_documento_ged_id_fkey"
            columns: ["documento_ged_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calibrations_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calibrations_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "calibrations_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "calibrations_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      chamado_andamentos: {
        Row: {
          aba: string
          acao_realizada: string | null
          anexos: NonNullable<Json>
          autor_id: string | null
          autor_nome: string | null
          chamado_id: string
          created_at: string
          descricao: string
          id: string
          pendencia: string | null
          prazo: string | null
          proximo_responsavel_id: string | null
          proximo_responsavel_nome: string | null
          resultado: string | null
          setor: string | null
          tratativa_id: string | null
        }
        ComputedFields: never
        Insert: {
          aba: string
          acao_realizada?: string | null
          anexos?: NonNullable<Json>
          autor_id?: string | null
          autor_nome?: string | null
          chamado_id: string
          created_at?: string
          descricao: string
          id?: string
          pendencia?: string | null
          prazo?: string | null
          proximo_responsavel_id?: string | null
          proximo_responsavel_nome?: string | null
          resultado?: string | null
          setor?: string | null
          tratativa_id?: string | null
        }
        Update: {
          aba?: string
          acao_realizada?: string | null
          anexos?: NonNullable<Json>
          autor_id?: string | null
          autor_nome?: string | null
          chamado_id?: string
          created_at?: string
          descricao?: string
          id?: string
          pendencia?: string | null
          prazo?: string | null
          proximo_responsavel_id?: string | null
          proximo_responsavel_nome?: string | null
          resultado?: string | null
          setor?: string | null
          tratativa_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chamado_andamentos_chamado_id_fkey"
            columns: ["chamado_id"]
            isOneToOne: false
            referencedRelation: "solicitacoes_emergenciais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chamado_andamentos_tratativa_id_fkey"
            columns: ["tratativa_id"]
            isOneToOne: false
            referencedRelation: "chamado_tratativas"
            referencedColumns: ["id"]
          },
        ]
      }
      chamado_protocolo_seq: {
        Row: {
          ano: number
          contexto: Database["public"]["Enums"]["chamado_contexto"]
          ultimo: number
        }
        ComputedFields: never
        Insert: {
          ano: number
          contexto: Database["public"]["Enums"]["chamado_contexto"]
          ultimo?: number
        }
        Update: {
          ano?: number
          contexto?: Database["public"]["Enums"]["chamado_contexto"]
          ultimo?: number
        }
        Relationships: []
      }
      chamado_tratativas: {
        Row: {
          chamado_id: string
          concluida_em: string | null
          concluida_por: string | null
          created_at: string
          created_by: string | null
          descricao: string | null
          documento_id: string | null
          equipamento_id: string | null
          id: string
          justificativa_cancelamento: string | null
          maintenance_id: string | null
          obrigatoria: boolean
          ooe_id: string | null
          pat_bem_id: string | null
          prazo: string | null
          req_id: string | null
          responsavel_id: string | null
          responsavel_nome: string | null
          ret_ordem_id: string | null
          setor: Database["public"]["Enums"]["sol_emerg_setor"]
          status: Database["public"]["Enums"]["chamado_trat_status"]
          tipo: Database["public"]["Enums"]["chamado_trat_tipo"]
          titulo: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chamado_id: string
          concluida_em?: string | null
          concluida_por?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          documento_id?: string | null
          equipamento_id?: string | null
          id?: string
          justificativa_cancelamento?: string | null
          maintenance_id?: string | null
          obrigatoria?: boolean
          ooe_id?: string | null
          pat_bem_id?: string | null
          prazo?: string | null
          req_id?: string | null
          responsavel_id?: string | null
          responsavel_nome?: string | null
          ret_ordem_id?: string | null
          setor: Database["public"]["Enums"]["sol_emerg_setor"]
          status?: Database["public"]["Enums"]["chamado_trat_status"]
          tipo: Database["public"]["Enums"]["chamado_trat_tipo"]
          titulo?: string | null
          updated_at?: string
        }
        Update: {
          chamado_id?: string
          concluida_em?: string | null
          concluida_por?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          documento_id?: string | null
          equipamento_id?: string | null
          id?: string
          justificativa_cancelamento?: string | null
          maintenance_id?: string | null
          obrigatoria?: boolean
          ooe_id?: string | null
          pat_bem_id?: string | null
          prazo?: string | null
          req_id?: string | null
          responsavel_id?: string | null
          responsavel_nome?: string | null
          ret_ordem_id?: string | null
          setor?: Database["public"]["Enums"]["sol_emerg_setor"]
          status?: Database["public"]["Enums"]["chamado_trat_status"]
          tipo?: Database["public"]["Enums"]["chamado_trat_tipo"]
          titulo?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chamado_tratativas_chamado_id_fkey"
            columns: ["chamado_id"]
            isOneToOne: false
            referencedRelation: "solicitacoes_emergenciais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chamado_tratativas_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chamado_tratativas_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chamado_tratativas_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "chamado_tratativas_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "chamado_tratativas_maintenance_id_fkey"
            columns: ["maintenance_id"]
            isOneToOne: false
            referencedRelation: "maintenances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chamado_tratativas_maintenance_id_fkey"
            columns: ["maintenance_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["maintenance_id"]
          },
          {
            foreignKeyName: "chamado_tratativas_ooe_id_fkey"
            columns: ["ooe_id"]
            isOneToOne: false
            referencedRelation: "inv_ooe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chamado_tratativas_pat_bem_id_fkey"
            columns: ["pat_bem_id"]
            isOneToOne: false
            referencedRelation: "pat_bens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chamado_tratativas_req_id_fkey"
            columns: ["req_id"]
            isOneToOne: false
            referencedRelation: "req_internas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chamado_tratativas_ret_ordem_id_fkey"
            columns: ["ret_ordem_id"]
            isOneToOne: false
            referencedRelation: "ret_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chamado_tratativas_ret_ordem_id_fkey"
            columns: ["ret_ordem_id"]
            isOneToOne: false
            referencedRelation: "vw_ret_ordens"
            referencedColumns: ["id"]
          },
        ]
      }
      codigo_seq: {
        Row: {
          ano: number
          domain: string
          ultimo: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ano?: number
          domain: string
          ultimo?: number
          updated_at?: string
        }
        Update: {
          ano?: number
          domain?: string
          ultimo?: number
          updated_at?: string
        }
        Relationships: []
      }
      configuracao_institucional: {
        Row: {
          atualizado_por: string | null
          cnpj: string | null
          cor_destaque: string
          cor_primaria: string
          created_at: string
          email: string | null
          endereco: string | null
          id: string
          logo_compacta_url: string | null
          logo_principal_url: string | null
          nome_empresa: string
          nome_fantasia: string
          nome_sistema: string
          site: string | null
          subtitulo_sistema: string
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atualizado_por?: string | null
          cnpj?: string | null
          cor_destaque?: string
          cor_primaria?: string
          created_at?: string
          email?: string | null
          endereco?: string | null
          id?: string
          logo_compacta_url?: string | null
          logo_principal_url?: string | null
          nome_empresa?: string
          nome_fantasia?: string
          nome_sistema?: string
          site?: string | null
          subtitulo_sistema?: string
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          atualizado_por?: string | null
          cnpj?: string | null
          cor_destaque?: string
          cor_primaria?: string
          created_at?: string
          email?: string | null
          endereco?: string | null
          id?: string
          logo_compacta_url?: string | null
          logo_principal_url?: string | null
          nome_empresa?: string
          nome_fantasia?: string
          nome_sistema?: string
          site?: string | null
          subtitulo_sistema?: string
          telefone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      corp_auditoria: {
        Row: {
          acao: string
          antes: Json | null
          ator_id: string | null
          created_at: string
          depois: Json | null
          id: string
          registro_id: string | null
          tabela: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          antes?: Json | null
          ator_id?: string | null
          created_at?: string
          depois?: Json | null
          id?: string
          registro_id?: string | null
          tabela: string
        }
        Update: {
          acao?: string
          antes?: Json | null
          ator_id?: string | null
          created_at?: string
          depois?: Json | null
          id?: string
          registro_id?: string | null
          tabela?: string
        }
        Relationships: []
      }
      corp_demanda_categorias: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          descricao: string | null
          id: string
          interface_destino_padrao:
            | Database["public"]["Enums"]["corp_interface"]
            | null
          nome: string
          ordem: number
          prazo_dias: number | null
          requer_confirmacao: boolean
          requer_gestao: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          interface_destino_padrao?:
            | Database["public"]["Enums"]["corp_interface"]
            | null
          nome: string
          ordem?: number
          prazo_dias?: number | null
          requer_confirmacao?: boolean
          requer_gestao?: boolean
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          interface_destino_padrao?:
            | Database["public"]["Enums"]["corp_interface"]
            | null
          nome?: string
          ordem?: number
          prazo_dias?: number | null
          requer_confirmacao?: boolean
          requer_gestao?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      corp_demanda_eventos: {
        Row: {
          anexo_mime: string | null
          anexo_nome: string | null
          anexo_path: string | null
          autor_id: string
          created_at: string
          dados: Json | null
          demanda_id: string
          id: string
          mensagem: string | null
          status_de: string | null
          status_para: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          anexo_mime?: string | null
          anexo_nome?: string | null
          anexo_path?: string | null
          autor_id?: string
          created_at?: string
          dados?: Json | null
          demanda_id: string
          id?: string
          mensagem?: string | null
          status_de?: string | null
          status_para?: string | null
          tipo: string
        }
        Update: {
          anexo_mime?: string | null
          anexo_nome?: string | null
          anexo_path?: string | null
          autor_id?: string
          created_at?: string
          dados?: Json | null
          demanda_id?: string
          id?: string
          mensagem?: string | null
          status_de?: string | null
          status_para?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "corp_demanda_eventos_demanda_id_fkey"
            columns: ["demanda_id"]
            isOneToOne: false
            referencedRelation: "corp_demandas"
            referencedColumns: ["id"]
          },
        ]
      }
      corp_demanda_seq: {
        Row: {
          ano: number
          ultimo: number
        }
        ComputedFields: never
        Insert: {
          ano: number
          ultimo?: number
        }
        Update: {
          ano?: number
          ultimo?: number
        }
        Relationships: []
      }
      corp_demandas: {
        Row: {
          aprovada_em: string | null
          aprovada_por: string | null
          cancelado_em: string | null
          categoria_id: string
          chave_idempotencia: string
          concluido_em: string | null
          created_at: string
          descricao: string
          empresa_id: string | null
          id: string
          interface_destino: Database["public"]["Enums"]["corp_interface"]
          interface_origem: Database["public"]["Enums"]["corp_interface"]
          origem_id: string | null
          origem_tabela: string | null
          prazo: string | null
          prioridade: string
          protocolo: string
          resolucao: string | null
          resolvido_em: string | null
          responsavel_id: string | null
          restrita: boolean
          setor_destino: string | null
          setor_origem: string | null
          solicitante_id: string
          status: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprovada_em?: string | null
          aprovada_por?: string | null
          cancelado_em?: string | null
          categoria_id: string
          chave_idempotencia: string
          concluido_em?: string | null
          created_at?: string
          descricao: string
          empresa_id?: string | null
          id?: string
          interface_destino: Database["public"]["Enums"]["corp_interface"]
          interface_origem: Database["public"]["Enums"]["corp_interface"]
          origem_id?: string | null
          origem_tabela?: string | null
          prazo?: string | null
          prioridade?: string
          protocolo: string
          resolucao?: string | null
          resolvido_em?: string | null
          responsavel_id?: string | null
          restrita?: boolean
          setor_destino?: string | null
          setor_origem?: string | null
          solicitante_id?: string
          status?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          aprovada_em?: string | null
          aprovada_por?: string | null
          cancelado_em?: string | null
          categoria_id?: string
          chave_idempotencia?: string
          concluido_em?: string | null
          created_at?: string
          descricao?: string
          empresa_id?: string | null
          id?: string
          interface_destino?: Database["public"]["Enums"]["corp_interface"]
          interface_origem?: Database["public"]["Enums"]["corp_interface"]
          origem_id?: string | null
          origem_tabela?: string | null
          prazo?: string | null
          prioridade?: string
          protocolo?: string
          resolucao?: string | null
          resolvido_em?: string | null
          responsavel_id?: string | null
          restrita?: boolean
          setor_destino?: string | null
          setor_origem?: string | null
          solicitante_id?: string
          status?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "corp_demandas_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "corp_demanda_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corp_demandas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corp_demandas_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corp_demandas_solicitante_id_fkey"
            columns: ["solicitante_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      corp_empresas: {
        Row: {
          ativa: boolean
          cnpj: string | null
          created_at: string
          created_by: string | null
          id: string
          nome: string
          nome_fantasia: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          cnpj?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          nome: string
          nome_fantasia?: string | null
          updated_at?: string
        }
        Update: {
          ativa?: boolean
          cnpj?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          nome?: string
          nome_fantasia?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      corp_evento_equipe: {
        Row: {
          confirmado_em: string | null
          confirmado_por: string | null
          created_at: string
          created_by: string
          evento_id: string
          fim_previsto: string | null
          fim_real: string | null
          funcao: string | null
          id: string
          inicio_previsto: string | null
          inicio_real: string | null
          nome_externo: string | null
          observacao: string | null
          situacao: string
          substituido_por: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          confirmado_em?: string | null
          confirmado_por?: string | null
          created_at?: string
          created_by?: string
          evento_id: string
          fim_previsto?: string | null
          fim_real?: string | null
          funcao?: string | null
          id?: string
          inicio_previsto?: string | null
          inicio_real?: string | null
          nome_externo?: string | null
          observacao?: string | null
          situacao?: string
          substituido_por?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          confirmado_em?: string | null
          confirmado_por?: string | null
          created_at?: string
          created_by?: string
          evento_id?: string
          fim_previsto?: string | null
          fim_real?: string | null
          funcao?: string | null
          id?: string
          inicio_previsto?: string | null
          inicio_real?: string | null
          nome_externo?: string | null
          observacao?: string | null
          situacao?: string
          substituido_por?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "corp_evento_equipe_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: false
            referencedRelation: "corp_eventos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corp_evento_equipe_substituido_por_fkey"
            columns: ["substituido_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corp_evento_equipe_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      corp_eventos: {
        Row: {
          anexos: NonNullable<Json>
          categoria: string | null
          checklist: NonNullable<Json>
          created_at: string
          created_by: string
          descricao: string | null
          dia_inteiro: boolean
          empresa_id: string | null
          endereco: string | null
          fim: string | null
          id: string
          inicio: string
          interface: Database["public"]["Enums"]["corp_interface"] | null
          lembrete_minutos: number | null
          local: string | null
          materiais: string | null
          observacoes: string | null
          origem_id: string | null
          origem_tabela: string | null
          participantes: string[]
          recorrencia: string
          recorrencia_fim: string | null
          relatorio: string | null
          relatorio_em: string | null
          relatorio_ocorrencias: string | null
          relatorio_por: string | null
          responsavel_id: string | null
          setor: string | null
          status_operacional: string
          tipo: string
          titulo: string
          updated_at: string
          visibilidade: string
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          categoria?: string | null
          checklist?: NonNullable<Json>
          created_at?: string
          created_by?: string
          descricao?: string | null
          dia_inteiro?: boolean
          empresa_id?: string | null
          endereco?: string | null
          fim?: string | null
          id?: string
          inicio: string
          interface?: Database["public"]["Enums"]["corp_interface"] | null
          lembrete_minutos?: number | null
          local?: string | null
          materiais?: string | null
          observacoes?: string | null
          origem_id?: string | null
          origem_tabela?: string | null
          participantes?: string[]
          recorrencia?: string
          recorrencia_fim?: string | null
          relatorio?: string | null
          relatorio_em?: string | null
          relatorio_ocorrencias?: string | null
          relatorio_por?: string | null
          responsavel_id?: string | null
          setor?: string | null
          status_operacional?: string
          tipo?: string
          titulo: string
          updated_at?: string
          visibilidade?: string
        }
        Update: {
          anexos?: NonNullable<Json>
          categoria?: string | null
          checklist?: NonNullable<Json>
          created_at?: string
          created_by?: string
          descricao?: string | null
          dia_inteiro?: boolean
          empresa_id?: string | null
          endereco?: string | null
          fim?: string | null
          id?: string
          inicio?: string
          interface?: Database["public"]["Enums"]["corp_interface"] | null
          lembrete_minutos?: number | null
          local?: string | null
          materiais?: string | null
          observacoes?: string | null
          origem_id?: string | null
          origem_tabela?: string | null
          participantes?: string[]
          recorrencia?: string
          recorrencia_fim?: string | null
          relatorio?: string | null
          relatorio_em?: string | null
          relatorio_ocorrencias?: string | null
          relatorio_por?: string | null
          responsavel_id?: string | null
          setor?: string | null
          status_operacional?: string
          tipo?: string
          titulo?: string
          updated_at?: string
          visibilidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "corp_eventos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      corp_interface_acessos: {
        Row: {
          ativo: boolean
          concedido_por: string | null
          created_at: string
          empresa_id: string | null
          id: string
          interface: Database["public"]["Enums"]["corp_interface"]
          nivel: Database["public"]["Enums"]["corp_nivel"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          concedido_por?: string | null
          created_at?: string
          empresa_id?: string | null
          id?: string
          interface: Database["public"]["Enums"]["corp_interface"]
          nivel?: Database["public"]["Enums"]["corp_nivel"]
          updated_at?: string
          user_id: string
        }
        Update: {
          ativo?: boolean
          concedido_por?: string | null
          created_at?: string
          empresa_id?: string | null
          id?: string
          interface?: Database["public"]["Enums"]["corp_interface"]
          nivel?: Database["public"]["Enums"]["corp_nivel"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "corp_interface_acessos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      corp_notificacao_config: {
        Row: {
          ativo: boolean
          chave: string
          created_at: string
          dias_antecedencia: number[]
          id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          chave: string
          created_at?: string
          dias_antecedencia?: number[]
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          chave?: string
          created_at?: string
          dias_antecedencia?: number[]
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      corp_perfis: {
        Row: {
          cargo_corporativo: string | null
          contato_corporativo: string | null
          created_at: string
          empresa_id: string | null
          foto_path: string | null
          id: string
          responsabilidades: string | null
          setor_corporativo: string | null
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cargo_corporativo?: string | null
          contato_corporativo?: string | null
          created_at?: string
          empresa_id?: string | null
          foto_path?: string | null
          id?: string
          responsabilidades?: string | null
          setor_corporativo?: string | null
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          cargo_corporativo?: string | null
          contato_corporativo?: string | null
          created_at?: string
          empresa_id?: string | null
          foto_path?: string | null
          id?: string
          responsabilidades?: string | null
          setor_corporativo?: string | null
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "corp_perfis_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corp_perfis_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      corp_publicacao_comentarios: {
        Row: {
          autor_id: string
          conteudo: string
          created_at: string
          id: string
          moderacao_motivo: string | null
          publicacao_id: string
          resposta_a: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string
          conteudo: string
          created_at?: string
          id?: string
          moderacao_motivo?: string | null
          publicacao_id: string
          resposta_a?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          autor_id?: string
          conteudo?: string
          created_at?: string
          id?: string
          moderacao_motivo?: string | null
          publicacao_id?: string
          resposta_a?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "corp_publicacao_comentarios_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corp_publicacao_comentarios_publicacao_id_fkey"
            columns: ["publicacao_id"]
            isOneToOne: false
            referencedRelation: "corp_publicacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corp_publicacao_comentarios_resposta_a_fkey"
            columns: ["resposta_a"]
            isOneToOne: false
            referencedRelation: "corp_publicacao_comentarios"
            referencedColumns: ["id"]
          },
        ]
      }
      corp_publicacao_reacoes: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          publicacao_id: string
          tipo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          publicacao_id: string
          tipo: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          publicacao_id?: string
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "corp_publicacao_reacoes_publicacao_id_fkey"
            columns: ["publicacao_id"]
            isOneToOne: false
            referencedRelation: "corp_publicacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corp_publicacao_reacoes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      corp_publicacoes: {
        Row: {
          anexos: NonNullable<Json>
          autor_id: string
          chave_idempotencia: string
          conteudo: string
          created_at: string
          destinatarios: string[]
          empresa_id: string | null
          fixada: boolean
          id: string
          interface: Database["public"]["Enums"]["corp_interface"] | null
          mencoes: string[]
          moderacao_motivo: string | null
          moderado_por: string | null
          publico: string
          status: string
          tipo: string
          titulo: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          autor_id?: string
          chave_idempotencia: string
          conteudo: string
          created_at?: string
          destinatarios?: string[]
          empresa_id?: string | null
          fixada?: boolean
          id?: string
          interface?: Database["public"]["Enums"]["corp_interface"] | null
          mencoes?: string[]
          moderacao_motivo?: string | null
          moderado_por?: string | null
          publico?: string
          status?: string
          tipo?: string
          titulo?: string | null
          updated_at?: string
        }
        Update: {
          anexos?: NonNullable<Json>
          autor_id?: string
          chave_idempotencia?: string
          conteudo?: string
          created_at?: string
          destinatarios?: string[]
          empresa_id?: string | null
          fixada?: boolean
          id?: string
          interface?: Database["public"]["Enums"]["corp_interface"] | null
          mencoes?: string[]
          moderacao_motivo?: string | null
          moderado_por?: string | null
          publico?: string
          status?: string
          tipo?: string
          titulo?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "corp_publicacoes_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "corp_publicacoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      corp_reunioes: {
        Row: {
          anotacoes: string | null
          assuntos: string | null
          ata: string | null
          ata_aprovada_por: string | null
          ata_status: string
          created_at: string
          created_by: string
          decisoes: string | null
          demandas: string[]
          encaminhamentos: NonNullable<Json>
          evento_id: string
          id: string
          objetivo: string | null
          pauta: string | null
          pauta_aprovada_por: string | null
          pauta_status: string
          resumo: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          anotacoes?: string | null
          assuntos?: string | null
          ata?: string | null
          ata_aprovada_por?: string | null
          ata_status?: string
          created_at?: string
          created_by?: string
          decisoes?: string | null
          demandas?: string[]
          encaminhamentos?: NonNullable<Json>
          evento_id: string
          id?: string
          objetivo?: string | null
          pauta?: string | null
          pauta_aprovada_por?: string | null
          pauta_status?: string
          resumo?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          anotacoes?: string | null
          assuntos?: string | null
          ata?: string | null
          ata_aprovada_por?: string | null
          ata_status?: string
          created_at?: string
          created_by?: string
          decisoes?: string | null
          demandas?: string[]
          encaminhamentos?: NonNullable<Json>
          evento_id?: string
          id?: string
          objetivo?: string | null
          pauta?: string | null
          pauta_aprovada_por?: string | null
          pauta_status?: string
          resumo?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "corp_reunioes_evento_id_fkey"
            columns: ["evento_id"]
            isOneToOne: true
            referencedRelation: "corp_eventos"
            referencedColumns: ["id"]
          },
        ]
      }
      corp_tarefas: {
        Row: {
          concluida_em: string | null
          created_at: string
          created_by: string
          descricao: string | null
          id: string
          interface: Database["public"]["Enums"]["corp_interface"] | null
          prazo: string | null
          prioridade: string
          responsavel_id: string | null
          status: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          concluida_em?: string | null
          created_at?: string
          created_by?: string
          descricao?: string | null
          id?: string
          interface?: Database["public"]["Enums"]["corp_interface"] | null
          prazo?: string | null
          prioridade?: string
          responsavel_id?: string | null
          status?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          concluida_em?: string | null
          created_at?: string
          created_by?: string
          descricao?: string | null
          id?: string
          interface?: Database["public"]["Enums"]["corp_interface"] | null
          prazo?: string | null
          prioridade?: string
          responsavel_id?: string | null
          status?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      cur_alunos: {
        Row: {
          ativo: boolean
          cpf: string | null
          created_at: string
          created_by: string | null
          data_nascimento: string | null
          email: string | null
          empresa_id: string
          endereco: string | null
          id: string
          nome: string
          observacao: string | null
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          data_nascimento?: string | null
          email?: string | null
          empresa_id: string
          endereco?: string | null
          id?: string
          nome: string
          observacao?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          data_nascimento?: string | null
          email?: string | null
          empresa_id?: string
          endereco?: string | null
          id?: string
          nome?: string
          observacao?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cur_alunos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      cur_aulas: {
        Row: {
          carga_horaria: number | null
          conteudo: string | null
          created_at: string
          created_by: string | null
          data: string
          empresa_id: string
          hora_fim: string | null
          hora_inicio: string | null
          id: string
          instrutor_id: string | null
          local: string | null
          modulo_id: string | null
          status: string
          tema: string | null
          tipo: string
          turma_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          carga_horaria?: number | null
          conteudo?: string | null
          created_at?: string
          created_by?: string | null
          data: string
          empresa_id: string
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          instrutor_id?: string | null
          local?: string | null
          modulo_id?: string | null
          status?: string
          tema?: string | null
          tipo?: string
          turma_id: string
          updated_at?: string
        }
        Update: {
          carga_horaria?: number | null
          conteudo?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          empresa_id?: string
          hora_fim?: string | null
          hora_inicio?: string | null
          id?: string
          instrutor_id?: string | null
          local?: string | null
          modulo_id?: string | null
          status?: string
          tema?: string | null
          tipo?: string
          turma_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cur_aulas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_aulas_instrutor_id_fkey"
            columns: ["instrutor_id"]
            isOneToOne: false
            referencedRelation: "cur_instrutores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_aulas_modulo_id_fkey"
            columns: ["modulo_id"]
            isOneToOne: false
            referencedRelation: "cur_modulos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_aulas_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "cur_turmas"
            referencedColumns: ["id"]
          },
        ]
      }
      cur_avaliacoes: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          criterios: string | null
          data: string | null
          empresa_id: string
          id: string
          modulo_id: string | null
          nome: string
          nota_maxima: number
          peso: number
          tipo: string
          turma_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          criterios?: string | null
          data?: string | null
          empresa_id: string
          id?: string
          modulo_id?: string | null
          nome: string
          nota_maxima?: number
          peso?: number
          tipo?: string
          turma_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          criterios?: string | null
          data?: string | null
          empresa_id?: string
          id?: string
          modulo_id?: string | null
          nome?: string
          nota_maxima?: number
          peso?: number
          tipo?: string
          turma_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cur_avaliacoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_avaliacoes_modulo_id_fkey"
            columns: ["modulo_id"]
            isOneToOne: false
            referencedRelation: "cur_modulos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_avaliacoes_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "cur_turmas"
            referencedColumns: ["id"]
          },
        ]
      }
      cur_cursos: {
        Row: {
          ativo: boolean
          carga_horaria: number | null
          centro_custo_id: string | null
          certificacao: string | null
          conteudo_programatico: string | null
          created_at: string
          created_by: string | null
          custo_estimado: number | null
          descricao: string | null
          empresa_id: string
          frequencia_minima_pct: number
          id: string
          nome: string
          nota_minima: number | null
          tipo: string
          updated_at: string
          valor_padrao: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          carga_horaria?: number | null
          centro_custo_id?: string | null
          certificacao?: string | null
          conteudo_programatico?: string | null
          created_at?: string
          created_by?: string | null
          custo_estimado?: number | null
          descricao?: string | null
          empresa_id: string
          frequencia_minima_pct?: number
          id?: string
          nome: string
          nota_minima?: number | null
          tipo?: string
          updated_at?: string
          valor_padrao?: number | null
        }
        Update: {
          ativo?: boolean
          carga_horaria?: number | null
          centro_custo_id?: string | null
          certificacao?: string | null
          conteudo_programatico?: string | null
          created_at?: string
          created_by?: string | null
          custo_estimado?: number | null
          descricao?: string | null
          empresa_id?: string
          frequencia_minima_pct?: number
          id?: string
          nome?: string
          nota_minima?: number | null
          tipo?: string
          updated_at?: string
          valor_padrao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cur_cursos_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "fin_centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_cursos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      cur_custos: {
        Row: {
          categoria: string | null
          created_at: string
          created_by: string | null
          descricao: string
          empresa_id: string
          fin_lancamento_id: string | null
          id: string
          observacao: string | null
          status: string
          turma_id: string
          updated_at: string
          valor_previsto: number
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          created_at?: string
          created_by?: string | null
          descricao: string
          empresa_id: string
          fin_lancamento_id?: string | null
          id?: string
          observacao?: string | null
          status?: string
          turma_id: string
          updated_at?: string
          valor_previsto: number
        }
        Update: {
          categoria?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string
          empresa_id?: string
          fin_lancamento_id?: string | null
          id?: string
          observacao?: string | null
          status?: string
          turma_id?: string
          updated_at?: string
          valor_previsto?: number
        }
        Relationships: [
          {
            foreignKeyName: "cur_custos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_custos_fin_lancamento_id_fkey"
            columns: ["fin_lancamento_id"]
            isOneToOne: false
            referencedRelation: "fin_lancamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_custos_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "cur_turmas"
            referencedColumns: ["id"]
          },
        ]
      }
      cur_documentos: {
        Row: {
          aluno_id: string | null
          arquivo_nome: string
          arquivo_path: string
          ativo: boolean
          created_at: string
          created_by: string | null
          curso_id: string | null
          empresa_id: string
          id: string
          mime: string | null
          tamanho: number | null
          tipo: string
          titulo: string
          turma_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aluno_id?: string | null
          arquivo_nome: string
          arquivo_path: string
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          curso_id?: string | null
          empresa_id: string
          id?: string
          mime?: string | null
          tamanho?: number | null
          tipo?: string
          titulo: string
          turma_id?: string | null
          updated_at?: string
        }
        Update: {
          aluno_id?: string | null
          arquivo_nome?: string
          arquivo_path?: string
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          curso_id?: string | null
          empresa_id?: string
          id?: string
          mime?: string | null
          tamanho?: number | null
          tipo?: string
          titulo?: string
          turma_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cur_documentos_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "cur_alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_documentos_curso_id_fkey"
            columns: ["curso_id"]
            isOneToOne: false
            referencedRelation: "cur_cursos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_documentos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_documentos_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "cur_turmas"
            referencedColumns: ["id"]
          },
        ]
      }
      cur_frequencias: {
        Row: {
          aula_id: string
          created_at: string
          created_by: string | null
          empresa_id: string
          id: string
          justificativa: string | null
          matricula_id: string
          presente: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aula_id: string
          created_at?: string
          created_by?: string | null
          empresa_id: string
          id?: string
          justificativa?: string | null
          matricula_id: string
          presente?: boolean
          updated_at?: string
        }
        Update: {
          aula_id?: string
          created_at?: string
          created_by?: string | null
          empresa_id?: string
          id?: string
          justificativa?: string | null
          matricula_id?: string
          presente?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cur_frequencias_aula_id_fkey"
            columns: ["aula_id"]
            isOneToOne: false
            referencedRelation: "cur_aulas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_frequencias_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_frequencias_matricula_id_fkey"
            columns: ["matricula_id"]
            isOneToOne: false
            referencedRelation: "cur_matriculas"
            referencedColumns: ["id"]
          },
        ]
      }
      cur_instrutores: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          email: string | null
          empresa_id: string
          especialidade: string | null
          funcao: string
          id: string
          nome: string
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          email?: string | null
          empresa_id: string
          especialidade?: string | null
          funcao?: string
          id?: string
          nome: string
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          email?: string | null
          empresa_id?: string
          especialidade?: string | null
          funcao?: string
          id?: string
          nome?: string
          telefone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cur_instrutores_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      cur_matriculas: {
        Row: {
          aluno_id: string
          certificado_emitido_em: string | null
          created_at: string
          created_by: string | null
          data_matricula: string
          empresa_id: string
          id: string
          motivo_saida: string | null
          nota_final: number | null
          observacao: string | null
          parcelas: number
          status: string
          transferida_para: string | null
          turma_id: string
          updated_at: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          aluno_id: string
          certificado_emitido_em?: string | null
          created_at?: string
          created_by?: string | null
          data_matricula?: string
          empresa_id: string
          id?: string
          motivo_saida?: string | null
          nota_final?: number | null
          observacao?: string | null
          parcelas?: number
          status?: string
          transferida_para?: string | null
          turma_id: string
          updated_at?: string
          valor?: number | null
        }
        Update: {
          aluno_id?: string
          certificado_emitido_em?: string | null
          created_at?: string
          created_by?: string | null
          data_matricula?: string
          empresa_id?: string
          id?: string
          motivo_saida?: string | null
          nota_final?: number | null
          observacao?: string | null
          parcelas?: number
          status?: string
          transferida_para?: string | null
          turma_id?: string
          updated_at?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cur_matriculas_aluno_id_fkey"
            columns: ["aluno_id"]
            isOneToOne: false
            referencedRelation: "cur_alunos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_matriculas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_matriculas_transferida_para_fkey"
            columns: ["transferida_para"]
            isOneToOne: false
            referencedRelation: "cur_matriculas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_matriculas_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "cur_turmas"
            referencedColumns: ["id"]
          },
        ]
      }
      cur_modulos: {
        Row: {
          ativo: boolean
          carga_horaria: number | null
          conteudo: string | null
          created_at: string
          created_by: string | null
          curso_id: string
          empresa_id: string
          id: string
          nome: string
          ordem: number
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          carga_horaria?: number | null
          conteudo?: string | null
          created_at?: string
          created_by?: string | null
          curso_id: string
          empresa_id: string
          id?: string
          nome: string
          ordem?: number
          tipo?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          carga_horaria?: number | null
          conteudo?: string | null
          created_at?: string
          created_by?: string | null
          curso_id?: string
          empresa_id?: string
          id?: string
          nome?: string
          ordem?: number
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cur_modulos_curso_id_fkey"
            columns: ["curso_id"]
            isOneToOne: false
            referencedRelation: "cur_cursos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_modulos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      cur_notas: {
        Row: {
          avaliacao_id: string
          created_at: string
          created_by: string | null
          empresa_id: string
          id: string
          matricula_id: string
          nota: number
          observacao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avaliacao_id: string
          created_at?: string
          created_by?: string | null
          empresa_id: string
          id?: string
          matricula_id: string
          nota: number
          observacao?: string | null
          updated_at?: string
        }
        Update: {
          avaliacao_id?: string
          created_at?: string
          created_by?: string | null
          empresa_id?: string
          id?: string
          matricula_id?: string
          nota?: number
          observacao?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cur_notas_avaliacao_id_fkey"
            columns: ["avaliacao_id"]
            isOneToOne: false
            referencedRelation: "cur_avaliacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_notas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_notas_matricula_id_fkey"
            columns: ["matricula_id"]
            isOneToOne: false
            referencedRelation: "cur_matriculas"
            referencedColumns: ["id"]
          },
        ]
      }
      cur_ocorrencias: {
        Row: {
          created_at: string
          created_by: string | null
          demanda_id: string | null
          descricao: string | null
          empresa_id: string
          id: string
          prazo: string | null
          resolvido_em: string | null
          responsavel_id: string | null
          status: string
          tipo: string
          titulo: string
          turma_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          demanda_id?: string | null
          descricao?: string | null
          empresa_id: string
          id?: string
          prazo?: string | null
          resolvido_em?: string | null
          responsavel_id?: string | null
          status?: string
          tipo: string
          titulo: string
          turma_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          demanda_id?: string | null
          descricao?: string | null
          empresa_id?: string
          id?: string
          prazo?: string | null
          resolvido_em?: string | null
          responsavel_id?: string | null
          status?: string
          tipo?: string
          titulo?: string
          turma_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cur_ocorrencias_demanda_id_fkey"
            columns: ["demanda_id"]
            isOneToOne: false
            referencedRelation: "corp_demandas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_ocorrencias_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_ocorrencias_turma_id_fkey"
            columns: ["turma_id"]
            isOneToOne: false
            referencedRelation: "cur_turmas"
            referencedColumns: ["id"]
          },
        ]
      }
      cur_precos: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          curso_id: string
          descricao: string
          empresa_id: string
          id: string
          parcelas_max: number
          updated_at: string
          valor: number
          vigencia_fim: string | null
          vigencia_inicio: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          curso_id: string
          descricao: string
          empresa_id: string
          id?: string
          parcelas_max?: number
          updated_at?: string
          valor: number
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          curso_id?: string
          descricao?: string
          empresa_id?: string
          id?: string
          parcelas_max?: number
          updated_at?: string
          valor?: number
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cur_precos_curso_id_fkey"
            columns: ["curso_id"]
            isOneToOne: false
            referencedRelation: "cur_cursos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_precos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      cur_turmas: {
        Row: {
          centro_custo_id: string | null
          checklist: NonNullable<Json>
          codigo: string
          created_at: string
          created_by: string | null
          curso_id: string
          data_fim: string | null
          data_inicio: string | null
          empresa_id: string
          horario: string | null
          id: string
          instrutor_id: string | null
          local: string | null
          materiais: string | null
          monitor_id: string | null
          observacao: string | null
          responsavel_admin_id: string | null
          status: string
          updated_at: string
          vagas: number | null
        }
        ComputedFields: never
        Insert: {
          centro_custo_id?: string | null
          checklist?: NonNullable<Json>
          codigo: string
          created_at?: string
          created_by?: string | null
          curso_id: string
          data_fim?: string | null
          data_inicio?: string | null
          empresa_id: string
          horario?: string | null
          id?: string
          instrutor_id?: string | null
          local?: string | null
          materiais?: string | null
          monitor_id?: string | null
          observacao?: string | null
          responsavel_admin_id?: string | null
          status?: string
          updated_at?: string
          vagas?: number | null
        }
        Update: {
          centro_custo_id?: string | null
          checklist?: NonNullable<Json>
          codigo?: string
          created_at?: string
          created_by?: string | null
          curso_id?: string
          data_fim?: string | null
          data_inicio?: string | null
          empresa_id?: string
          horario?: string | null
          id?: string
          instrutor_id?: string | null
          local?: string | null
          materiais?: string | null
          monitor_id?: string | null
          observacao?: string | null
          responsavel_admin_id?: string | null
          status?: string
          updated_at?: string
          vagas?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cur_turmas_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "fin_centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_turmas_curso_id_fkey"
            columns: ["curso_id"]
            isOneToOne: false
            referencedRelation: "cur_cursos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_turmas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_turmas_instrutor_id_fkey"
            columns: ["instrutor_id"]
            isOneToOne: false
            referencedRelation: "cur_instrutores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cur_turmas_monitor_id_fkey"
            columns: ["monitor_id"]
            isOneToOne: false
            referencedRelation: "cur_instrutores"
            referencedColumns: ["id"]
          },
        ]
      }
      documento_anexos: {
        Row: {
          arquivo_url: string
          created_at: string
          created_by: string | null
          descricao: string | null
          documento_id: string
          id: string
          mime: string | null
          nome: string
          tamanho: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquivo_url: string
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          documento_id: string
          id?: string
          mime?: string | null
          nome: string
          tamanho?: number | null
          updated_at?: string
        }
        Update: {
          arquivo_url?: string
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          documento_id?: string
          id?: string
          mime?: string | null
          nome?: string
          tamanho?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "documento_anexos_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
        ]
      }
      documento_leituras: {
        Row: {
          created_at: string
          documento_id: string
          id: string
          lido_em: string
          user_id: string
          versao: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          documento_id: string
          id?: string
          lido_em?: string
          user_id: string
          versao: string
        }
        Update: {
          created_at?: string
          documento_id?: string
          id?: string
          lido_em?: string
          user_id?: string
          versao?: string
        }
        Relationships: [
          {
            foreignKeyName: "documento_leituras_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
        ]
      }
      documento_versoes: {
        Row: {
          alteracoes: string | null
          arquivo_url: string
          assinado_em: string | null
          assinado_por: string | null
          created_at: string
          documento_id: string
          hash_assinatura: string | null
          id: string
          motivo: string | null
          publicado_em: string
          publicado_por: string | null
          versao: string
        }
        ComputedFields: never
        Insert: {
          alteracoes?: string | null
          arquivo_url: string
          assinado_em?: string | null
          assinado_por?: string | null
          created_at?: string
          documento_id: string
          hash_assinatura?: string | null
          id?: string
          motivo?: string | null
          publicado_em?: string
          publicado_por?: string | null
          versao: string
        }
        Update: {
          alteracoes?: string | null
          arquivo_url?: string
          assinado_em?: string | null
          assinado_por?: string | null
          created_at?: string
          documento_id?: string
          hash_assinatura?: string | null
          id?: string
          motivo?: string | null
          publicado_em?: string
          publicado_por?: string | null
          versao?: string
        }
        Relationships: [
          {
            foreignKeyName: "documento_versoes_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos_ged: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          arquivo_url: string | null
          ativo: boolean
          categoria: string
          codigo: string | null
          codigo_interno: string | null
          created_at: string
          created_by: string | null
          dados: NonNullable<Json>
          data_emissao: string | null
          data_publicacao: string | null
          data_revisao: string | null
          data_validade: string | null
          descricao: string | null
          equipamento_id: string | null
          exige_leitura: boolean
          fornecedor_id: string | null
          id: string
          numero_documento: string | null
          orgao_emissor: string | null
          paciente_id: string | null
          proxima_revisao: string | null
          responsavel: string | null
          setor: string | null
          situacao: string
          subcategoria: string | null
          tags: string[] | null
          tipo: Database["public"]["Enums"]["documento_ged_tipo"]
          tipo_form: string
          titulo: string
          updated_at: string
          updated_by: string | null
          versao_atual: string | null
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          arquivo_url?: string | null
          ativo?: boolean
          categoria?: string
          codigo?: string | null
          codigo_interno?: string | null
          created_at?: string
          created_by?: string | null
          dados?: NonNullable<Json>
          data_emissao?: string | null
          data_publicacao?: string | null
          data_revisao?: string | null
          data_validade?: string | null
          descricao?: string | null
          equipamento_id?: string | null
          exige_leitura?: boolean
          fornecedor_id?: string | null
          id?: string
          numero_documento?: string | null
          orgao_emissor?: string | null
          paciente_id?: string | null
          proxima_revisao?: string | null
          responsavel?: string | null
          setor?: string | null
          situacao?: string
          subcategoria?: string | null
          tags?: string[] | null
          tipo?: Database["public"]["Enums"]["documento_ged_tipo"]
          tipo_form?: string
          titulo: string
          updated_at?: string
          updated_by?: string | null
          versao_atual?: string | null
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          arquivo_url?: string | null
          ativo?: boolean
          categoria?: string
          codigo?: string | null
          codigo_interno?: string | null
          created_at?: string
          created_by?: string | null
          dados?: NonNullable<Json>
          data_emissao?: string | null
          data_publicacao?: string | null
          data_revisao?: string | null
          data_validade?: string | null
          descricao?: string | null
          equipamento_id?: string | null
          exige_leitura?: boolean
          fornecedor_id?: string | null
          id?: string
          numero_documento?: string | null
          orgao_emissor?: string | null
          paciente_id?: string | null
          proxima_revisao?: string | null
          responsavel?: string | null
          setor?: string | null
          situacao?: string
          subcategoria?: string | null
          tags?: string[] | null
          tipo?: Database["public"]["Enums"]["documento_ged_tipo"]
          tipo_form?: string
          titulo?: string
          updated_at?: string
          updated_by?: string | null
          versao_atual?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documentos_ged_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_ged_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "documentos_ged_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "documentos_ged_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_ged_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          created_at: string
          equipment_id: string
          file_url: string
          id: string
          name: string
          size_bytes: number | null
          type: string | null
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          equipment_id: string
          file_url: string
          id?: string
          name: string
          size_bytes?: number | null
          type?: string | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          equipment_id?: string
          file_url?: string
          id?: string
          name?: string
          size_bytes?: number | null
          type?: string | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "documents_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
        ]
      }
      entrega_regras_fundamento: {
        Row: {
          ativo: boolean
          categoria: string | null
          created_at: string
          created_by: string | null
          exige_dispensacao: boolean
          exige_pad: boolean
          exige_prescricao: boolean
          exige_solicitacao: boolean
          id: string
          observacoes: string | null
          permite_excecao: boolean
          tipo_recurso: Database["public"]["Enums"]["pad_recurso_tipo"]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: string | null
          created_at?: string
          created_by?: string | null
          exige_dispensacao?: boolean
          exige_pad?: boolean
          exige_prescricao?: boolean
          exige_solicitacao?: boolean
          id?: string
          observacoes?: string | null
          permite_excecao?: boolean
          tipo_recurso: Database["public"]["Enums"]["pad_recurso_tipo"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          categoria?: string | null
          created_at?: string
          created_by?: string | null
          exige_dispensacao?: boolean
          exige_pad?: boolean
          exige_prescricao?: boolean
          exige_solicitacao?: boolean
          id?: string
          observacoes?: string | null
          permite_excecao?: boolean
          tipo_recurso?: Database["public"]["Enums"]["pad_recurso_tipo"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      equipamento_categoria_regras: {
        Row: {
          categoria: string
          categoria_critica: boolean
          created_at: string
          created_by: string | null
          exige_instalacao: boolean
          exige_orientacao: boolean
          id: string
          observacoes: string | null
          teste_apos_manutencao: boolean
          teste_apos_transporte: boolean
          teste_na_instalacao: boolean
          teste_na_troca_paciente: boolean
          updated_at: string
          updated_by: string | null
          validade_teste_dias: number | null
        }
        ComputedFields: never
        Insert: {
          categoria: string
          categoria_critica?: boolean
          created_at?: string
          created_by?: string | null
          exige_instalacao?: boolean
          exige_orientacao?: boolean
          id?: string
          observacoes?: string | null
          teste_apos_manutencao?: boolean
          teste_apos_transporte?: boolean
          teste_na_instalacao?: boolean
          teste_na_troca_paciente?: boolean
          updated_at?: string
          updated_by?: string | null
          validade_teste_dias?: number | null
        }
        Update: {
          categoria?: string
          categoria_critica?: boolean
          created_at?: string
          created_by?: string | null
          exige_instalacao?: boolean
          exige_orientacao?: boolean
          id?: string
          observacoes?: string | null
          teste_apos_manutencao?: boolean
          teste_apos_transporte?: boolean
          teste_na_instalacao?: boolean
          teste_na_troca_paciente?: boolean
          updated_at?: string
          updated_by?: string | null
          validade_teste_dias?: number | null
        }
        Relationships: []
      }
      equipamento_instalacoes: {
        Row: {
          acessorios: NonNullable<Json>
          assinatura_path: string | null
          condicoes_ambiente: NonNullable<Json>
          conforme_manual: boolean | null
          created_at: string
          created_by: string | null
          equipamento_id: string
          fotos: string[]
          id: string
          liberado_em: string | null
          liberado_para_uso: boolean
          liberado_por: string | null
          local_instalacao: string | null
          movimentacao_id: string | null
          observacoes: string | null
          paciente_id: string | null
          pendencias: string | null
          resultado: string | null
          tecnico_id: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          acessorios?: NonNullable<Json>
          assinatura_path?: string | null
          condicoes_ambiente?: NonNullable<Json>
          conforme_manual?: boolean | null
          created_at?: string
          created_by?: string | null
          equipamento_id: string
          fotos?: string[]
          id?: string
          liberado_em?: string | null
          liberado_para_uso?: boolean
          liberado_por?: string | null
          local_instalacao?: string | null
          movimentacao_id?: string | null
          observacoes?: string | null
          paciente_id?: string | null
          pendencias?: string | null
          resultado?: string | null
          tecnico_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          acessorios?: NonNullable<Json>
          assinatura_path?: string | null
          condicoes_ambiente?: NonNullable<Json>
          conforme_manual?: boolean | null
          created_at?: string
          created_by?: string | null
          equipamento_id?: string
          fotos?: string[]
          id?: string
          liberado_em?: string | null
          liberado_para_uso?: boolean
          liberado_por?: string | null
          local_instalacao?: string | null
          movimentacao_id?: string | null
          observacoes?: string | null
          paciente_id?: string | null
          pendencias?: string | null
          resultado?: string | null
          tecnico_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "equipamento_instalacoes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipamento_instalacoes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "equipamento_instalacoes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "equipamento_instalacoes_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipamento_instalacoes_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: false
            referencedRelation: "vw_movimentacoes_pendencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipamento_instalacoes_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      equipamento_paciente: {
        Row: {
          assinado_por: string | null
          assinatura_url: string | null
          ativo: boolean
          checklist_devolucao: Json | null
          checklist_entrega: Json | null
          created_at: string
          data_entrega: string
          data_retirada: string | null
          equipamento_id: string
          id: string
          observacoes: string | null
          paciente_id: string
          responsavel_entrega: string | null
          responsavel_retirada: string | null
          termo_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assinado_por?: string | null
          assinatura_url?: string | null
          ativo?: boolean
          checklist_devolucao?: Json | null
          checklist_entrega?: Json | null
          created_at?: string
          data_entrega: string
          data_retirada?: string | null
          equipamento_id: string
          id?: string
          observacoes?: string | null
          paciente_id: string
          responsavel_entrega?: string | null
          responsavel_retirada?: string | null
          termo_url?: string | null
          updated_at?: string
        }
        Update: {
          assinado_por?: string | null
          assinatura_url?: string | null
          ativo?: boolean
          checklist_devolucao?: Json | null
          checklist_entrega?: Json | null
          created_at?: string
          data_entrega?: string
          data_retirada?: string | null
          equipamento_id?: string
          id?: string
          observacoes?: string | null
          paciente_id?: string
          responsavel_entrega?: string | null
          responsavel_retirada?: string | null
          termo_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "equipamento_paciente_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipamento_paciente_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "equipamento_paciente_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "equipamento_paciente_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      equipamento_testes: {
        Row: {
          assinatura_url: string | null
          calibration_id: string | null
          checklist: NonNullable<Json>
          created_at: string
          created_by: string | null
          data_hora: string
          deleted_at: string | null
          documento_url: string | null
          equipamento_id: string
          fotos: NonNullable<Json>
          id: string
          itens_verificados: NonNullable<Json>
          maintenance_id: string | null
          momento: Database["public"]["Enums"]["equipamento_teste_momento"]
          movimentacao_id: string | null
          numero_serie: string | null
          obrigatorio_liberacao: boolean
          observacoes: string | null
          patrimonio: string | null
          responsavel_id: string | null
          responsavel_nome: string | null
          resultado: Database["public"]["Enums"]["equipamento_teste_resultado"]
          tipo: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          assinatura_url?: string | null
          calibration_id?: string | null
          checklist?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          data_hora?: string
          deleted_at?: string | null
          documento_url?: string | null
          equipamento_id: string
          fotos?: NonNullable<Json>
          id?: string
          itens_verificados?: NonNullable<Json>
          maintenance_id?: string | null
          momento: Database["public"]["Enums"]["equipamento_teste_momento"]
          movimentacao_id?: string | null
          numero_serie?: string | null
          obrigatorio_liberacao?: boolean
          observacoes?: string | null
          patrimonio?: string | null
          responsavel_id?: string | null
          responsavel_nome?: string | null
          resultado?: Database["public"]["Enums"]["equipamento_teste_resultado"]
          tipo?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          assinatura_url?: string | null
          calibration_id?: string | null
          checklist?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          data_hora?: string
          deleted_at?: string | null
          documento_url?: string | null
          equipamento_id?: string
          fotos?: NonNullable<Json>
          id?: string
          itens_verificados?: NonNullable<Json>
          maintenance_id?: string | null
          momento?: Database["public"]["Enums"]["equipamento_teste_momento"]
          movimentacao_id?: string | null
          numero_serie?: string | null
          obrigatorio_liberacao?: boolean
          observacoes?: string | null
          patrimonio?: string | null
          responsavel_id?: string | null
          responsavel_nome?: string | null
          resultado?: Database["public"]["Enums"]["equipamento_teste_resultado"]
          tipo?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "equipamento_testes_calibration_id_fkey"
            columns: ["calibration_id"]
            isOneToOne: false
            referencedRelation: "calibrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipamento_testes_calibration_id_fkey"
            columns: ["calibration_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["calibration_id"]
          },
          {
            foreignKeyName: "equipamento_testes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipamento_testes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "equipamento_testes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "equipamento_testes_maintenance_id_fkey"
            columns: ["maintenance_id"]
            isOneToOne: false
            referencedRelation: "maintenances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipamento_testes_maintenance_id_fkey"
            columns: ["maintenance_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["maintenance_id"]
          },
          {
            foreignKeyName: "equipamento_testes_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipamento_testes_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: false
            referencedRelation: "vw_movimentacoes_pendencias"
            referencedColumns: ["id"]
          },
        ]
      }
      equipamentos: {
        Row: {
          ano_fabricacao: number | null
          categoria: string
          categoria_exige_teste_liberacao: boolean
          codigo: string | null
          codigo_barras: string | null
          codigo_interno: string | null
          codigo_legado: string | null
          created_at: string
          created_by: string | null
          data_aquisicao: string | null
          data_emissao_registro: string | null
          data_proxima_calibracao: string | null
          data_ultima_calibracao: string | null
          data_validade_registro: string | null
          doc_registro_url: string | null
          empresa_calibracao: string | null
          empresa_manutencao: string | null
          estado_atual: Database["public"]["Enums"]["equipamento_estado"]
          estado_conservacao: string | null
          fabricante: string | null
          foto_url: string | null
          id: string
          isento_justificativa: string | null
          isento_registro: boolean
          localizacao: string | null
          localizacao_atual_fornecedor: string | null
          localizacao_atual_label: string | null
          localizacao_atual_paciente: string | null
          lote: string | null
          marca: string | null
          modelo: string | null
          necessita_calibracao: boolean
          nome: string
          numero_certificado: string | null
          numero_serie: string | null
          observacoes: string | null
          orgao_regulador: string | null
          origem_recurso: Database["public"]["Enums"]["origem_recurso"] | null
          paciente_vinculado: string | null
          patrimonio: string | null
          potencia: string | null
          proxima_manutencao: string | null
          qr_token: string
          registro_anvisa: string | null
          responsavel_equipamento: string | null
          setor_ou_paciente: string | null
          setor_responsavel: string | null
          situacao_registro:
            | Database["public"]["Enums"]["registro_sanitario_situacao"]
            | null
          status: string
          subcategoria: string | null
          tensao: string | null
          tipo_manutencao: string | null
          ultima_manutencao: string | null
          ultima_movimentacao_em: string | null
          ultima_movimentacao_id: string | null
          unidade: string | null
          updated_at: string
          updated_by: string | null
          valor_aquisicao: number | null
          valor_manutencao: number | null
          vida_util_anos: number | null
        }
        ComputedFields: never
        Insert: {
          ano_fabricacao?: number | null
          categoria: string
          categoria_exige_teste_liberacao?: boolean
          codigo?: string | null
          codigo_barras?: string | null
          codigo_interno?: string | null
          codigo_legado?: string | null
          created_at?: string
          created_by?: string | null
          data_aquisicao?: string | null
          data_emissao_registro?: string | null
          data_proxima_calibracao?: string | null
          data_ultima_calibracao?: string | null
          data_validade_registro?: string | null
          doc_registro_url?: string | null
          empresa_calibracao?: string | null
          empresa_manutencao?: string | null
          estado_atual?: Database["public"]["Enums"]["equipamento_estado"]
          estado_conservacao?: string | null
          fabricante?: string | null
          foto_url?: string | null
          id?: string
          isento_justificativa?: string | null
          isento_registro?: boolean
          localizacao?: string | null
          localizacao_atual_fornecedor?: string | null
          localizacao_atual_label?: string | null
          localizacao_atual_paciente?: string | null
          lote?: string | null
          marca?: string | null
          modelo?: string | null
          necessita_calibracao?: boolean
          nome: string
          numero_certificado?: string | null
          numero_serie?: string | null
          observacoes?: string | null
          orgao_regulador?: string | null
          origem_recurso?: Database["public"]["Enums"]["origem_recurso"] | null
          paciente_vinculado?: string | null
          patrimonio?: string | null
          potencia?: string | null
          proxima_manutencao?: string | null
          qr_token?: string
          registro_anvisa?: string | null
          responsavel_equipamento?: string | null
          setor_ou_paciente?: string | null
          setor_responsavel?: string | null
          situacao_registro?:
            | Database["public"]["Enums"]["registro_sanitario_situacao"]
            | null
          status?: string
          subcategoria?: string | null
          tensao?: string | null
          tipo_manutencao?: string | null
          ultima_manutencao?: string | null
          ultima_movimentacao_em?: string | null
          ultima_movimentacao_id?: string | null
          unidade?: string | null
          updated_at?: string
          updated_by?: string | null
          valor_aquisicao?: number | null
          valor_manutencao?: number | null
          vida_util_anos?: number | null
        }
        Update: {
          ano_fabricacao?: number | null
          categoria?: string
          categoria_exige_teste_liberacao?: boolean
          codigo?: string | null
          codigo_barras?: string | null
          codigo_interno?: string | null
          codigo_legado?: string | null
          created_at?: string
          created_by?: string | null
          data_aquisicao?: string | null
          data_emissao_registro?: string | null
          data_proxima_calibracao?: string | null
          data_ultima_calibracao?: string | null
          data_validade_registro?: string | null
          doc_registro_url?: string | null
          empresa_calibracao?: string | null
          empresa_manutencao?: string | null
          estado_atual?: Database["public"]["Enums"]["equipamento_estado"]
          estado_conservacao?: string | null
          fabricante?: string | null
          foto_url?: string | null
          id?: string
          isento_justificativa?: string | null
          isento_registro?: boolean
          localizacao?: string | null
          localizacao_atual_fornecedor?: string | null
          localizacao_atual_label?: string | null
          localizacao_atual_paciente?: string | null
          lote?: string | null
          marca?: string | null
          modelo?: string | null
          necessita_calibracao?: boolean
          nome?: string
          numero_certificado?: string | null
          numero_serie?: string | null
          observacoes?: string | null
          orgao_regulador?: string | null
          origem_recurso?: Database["public"]["Enums"]["origem_recurso"] | null
          paciente_vinculado?: string | null
          patrimonio?: string | null
          potencia?: string | null
          proxima_manutencao?: string | null
          qr_token?: string
          registro_anvisa?: string | null
          responsavel_equipamento?: string | null
          setor_ou_paciente?: string | null
          setor_responsavel?: string | null
          situacao_registro?:
            | Database["public"]["Enums"]["registro_sanitario_situacao"]
            | null
          status?: string
          subcategoria?: string | null
          tensao?: string | null
          tipo_manutencao?: string | null
          ultima_manutencao?: string | null
          ultima_movimentacao_em?: string | null
          ultima_movimentacao_id?: string | null
          unidade?: string | null
          updated_at?: string
          updated_by?: string | null
          valor_aquisicao?: number | null
          valor_manutencao?: number | null
          vida_util_anos?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "equipamentos_localizacao_atual_fornecedor_fkey"
            columns: ["localizacao_atual_fornecedor"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipamentos_localizacao_atual_paciente_fkey"
            columns: ["localizacao_atual_paciente"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipamentos_ultima_movimentacao_id_fkey"
            columns: ["ultima_movimentacao_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipamentos_ultima_movimentacao_id_fkey"
            columns: ["ultima_movimentacao_id"]
            isOneToOne: false
            referencedRelation: "vw_movimentacoes_pendencias"
            referencedColumns: ["id"]
          },
        ]
      }
      equipamentos_ativos: {
        Row: {
          created_at: string
          created_by: string | null
          equipamento_id: string
          fornecedor_id: string | null
          id: string
          localizacao: string | null
          numero_serie: string | null
          observacoes: string | null
          paciente_id: string | null
          patrimonio: string
          status: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          equipamento_id: string
          fornecedor_id?: string | null
          id?: string
          localizacao?: string | null
          numero_serie?: string | null
          observacoes?: string | null
          paciente_id?: string | null
          patrimonio: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          equipamento_id?: string
          fornecedor_id?: string | null
          id?: string
          localizacao?: string | null
          numero_serie?: string | null
          observacoes?: string | null
          paciente_id?: string | null
          patrimonio?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "equipamentos_ativos_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipamentos_ativos_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "equipamentos_ativos_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "equipamentos_ativos_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipamentos_ativos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      excecoes_regulatorias: {
        Row: {
          aprovado_em: string | null
          aprovador_id: string | null
          created_at: string
          entidade_id: string
          entidade_tipo: string
          evidencia_ged_id: string | null
          id: string
          item_id: string | null
          lote_id: string | null
          motivo_estruturado: Database["public"]["Enums"]["motivo_excecao"]
          motivo_texto: string
          paciente_id: string | null
          prazo_regularizacao: string | null
          regra_descricao: string | null
          regularizacao_texto: string | null
          regularizado_em: string | null
          regularizado_por: string | null
          solicitante_id: string
          status: string
          tipo_regra: Database["public"]["Enums"]["regra_excecao_tipo"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovador_id?: string | null
          created_at?: string
          entidade_id: string
          entidade_tipo: string
          evidencia_ged_id?: string | null
          id?: string
          item_id?: string | null
          lote_id?: string | null
          motivo_estruturado: Database["public"]["Enums"]["motivo_excecao"]
          motivo_texto: string
          paciente_id?: string | null
          prazo_regularizacao?: string | null
          regra_descricao?: string | null
          regularizacao_texto?: string | null
          regularizado_em?: string | null
          regularizado_por?: string | null
          solicitante_id: string
          status?: string
          tipo_regra: Database["public"]["Enums"]["regra_excecao_tipo"]
          updated_at?: string
        }
        Update: {
          aprovado_em?: string | null
          aprovador_id?: string | null
          created_at?: string
          entidade_id?: string
          entidade_tipo?: string
          evidencia_ged_id?: string | null
          id?: string
          item_id?: string | null
          lote_id?: string | null
          motivo_estruturado?: Database["public"]["Enums"]["motivo_excecao"]
          motivo_texto?: string
          paciente_id?: string | null
          prazo_regularizacao?: string | null
          regra_descricao?: string | null
          regularizacao_texto?: string | null
          regularizado_em?: string | null
          regularizado_por?: string | null
          solicitante_id?: string
          status?: string
          tipo_regra?: Database["public"]["Enums"]["regra_excecao_tipo"]
          updated_at?: string
        }
        Relationships: []
      }
      farmacia_classes_controle: {
        Row: {
          ativo: boolean
          codigo: string
          created_at: string
          descricao: string
          exige_documento_anexado: boolean
          exige_farmaceutico: boolean
          exige_livro: boolean
          exige_prescricao: boolean
          exige_receita_retida: boolean
          exige_segunda_via: boolean
          exige_termo_responsabilidade: boolean
          id: string
          limite_ampolas: number | null
          limite_dias_tratamento: number | null
          limite_quantidade: number | null
          limite_substancias: number | null
          lista_regulatoria: string | null
          norma: string | null
          observacoes: string | null
          permite_dispensacao_parcial: boolean
          permite_uso_continuo: boolean
          tipo_documento: string | null
          updated_at: string
          validade_prescricao_dias: number | null
          validade_uso_continuo_dias: number | null
          validado_em: string | null
          validado_por: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo: string
          created_at?: string
          descricao: string
          exige_documento_anexado?: boolean
          exige_farmaceutico?: boolean
          exige_livro?: boolean
          exige_prescricao?: boolean
          exige_receita_retida?: boolean
          exige_segunda_via?: boolean
          exige_termo_responsabilidade?: boolean
          id?: string
          limite_ampolas?: number | null
          limite_dias_tratamento?: number | null
          limite_quantidade?: number | null
          limite_substancias?: number | null
          lista_regulatoria?: string | null
          norma?: string | null
          observacoes?: string | null
          permite_dispensacao_parcial?: boolean
          permite_uso_continuo?: boolean
          tipo_documento?: string | null
          updated_at?: string
          validade_prescricao_dias?: number | null
          validade_uso_continuo_dias?: number | null
          validado_em?: string | null
          validado_por?: string | null
        }
        Update: {
          ativo?: boolean
          codigo?: string
          created_at?: string
          descricao?: string
          exige_documento_anexado?: boolean
          exige_farmaceutico?: boolean
          exige_livro?: boolean
          exige_prescricao?: boolean
          exige_receita_retida?: boolean
          exige_segunda_via?: boolean
          exige_termo_responsabilidade?: boolean
          id?: string
          limite_ampolas?: number | null
          limite_dias_tratamento?: number | null
          limite_quantidade?: number | null
          limite_substancias?: number | null
          lista_regulatoria?: string | null
          norma?: string | null
          observacoes?: string | null
          permite_dispensacao_parcial?: boolean
          permite_uso_continuo?: boolean
          tipo_documento?: string | null
          updated_at?: string
          validade_prescricao_dias?: number | null
          validade_uso_continuo_dias?: number | null
          validado_em?: string | null
          validado_por?: string | null
        }
        Relationships: []
      }
      farmacia_controlados_livro: {
        Row: {
          classe_controle_id: string | null
          created_at: string
          created_by: string | null
          farmaceutico_responsavel_id: string | null
          id: string
          item_id: string
          lote_id: string | null
          movimentacao_id: string
          observacoes: string | null
          paciente_id: string | null
          prescricao_id: string | null
          quantidade: number
          receita_documento_ged_id: string | null
          saldo_apos: number | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          classe_controle_id?: string | null
          created_at?: string
          created_by?: string | null
          farmaceutico_responsavel_id?: string | null
          id?: string
          item_id: string
          lote_id?: string | null
          movimentacao_id: string
          observacoes?: string | null
          paciente_id?: string | null
          prescricao_id?: string | null
          quantidade: number
          receita_documento_ged_id?: string | null
          saldo_apos?: number | null
          tipo: string
        }
        Update: {
          classe_controle_id?: string | null
          created_at?: string
          created_by?: string | null
          farmaceutico_responsavel_id?: string | null
          id?: string
          item_id?: string
          lote_id?: string | null
          movimentacao_id?: string
          observacoes?: string | null
          paciente_id?: string | null
          prescricao_id?: string | null
          quantidade?: number
          receita_documento_ged_id?: string | null
          saldo_apos?: number | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "farmacia_controlados_livro_classe_controle_id_fkey"
            columns: ["classe_controle_id"]
            isOneToOne: false
            referencedRelation: "farmacia_classes_controle"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_controlados_livro_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_controlados_livro_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_controlados_livro_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_controlados_livro_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "farmacia_controlados_livro_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "farmacia_controlados_livro_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "farmacia_controlados_livro_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_controlados_livro_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "farmacia_controlados_livro_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "farmacia_controlados_livro_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "farmacia_controlados_livro_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_controlados_livro_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_controlados_livro_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: true
            referencedRelation: "inv_movimentacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      farmacia_receitas: {
        Row: {
          apresentacao: string | null
          assinatura_digital: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          codigo_validacao: string | null
          conferido_em: string | null
          conferido_por: string | null
          conselho: string | null
          controle_regulatorio: string
          created_at: string
          created_by: string | null
          data_emissao: string
          data_retencao: string | null
          data_validade: string
          dias_tratamento: number | null
          divergencia_em: string | null
          divergencia_motivo: string | null
          divergencia_por: string | null
          documento_ged_id: string | null
          dose: number | null
          dose_unidade: string | null
          frequencia: string | null
          id: string
          item_id: string
          justificativa_clinica: string | null
          lista_regulatoria: string | null
          norma: string | null
          numero_conselho: string | null
          numero_notificacao: string | null
          numero_receita: string | null
          observacao: string | null
          paciente_id: string
          prescritor: string
          quantidade_prescrita: number
          quantidade_vias: number
          retido_por: string | null
          serie: string | null
          status: string
          substituicao_motivo: string | null
          substituida_em: string | null
          substituida_por_id: string | null
          termo_responsabilidade_anexado: boolean
          tipo_receita: string | null
          uf_conselho: string | null
          uf_notificacao: string | null
          unidade: string | null
          updated_at: string
          updated_by: string | null
          uso_continuo: boolean
          validada_em: string | null
          validada_por: string | null
          via: string | null
          via_retida: boolean
        }
        ComputedFields: never
        Insert: {
          apresentacao?: string | null
          assinatura_digital?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          codigo_validacao?: string | null
          conferido_em?: string | null
          conferido_por?: string | null
          conselho?: string | null
          controle_regulatorio: string
          created_at?: string
          created_by?: string | null
          data_emissao: string
          data_retencao?: string | null
          data_validade: string
          dias_tratamento?: number | null
          divergencia_em?: string | null
          divergencia_motivo?: string | null
          divergencia_por?: string | null
          documento_ged_id?: string | null
          dose?: number | null
          dose_unidade?: string | null
          frequencia?: string | null
          id?: string
          item_id: string
          justificativa_clinica?: string | null
          lista_regulatoria?: string | null
          norma?: string | null
          numero_conselho?: string | null
          numero_notificacao?: string | null
          numero_receita?: string | null
          observacao?: string | null
          paciente_id: string
          prescritor: string
          quantidade_prescrita: number
          quantidade_vias?: number
          retido_por?: string | null
          serie?: string | null
          status?: string
          substituicao_motivo?: string | null
          substituida_em?: string | null
          substituida_por_id?: string | null
          termo_responsabilidade_anexado?: boolean
          tipo_receita?: string | null
          uf_conselho?: string | null
          uf_notificacao?: string | null
          unidade?: string | null
          updated_at?: string
          updated_by?: string | null
          uso_continuo?: boolean
          validada_em?: string | null
          validada_por?: string | null
          via?: string | null
          via_retida?: boolean
        }
        Update: {
          apresentacao?: string | null
          assinatura_digital?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          codigo_validacao?: string | null
          conferido_em?: string | null
          conferido_por?: string | null
          conselho?: string | null
          controle_regulatorio?: string
          created_at?: string
          created_by?: string | null
          data_emissao?: string
          data_retencao?: string | null
          data_validade?: string
          dias_tratamento?: number | null
          divergencia_em?: string | null
          divergencia_motivo?: string | null
          divergencia_por?: string | null
          documento_ged_id?: string | null
          dose?: number | null
          dose_unidade?: string | null
          frequencia?: string | null
          id?: string
          item_id?: string
          justificativa_clinica?: string | null
          lista_regulatoria?: string | null
          norma?: string | null
          numero_conselho?: string | null
          numero_notificacao?: string | null
          numero_receita?: string | null
          observacao?: string | null
          paciente_id?: string
          prescritor?: string
          quantidade_prescrita?: number
          quantidade_vias?: number
          retido_por?: string | null
          serie?: string | null
          status?: string
          substituicao_motivo?: string | null
          substituida_em?: string | null
          substituida_por_id?: string | null
          termo_responsabilidade_anexado?: boolean
          tipo_receita?: string | null
          uf_conselho?: string | null
          uf_notificacao?: string | null
          unidade?: string | null
          updated_at?: string
          updated_by?: string | null
          uso_continuo?: boolean
          validada_em?: string | null
          validada_por?: string | null
          via?: string | null
          via_retida?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "farmacia_receitas_documento_ged_id_fkey"
            columns: ["documento_ged_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_receitas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_receitas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_receitas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_receitas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "farmacia_receitas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "farmacia_receitas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "farmacia_receitas_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "farmacia_receitas_substituida_por_id_fkey"
            columns: ["substituida_por_id"]
            isOneToOne: false
            referencedRelation: "farmacia_receitas"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_alcadas: {
        Row: {
          aprovador_nivel: Database["public"]["Enums"]["corp_nivel"]
          created_at: string
          created_by: string | null
          descricao: string
          empresa_id: string
          exige_direcao: boolean
          id: string
          updated_at: string
          valor_ate: number | null
        }
        ComputedFields: never
        Insert: {
          aprovador_nivel?: Database["public"]["Enums"]["corp_nivel"]
          created_at?: string
          created_by?: string | null
          descricao: string
          empresa_id: string
          exige_direcao?: boolean
          id?: string
          updated_at?: string
          valor_ate?: number | null
        }
        Update: {
          aprovador_nivel?: Database["public"]["Enums"]["corp_nivel"]
          created_at?: string
          created_by?: string | null
          descricao?: string
          empresa_id?: string
          exige_direcao?: boolean
          id?: string
          updated_at?: string
          valor_ate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fin_alcadas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_baixas: {
        Row: {
          chave_idempotencia: string
          conta_bancaria_id: string
          created_at: string
          created_by: string
          data_pagamento: string
          desconto: number
          empresa_id: string
          estornada_em: string | null
          estornada_por: string | null
          estorno_motivo: string | null
          forma_pagamento: string | null
          id: string
          juros: number
          lancamento_id: string
          observacao: string | null
          status: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          chave_idempotencia: string
          conta_bancaria_id: string
          created_at?: string
          created_by?: string
          data_pagamento: string
          desconto?: number
          empresa_id: string
          estornada_em?: string | null
          estornada_por?: string | null
          estorno_motivo?: string | null
          forma_pagamento?: string | null
          id?: string
          juros?: number
          lancamento_id: string
          observacao?: string | null
          status?: string
          updated_at?: string
          valor: number
        }
        Update: {
          chave_idempotencia?: string
          conta_bancaria_id?: string
          created_at?: string
          created_by?: string
          data_pagamento?: string
          desconto?: number
          empresa_id?: string
          estornada_em?: string | null
          estornada_por?: string | null
          estorno_motivo?: string | null
          forma_pagamento?: string | null
          id?: string
          juros?: number
          lancamento_id?: string
          observacao?: string | null
          status?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "fin_baixas_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "fin_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_baixas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_baixas_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "fin_lancamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_categorias: {
        Row: {
          ativa: boolean
          codigo: string | null
          created_at: string
          created_by: string | null
          empresa_id: string
          grupo_dre: string
          id: string
          natureza_custo: string | null
          nome: string
          parent_id: string | null
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          empresa_id: string
          grupo_dre?: string
          id?: string
          natureza_custo?: string | null
          nome: string
          parent_id?: string | null
          tipo: string
          updated_at?: string
        }
        Update: {
          ativa?: boolean
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          empresa_id?: string
          grupo_dre?: string
          id?: string
          natureza_custo?: string | null
          nome?: string
          parent_id?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fin_categorias_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_categorias_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "fin_categorias"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_centros_custo: {
        Row: {
          ativo: boolean
          codigo: string | null
          created_at: string
          created_by: string | null
          empresa_id: string
          id: string
          nome: string
          responsavel: string | null
          setor: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          empresa_id: string
          id?: string
          nome: string
          responsavel?: string | null
          setor?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          empresa_id?: string
          id?: string
          nome?: string
          responsavel?: string | null
          setor?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fin_centros_custo_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_compra_cotacoes: {
        Row: {
          anexos: NonNullable<Json>
          compra_id: string
          condicoes: string | null
          contraparte_id: string | null
          created_at: string
          created_by: string | null
          empresa_id: string
          fornecedor_nome: string | null
          id: string
          prazo_entrega_dias: number | null
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          compra_id: string
          condicoes?: string | null
          contraparte_id?: string | null
          created_at?: string
          created_by?: string | null
          empresa_id: string
          fornecedor_nome?: string | null
          id?: string
          prazo_entrega_dias?: number | null
          updated_at?: string
          valor: number
        }
        Update: {
          anexos?: NonNullable<Json>
          compra_id?: string
          condicoes?: string | null
          contraparte_id?: string | null
          created_at?: string
          created_by?: string | null
          empresa_id?: string
          fornecedor_nome?: string | null
          id?: string
          prazo_entrega_dias?: number | null
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "fin_compra_cotacoes_compra_id_fkey"
            columns: ["compra_id"]
            isOneToOne: false
            referencedRelation: "fin_compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_compra_cotacoes_contraparte_id_fkey"
            columns: ["contraparte_id"]
            isOneToOne: false
            referencedRelation: "fin_contrapartes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_compra_cotacoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_compras: {
        Row: {
          aprovado_em: string | null
          aprovador_id: string | null
          categoria_id: string | null
          centro_custo_id: string | null
          chave_idempotencia: string | null
          cotacao_vencedora_id: string | null
          created_at: string
          decisao_motivo: string | null
          demanda_id: string | null
          descricao: string | null
          empresa_id: string
          id: string
          solicitante_id: string | null
          status: string
          titulo: string
          updated_at: string
          valor_estimado: number | null
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovador_id?: string | null
          categoria_id?: string | null
          centro_custo_id?: string | null
          chave_idempotencia?: string | null
          cotacao_vencedora_id?: string | null
          created_at?: string
          decisao_motivo?: string | null
          demanda_id?: string | null
          descricao?: string | null
          empresa_id: string
          id?: string
          solicitante_id?: string | null
          status?: string
          titulo: string
          updated_at?: string
          valor_estimado?: number | null
        }
        Update: {
          aprovado_em?: string | null
          aprovador_id?: string | null
          categoria_id?: string | null
          centro_custo_id?: string | null
          chave_idempotencia?: string | null
          cotacao_vencedora_id?: string | null
          created_at?: string
          decisao_motivo?: string | null
          demanda_id?: string | null
          descricao?: string | null
          empresa_id?: string
          id?: string
          solicitante_id?: string | null
          status?: string
          titulo?: string
          updated_at?: string
          valor_estimado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fin_compras_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "fin_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_compras_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "fin_centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_compras_demanda_id_fkey"
            columns: ["demanda_id"]
            isOneToOne: false
            referencedRelation: "corp_demandas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_compras_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_contas_bancarias: {
        Row: {
          agencia: string | null
          ativa: boolean
          banco: string | null
          conta: string | null
          created_at: string
          created_by: string | null
          data_saldo_inicial: string
          empresa_id: string
          id: string
          nome: string
          padrao: boolean
          saldo_inicial: number
          tipo: string
          titular: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agencia?: string | null
          ativa?: boolean
          banco?: string | null
          conta?: string | null
          created_at?: string
          created_by?: string | null
          data_saldo_inicial?: string
          empresa_id: string
          id?: string
          nome: string
          padrao?: boolean
          saldo_inicial?: number
          tipo?: string
          titular?: string | null
          updated_at?: string
        }
        Update: {
          agencia?: string | null
          ativa?: boolean
          banco?: string | null
          conta?: string | null
          created_at?: string
          created_by?: string | null
          data_saldo_inicial?: string
          empresa_id?: string
          id?: string
          nome?: string
          padrao?: boolean
          saldo_inicial?: number
          tipo?: string
          titular?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fin_contas_bancarias_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_contrapartes: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          documento: string | null
          email: string | null
          empresa_id: string
          endereco: string | null
          id: string
          nome: string
          observacao: string | null
          telefone: string | null
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          documento?: string | null
          email?: string | null
          empresa_id: string
          endereco?: string | null
          id?: string
          nome: string
          observacao?: string | null
          telefone?: string | null
          tipo?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          documento?: string | null
          email?: string | null
          empresa_id?: string
          endereco?: string | null
          id?: string
          nome?: string
          observacao?: string | null
          telefone?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fin_contrapartes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_documentos_ia: {
        Row: {
          alertas: NonNullable<Json>
          arquivo_nome: string
          arquivo_path: string
          created_at: string
          created_by: string | null
          empresa_id: string
          erro: string | null
          extracao: Json | null
          id: string
          lancamento_id: string | null
          mime: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alertas?: NonNullable<Json>
          arquivo_nome: string
          arquivo_path: string
          created_at?: string
          created_by?: string | null
          empresa_id: string
          erro?: string | null
          extracao?: Json | null
          id?: string
          lancamento_id?: string | null
          mime?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          alertas?: NonNullable<Json>
          arquivo_nome?: string
          arquivo_path?: string
          created_at?: string
          created_by?: string | null
          empresa_id?: string
          erro?: string | null
          extracao?: Json | null
          id?: string
          lancamento_id?: string | null
          mime?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fin_documentos_ia_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_documentos_ia_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "fin_lancamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_lancamentos: {
        Row: {
          anexos: NonNullable<Json>
          atividade: string | null
          cancelado_motivo: string | null
          categoria_id: string | null
          centro_custo_id: string | null
          conta_bancaria_id: string | null
          contraparte_id: string | null
          contrato: string | null
          created_at: string
          created_by: string | null
          data_competencia: string | null
          data_emissao: string | null
          data_pagamento: string | null
          data_vencimento: string
          desconto: number
          descricao: string
          documento_numero: string | null
          empresa_id: string
          forma_pagamento: string | null
          grupo_id: string | null
          id: string
          juros: number
          observacao: string | null
          origem: string
          origem_id: string | null
          parcela_numero: number
          parcela_total: number
          projeto: string | null
          recorrencia: string
          setor: string | null
          status: string
          tipo: string
          updated_at: string
          valor: number
          valor_pago: number | null
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          atividade?: string | null
          cancelado_motivo?: string | null
          categoria_id?: string | null
          centro_custo_id?: string | null
          conta_bancaria_id?: string | null
          contraparte_id?: string | null
          contrato?: string | null
          created_at?: string
          created_by?: string | null
          data_competencia?: string | null
          data_emissao?: string | null
          data_pagamento?: string | null
          data_vencimento: string
          desconto?: number
          descricao: string
          documento_numero?: string | null
          empresa_id: string
          forma_pagamento?: string | null
          grupo_id?: string | null
          id?: string
          juros?: number
          observacao?: string | null
          origem?: string
          origem_id?: string | null
          parcela_numero?: number
          parcela_total?: number
          projeto?: string | null
          recorrencia?: string
          setor?: string | null
          status?: string
          tipo: string
          updated_at?: string
          valor: number
          valor_pago?: number | null
        }
        Update: {
          anexos?: NonNullable<Json>
          atividade?: string | null
          cancelado_motivo?: string | null
          categoria_id?: string | null
          centro_custo_id?: string | null
          conta_bancaria_id?: string | null
          contraparte_id?: string | null
          contrato?: string | null
          created_at?: string
          created_by?: string | null
          data_competencia?: string | null
          data_emissao?: string | null
          data_pagamento?: string | null
          data_vencimento?: string
          desconto?: number
          descricao?: string
          documento_numero?: string | null
          empresa_id?: string
          forma_pagamento?: string | null
          grupo_id?: string | null
          id?: string
          juros?: number
          observacao?: string | null
          origem?: string
          origem_id?: string | null
          parcela_numero?: number
          parcela_total?: number
          projeto?: string | null
          recorrencia?: string
          setor?: string | null
          status?: string
          tipo?: string
          updated_at?: string
          valor?: number
          valor_pago?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fin_lancamentos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "fin_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_lancamentos_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "fin_centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_lancamentos_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "fin_contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_lancamentos_contraparte_id_fkey"
            columns: ["contraparte_id"]
            isOneToOne: false
            referencedRelation: "fin_contrapartes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_lancamentos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_metas: {
        Row: {
          ano: number
          created_at: string
          created_by: string | null
          empresa_id: string
          id: string
          mes: number
          tipo: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          ano: number
          created_at?: string
          created_by?: string | null
          empresa_id: string
          id?: string
          mes: number
          tipo: string
          updated_at?: string
          valor: number
        }
        Update: {
          ano?: number
          created_at?: string
          created_by?: string | null
          empresa_id?: string
          id?: string
          mes?: number
          tipo?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "fin_metas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_notas_fiscais: {
        Row: {
          anexos: NonNullable<Json>
          chave_acesso: string | null
          contraparte_id: string | null
          created_at: string
          created_by: string | null
          data_emissao: string
          direcao: string
          emitente_documento: string | null
          emitente_nome: string | null
          empresa_id: string
          id: string
          lancamento_id: string | null
          modelo: string
          numero: string | null
          observacao: string | null
          provedor: string | null
          provedor_ref: string | null
          serie: string | null
          status: string
          updated_at: string
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          chave_acesso?: string | null
          contraparte_id?: string | null
          created_at?: string
          created_by?: string | null
          data_emissao: string
          direcao: string
          emitente_documento?: string | null
          emitente_nome?: string | null
          empresa_id: string
          id?: string
          lancamento_id?: string | null
          modelo?: string
          numero?: string | null
          observacao?: string | null
          provedor?: string | null
          provedor_ref?: string | null
          serie?: string | null
          status?: string
          updated_at?: string
          valor_total: number
        }
        Update: {
          anexos?: NonNullable<Json>
          chave_acesso?: string | null
          contraparte_id?: string | null
          created_at?: string
          created_by?: string | null
          data_emissao?: string
          direcao?: string
          emitente_documento?: string | null
          emitente_nome?: string | null
          empresa_id?: string
          id?: string
          lancamento_id?: string | null
          modelo?: string
          numero?: string | null
          observacao?: string | null
          provedor?: string | null
          provedor_ref?: string | null
          serie?: string | null
          status?: string
          updated_at?: string
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "fin_notas_fiscais_contraparte_id_fkey"
            columns: ["contraparte_id"]
            isOneToOne: false
            referencedRelation: "fin_contrapartes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_notas_fiscais_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_notas_fiscais_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "fin_lancamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_orcamentos: {
        Row: {
          ano: number
          categoria_id: string
          centro_custo_id: string | null
          created_at: string
          created_by: string | null
          empresa_id: string
          id: string
          mes: number
          observacao: string | null
          updated_at: string
          valor_previsto: number
        }
        ComputedFields: never
        Insert: {
          ano: number
          categoria_id: string
          centro_custo_id?: string | null
          created_at?: string
          created_by?: string | null
          empresa_id: string
          id?: string
          mes: number
          observacao?: string | null
          updated_at?: string
          valor_previsto?: number
        }
        Update: {
          ano?: number
          categoria_id?: string
          centro_custo_id?: string | null
          created_at?: string
          created_by?: string | null
          empresa_id?: string
          id?: string
          mes?: number
          observacao?: string | null
          updated_at?: string
          valor_previsto?: number
        }
        Relationships: [
          {
            foreignKeyName: "fin_orcamentos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "fin_categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_orcamentos_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "fin_centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_orcamentos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_precos: {
        Row: {
          ativo: boolean
          codigo: string | null
          created_at: string
          created_by: string | null
          custo_direto: number
          custo_indireto_pct: number
          empresa_id: string
          id: string
          margem_pct: number
          nome: string
          preco_venda: number
          taxas_pct: number
          tipo: string
          tributos_pct: number
          unidade: string
          updated_at: string
          versao: number
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          custo_direto?: number
          custo_indireto_pct?: number
          empresa_id: string
          id?: string
          margem_pct?: number
          nome: string
          preco_venda?: number
          taxas_pct?: number
          tipo?: string
          tributos_pct?: number
          unidade?: string
          updated_at?: string
          versao?: number
        }
        Update: {
          ativo?: boolean
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          custo_direto?: number
          custo_indireto_pct?: number
          empresa_id?: string
          id?: string
          margem_pct?: number
          nome?: string
          preco_venda?: number
          taxas_pct?: number
          tipo?: string
          tributos_pct?: number
          unidade?: string
          updated_at?: string
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "fin_precos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      fin_propostas: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          contraparte_id: string | null
          created_at: string
          created_by: string | null
          desconto_pct: number
          empresa_id: string
          id: string
          itens: NonNullable<Json>
          numero: string | null
          observacao: string | null
          parcelas: number
          status: string
          titulo: string
          updated_at: string
          validade: string | null
          valor_total: number
          versao: number
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          contraparte_id?: string | null
          created_at?: string
          created_by?: string | null
          desconto_pct?: number
          empresa_id: string
          id?: string
          itens?: NonNullable<Json>
          numero?: string | null
          observacao?: string | null
          parcelas?: number
          status?: string
          titulo: string
          updated_at?: string
          validade?: string | null
          valor_total?: number
          versao?: number
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          contraparte_id?: string | null
          created_at?: string
          created_by?: string | null
          desconto_pct?: number
          empresa_id?: string
          id?: string
          itens?: NonNullable<Json>
          numero?: string | null
          observacao?: string | null
          parcelas?: number
          status?: string
          titulo?: string
          updated_at?: string
          validade?: string | null
          valor_total?: number
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "fin_propostas_contraparte_id_fkey"
            columns: ["contraparte_id"]
            isOneToOne: false
            referencedRelation: "fin_contrapartes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fin_propostas_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      fornecedores: {
        Row: {
          alvara_numero: string | null
          alvara_validade: string | null
          ativo: boolean
          avaliacao: number | null
          certificado_calibracao_url: string | null
          certificado_calibracao_validade: string | null
          certificado_manutencao_url: string | null
          certificado_manutencao_validade: string | null
          cnpj: string | null
          codigo: string | null
          conselho_profissional: string | null
          contrato_fim: string | null
          contrato_inicio: string | null
          contrato_numero: string | null
          contrato_url: string | null
          contrato_validade: string | null
          created_at: string
          created_by: string | null
          documentos: NonNullable<Json>
          email: string | null
          empresa: string
          endereco: string | null
          escopo_servico: string | null
          id: string
          licenca_sanitaria_numero: string | null
          licenca_sanitaria_validade: string | null
          nome_fantasia: string | null
          observacoes: string | null
          razao_social: string | null
          registro_profissional: string | null
          responsavel: string | null
          responsavel_tecnico: string | null
          servicos: string | null
          servicos_atendidos: NonNullable<Json>
          telefone: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          alvara_numero?: string | null
          alvara_validade?: string | null
          ativo?: boolean
          avaliacao?: number | null
          certificado_calibracao_url?: string | null
          certificado_calibracao_validade?: string | null
          certificado_manutencao_url?: string | null
          certificado_manutencao_validade?: string | null
          cnpj?: string | null
          codigo?: string | null
          conselho_profissional?: string | null
          contrato_fim?: string | null
          contrato_inicio?: string | null
          contrato_numero?: string | null
          contrato_url?: string | null
          contrato_validade?: string | null
          created_at?: string
          created_by?: string | null
          documentos?: NonNullable<Json>
          email?: string | null
          empresa: string
          endereco?: string | null
          escopo_servico?: string | null
          id?: string
          licenca_sanitaria_numero?: string | null
          licenca_sanitaria_validade?: string | null
          nome_fantasia?: string | null
          observacoes?: string | null
          razao_social?: string | null
          registro_profissional?: string | null
          responsavel?: string | null
          responsavel_tecnico?: string | null
          servicos?: string | null
          servicos_atendidos?: NonNullable<Json>
          telefone?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          alvara_numero?: string | null
          alvara_validade?: string | null
          ativo?: boolean
          avaliacao?: number | null
          certificado_calibracao_url?: string | null
          certificado_calibracao_validade?: string | null
          certificado_manutencao_url?: string | null
          certificado_manutencao_validade?: string | null
          cnpj?: string | null
          codigo?: string | null
          conselho_profissional?: string | null
          contrato_fim?: string | null
          contrato_inicio?: string | null
          contrato_numero?: string | null
          contrato_url?: string | null
          contrato_validade?: string | null
          created_at?: string
          created_by?: string | null
          documentos?: NonNullable<Json>
          email?: string | null
          empresa?: string
          endereco?: string | null
          escopo_servico?: string | null
          id?: string
          licenca_sanitaria_numero?: string | null
          licenca_sanitaria_validade?: string | null
          nome_fantasia?: string | null
          observacoes?: string | null
          razao_social?: string | null
          registro_profissional?: string | null
          responsavel?: string | null
          responsavel_tecnico?: string | null
          servicos?: string | null
          servicos_atendidos?: NonNullable<Json>
          telefone?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      ged_ia_analises: {
        Row: {
          alertas: NonNullable<Json>
          aprovado_em: string | null
          aprovado_por: string | null
          arquivo_hash: string | null
          arquivo_mime: string | null
          arquivo_nome: string | null
          arquivo_url: string
          campos: NonNullable<Json>
          campos_confirmados: Json | null
          confianca: Database["public"]["Enums"]["ged_ia_confianca"] | null
          created_at: string
          created_by: string | null
          documento_id: string | null
          erro: string | null
          id: string
          modelo: string | null
          processado_em: string | null
          resumo: string | null
          score: number | null
          status: Database["public"]["Enums"]["ged_ia_status"]
          sugestoes_vinculos: NonNullable<Json>
          texto_extraido: string | null
          tipo_confirmado: string | null
          tipo_sugerido: string | null
          updated_at: string
          updated_by: string | null
          versao_extracao: string
          vinculos_confirmados: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          alertas?: NonNullable<Json>
          aprovado_em?: string | null
          aprovado_por?: string | null
          arquivo_hash?: string | null
          arquivo_mime?: string | null
          arquivo_nome?: string | null
          arquivo_url: string
          campos?: NonNullable<Json>
          campos_confirmados?: Json | null
          confianca?: Database["public"]["Enums"]["ged_ia_confianca"] | null
          created_at?: string
          created_by?: string | null
          documento_id?: string | null
          erro?: string | null
          id?: string
          modelo?: string | null
          processado_em?: string | null
          resumo?: string | null
          score?: number | null
          status?: Database["public"]["Enums"]["ged_ia_status"]
          sugestoes_vinculos?: NonNullable<Json>
          texto_extraido?: string | null
          tipo_confirmado?: string | null
          tipo_sugerido?: string | null
          updated_at?: string
          updated_by?: string | null
          versao_extracao?: string
          vinculos_confirmados?: NonNullable<Json>
        }
        Update: {
          alertas?: NonNullable<Json>
          aprovado_em?: string | null
          aprovado_por?: string | null
          arquivo_hash?: string | null
          arquivo_mime?: string | null
          arquivo_nome?: string | null
          arquivo_url?: string
          campos?: NonNullable<Json>
          campos_confirmados?: Json | null
          confianca?: Database["public"]["Enums"]["ged_ia_confianca"] | null
          created_at?: string
          created_by?: string | null
          documento_id?: string | null
          erro?: string | null
          id?: string
          modelo?: string | null
          processado_em?: string | null
          resumo?: string | null
          score?: number | null
          status?: Database["public"]["Enums"]["ged_ia_status"]
          sugestoes_vinculos?: NonNullable<Json>
          texto_extraido?: string | null
          tipo_confirmado?: string | null
          tipo_sugerido?: string | null
          updated_at?: string
          updated_by?: string | null
          versao_extracao?: string
          vinculos_confirmados?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "ged_ia_analises_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
        ]
      }
      ged_ia_perguntas: {
        Row: {
          analise_id: string
          created_at: string
          created_by: string | null
          id: string
          modelo: string | null
          pergunta: string
          resposta: string | null
        }
        ComputedFields: never
        Insert: {
          analise_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          modelo?: string | null
          pergunta: string
          resposta?: string | null
        }
        Update: {
          analise_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          modelo?: string | null
          pergunta?: string
          resposta?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ged_ia_perguntas_analise_id_fkey"
            columns: ["analise_id"]
            isOneToOne: false
            referencedRelation: "ged_ia_analises"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_almoxarifados: {
        Row: {
          ativo: boolean
          codigo: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          email: string | null
          endereco: string | null
          id: string
          nome: string
          observacoes: string | null
          qr_token: string | null
          responsavel: string | null
          status: string
          telefone: string | null
          tipo: string | null
          unidade: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          email?: string | null
          endereco?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          qr_token?: string | null
          responsavel?: string | null
          status?: string
          telefone?: string | null
          tipo?: string | null
          unidade?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          codigo?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          email?: string | null
          endereco?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          qr_token?: string | null
          responsavel?: string | null
          status?: string
          telefone?: string | null
          tipo?: string | null
          unidade?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      inv_compra_itens: {
        Row: {
          compra_id: string
          id: string
          item_id: string
          quantidade: number
          valor_total: number | null
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          compra_id: string
          id?: string
          item_id: string
          quantidade: number
          valor_total?: never
          valor_unitario?: number
        }
        Update: {
          compra_id?: string
          id?: string
          item_id?: string
          quantidade?: number
          valor_total?: never
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "inv_compra_itens_compra_id_fkey"
            columns: ["compra_id"]
            isOneToOne: false
            referencedRelation: "inv_compras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_compra_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_compra_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_compra_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_compra_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_compra_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_compra_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
        ]
      }
      inv_compras: {
        Row: {
          anexos: NonNullable<Json>
          codigo: string | null
          created_at: string
          created_by: string | null
          data_cotacao: string | null
          data_pedido: string | null
          data_recebimento: string | null
          data_solicitacao: string
          fornecedor_id: string | null
          id: string
          observacoes: string | null
          solicitante: string | null
          status: Database["public"]["Enums"]["inv_compra_status"]
          updated_at: string
          updated_by: string | null
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          data_cotacao?: string | null
          data_pedido?: string | null
          data_recebimento?: string | null
          data_solicitacao?: string
          fornecedor_id?: string | null
          id?: string
          observacoes?: string | null
          solicitante?: string | null
          status?: Database["public"]["Enums"]["inv_compra_status"]
          updated_at?: string
          updated_by?: string | null
          valor_total?: number
        }
        Update: {
          anexos?: NonNullable<Json>
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          data_cotacao?: string | null
          data_pedido?: string | null
          data_recebimento?: string | null
          data_solicitacao?: string
          fornecedor_id?: string | null
          id?: string
          observacoes?: string | null
          solicitante?: string | null
          status?: Database["public"]["Enums"]["inv_compra_status"]
          updated_at?: string
          updated_by?: string | null
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "inv_compras_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_conferencia_pendente: {
        Row: {
          conferido_em: string | null
          conferido_por: string | null
          created_at: string
          id: string
          item_id: string
          linha_import_id: string | null
          lote_import_id: string | null
          observacao: string | null
          quantidade_planilha: number
          status: Database["public"]["Enums"]["inv_conferencia_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conferido_em?: string | null
          conferido_por?: string | null
          created_at?: string
          id?: string
          item_id: string
          linha_import_id?: string | null
          lote_import_id?: string | null
          observacao?: string | null
          quantidade_planilha: number
          status?: Database["public"]["Enums"]["inv_conferencia_status"]
          updated_at?: string
        }
        Update: {
          conferido_em?: string | null
          conferido_por?: string | null
          created_at?: string
          id?: string
          item_id?: string
          linha_import_id?: string | null
          lote_import_id?: string | null
          observacao?: string | null
          quantidade_planilha?: number
          status?: Database["public"]["Enums"]["inv_conferencia_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inv_conferencia_pendente_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_conferencia_pendente_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_conferencia_pendente_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_conferencia_pendente_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_conferencia_pendente_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_conferencia_pendente_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_conferencia_pendente_linha_import_id_fkey"
            columns: ["linha_import_id"]
            isOneToOne: false
            referencedRelation: "inv_import_linhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_conferencia_pendente_lote_import_id_fkey"
            columns: ["lote_import_id"]
            isOneToOne: false
            referencedRelation: "inv_import_lotes"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_equip_fila_revisao: {
        Row: {
          created_at: string
          descricao: string
          fabricante: string | null
          fornecedor: string | null
          id: string
          linha_import_id: string | null
          localizacao: string | null
          lote_import_id: string | null
          modelo: string | null
          numero_serie: string | null
          patrimonio: string | null
          pendencias: string[]
          quantidade_informada: number
          revisado_em: string | null
          revisado_por: string | null
          status: Database["public"]["Enums"]["inv_equip_fila_status"]
          tipo: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao: string
          fabricante?: string | null
          fornecedor?: string | null
          id?: string
          linha_import_id?: string | null
          localizacao?: string | null
          lote_import_id?: string | null
          modelo?: string | null
          numero_serie?: string | null
          patrimonio?: string | null
          pendencias?: string[]
          quantidade_informada?: number
          revisado_em?: string | null
          revisado_por?: string | null
          status?: Database["public"]["Enums"]["inv_equip_fila_status"]
          tipo?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          descricao?: string
          fabricante?: string | null
          fornecedor?: string | null
          id?: string
          linha_import_id?: string | null
          localizacao?: string | null
          lote_import_id?: string | null
          modelo?: string | null
          numero_serie?: string | null
          patrimonio?: string | null
          pendencias?: string[]
          quantidade_informada?: number
          revisado_em?: string | null
          revisado_por?: string | null
          status?: Database["public"]["Enums"]["inv_equip_fila_status"]
          tipo?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inv_equip_fila_revisao_linha_import_id_fkey"
            columns: ["linha_import_id"]
            isOneToOne: false
            referencedRelation: "inv_import_linhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_equip_fila_revisao_lote_import_id_fkey"
            columns: ["lote_import_id"]
            isOneToOne: false
            referencedRelation: "inv_import_lotes"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_etiqueta_impressoes: {
        Row: {
          entidade: string
          entidade_id: string
          id: string
          impresso_em: string
          impresso_por: string | null
          observacao: string | null
          quantidade: number
          tamanho: string
        }
        ComputedFields: never
        Insert: {
          entidade: string
          entidade_id: string
          id?: string
          impresso_em?: string
          impresso_por?: string | null
          observacao?: string | null
          quantidade?: number
          tamanho: string
        }
        Update: {
          entidade?: string
          entidade_id?: string
          id?: string
          impresso_em?: string
          impresso_por?: string | null
          observacao?: string | null
          quantidade?: number
          tamanho?: string
        }
        Relationships: []
      }
      inv_import_linhas: {
        Row: {
          aba_origem: string | null
          ajustado_em: string | null
          ajustado_por: string | null
          aplicado_equip_fila_id: string | null
          aplicado_item_id: string | null
          campos_alterar: string[]
          confianca_classificacao: Database["public"]["Enums"]["inv_import_confianca"]
          created_at: string
          dados_normalizados: NonNullable<Json>
          dados_raw: NonNullable<Json>
          decisao: Database["public"]["Enums"]["inv_import_decisao"]
          erros: string[]
          gtin: string | null
          id: string
          linha_num: number
          lote_id: string
          match_item_id: string | null
          nome: string | null
          origem_classificacao: Database["public"]["Enums"]["inv_import_origem_class"]
          quantidade_planilha: number | null
          tipo_destino: Database["public"]["Enums"]["inv_import_tipo_destino"]
          tipo_match: Database["public"]["Enums"]["inv_import_tipo_match"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aba_origem?: string | null
          ajustado_em?: string | null
          ajustado_por?: string | null
          aplicado_equip_fila_id?: string | null
          aplicado_item_id?: string | null
          campos_alterar?: string[]
          confianca_classificacao?: Database["public"]["Enums"]["inv_import_confianca"]
          created_at?: string
          dados_normalizados?: NonNullable<Json>
          dados_raw: NonNullable<Json>
          decisao?: Database["public"]["Enums"]["inv_import_decisao"]
          erros?: string[]
          gtin?: string | null
          id?: string
          linha_num: number
          lote_id: string
          match_item_id?: string | null
          nome?: string | null
          origem_classificacao?: Database["public"]["Enums"]["inv_import_origem_class"]
          quantidade_planilha?: number | null
          tipo_destino?: Database["public"]["Enums"]["inv_import_tipo_destino"]
          tipo_match?: Database["public"]["Enums"]["inv_import_tipo_match"]
          updated_at?: string
        }
        Update: {
          aba_origem?: string | null
          ajustado_em?: string | null
          ajustado_por?: string | null
          aplicado_equip_fila_id?: string | null
          aplicado_item_id?: string | null
          campos_alterar?: string[]
          confianca_classificacao?: Database["public"]["Enums"]["inv_import_confianca"]
          created_at?: string
          dados_normalizados?: NonNullable<Json>
          dados_raw?: NonNullable<Json>
          decisao?: Database["public"]["Enums"]["inv_import_decisao"]
          erros?: string[]
          gtin?: string | null
          id?: string
          linha_num?: number
          lote_id?: string
          match_item_id?: string | null
          nome?: string | null
          origem_classificacao?: Database["public"]["Enums"]["inv_import_origem_class"]
          quantidade_planilha?: number | null
          tipo_destino?: Database["public"]["Enums"]["inv_import_tipo_destino"]
          tipo_match?: Database["public"]["Enums"]["inv_import_tipo_match"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inv_import_linhas_aplicado_item_id_fkey"
            columns: ["aplicado_item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_import_linhas_aplicado_item_id_fkey"
            columns: ["aplicado_item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_import_linhas_aplicado_item_id_fkey"
            columns: ["aplicado_item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_import_linhas_aplicado_item_id_fkey"
            columns: ["aplicado_item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_import_linhas_aplicado_item_id_fkey"
            columns: ["aplicado_item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_import_linhas_aplicado_item_id_fkey"
            columns: ["aplicado_item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_import_linhas_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_import_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_import_linhas_match_item_id_fkey"
            columns: ["match_item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_import_linhas_match_item_id_fkey"
            columns: ["match_item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_import_linhas_match_item_id_fkey"
            columns: ["match_item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_import_linhas_match_item_id_fkey"
            columns: ["match_item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_import_linhas_match_item_id_fkey"
            columns: ["match_item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_import_linhas_match_item_id_fkey"
            columns: ["match_item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
        ]
      }
      inv_import_lotes: {
        Row: {
          arquivo_nome: string | null
          arquivo_path: string
          confirmado_em: string | null
          confirmado_por: string | null
          created_at: string
          criado_por: string | null
          id: string
          relatorio: Json | null
          sha256: string
          status: Database["public"]["Enums"]["inv_import_lote_status"]
          total_duplicidades: number
          total_equipamentos: number
          total_erros: number
          total_linhas: number
          total_materiais: number
          total_medicamentos: number
          total_pendentes_lote: number
          total_revisao_manual: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquivo_nome?: string | null
          arquivo_path: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          created_at?: string
          criado_por?: string | null
          id?: string
          relatorio?: Json | null
          sha256: string
          status?: Database["public"]["Enums"]["inv_import_lote_status"]
          total_duplicidades?: number
          total_equipamentos?: number
          total_erros?: number
          total_linhas?: number
          total_materiais?: number
          total_medicamentos?: number
          total_pendentes_lote?: number
          total_revisao_manual?: number
          updated_at?: string
        }
        Update: {
          arquivo_nome?: string | null
          arquivo_path?: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          created_at?: string
          criado_por?: string | null
          id?: string
          relatorio?: Json | null
          sha256?: string
          status?: Database["public"]["Enums"]["inv_import_lote_status"]
          total_duplicidades?: number
          total_equipamentos?: number
          total_erros?: number
          total_linhas?: number
          total_materiais?: number
          total_medicamentos?: number
          total_pendentes_lote?: number
          total_revisao_manual?: number
          updated_at?: string
        }
        Relationships: []
      }
      inv_inventario_itens: {
        Row: {
          ajuste_movimentacao_id: string | null
          contado_em: string | null
          contado_por: string | null
          divergencia: number | null
          estado_item: string | null
          fotos: NonNullable<Json>
          id: string
          informado_na_auditoria: boolean
          inventario_id: string
          item_id: string
          justificativa: string | null
          lote_id: string | null
          lote_validade_snapshot: string | null
          nc_id: string | null
          quantidade_aberta: number | null
          quantidade_encontrada: number | null
          quantidade_esperada: number
          quantidade_fechada: number | null
          restante_aberto: number | null
          unidade_conteudo: string | null
          updated_at: string
          validade_informada: string | null
        }
        ComputedFields: never
        Insert: {
          ajuste_movimentacao_id?: string | null
          contado_em?: string | null
          contado_por?: string | null
          divergencia?: never
          estado_item?: string | null
          fotos?: NonNullable<Json>
          id?: string
          informado_na_auditoria?: boolean
          inventario_id: string
          item_id: string
          justificativa?: string | null
          lote_id?: string | null
          lote_validade_snapshot?: string | null
          nc_id?: string | null
          quantidade_aberta?: number | null
          quantidade_encontrada?: number | null
          quantidade_esperada?: number
          quantidade_fechada?: number | null
          restante_aberto?: number | null
          unidade_conteudo?: string | null
          updated_at?: string
          validade_informada?: string | null
        }
        Update: {
          ajuste_movimentacao_id?: string | null
          contado_em?: string | null
          contado_por?: string | null
          divergencia?: never
          estado_item?: string | null
          fotos?: NonNullable<Json>
          id?: string
          informado_na_auditoria?: boolean
          inventario_id?: string
          item_id?: string
          justificativa?: string | null
          lote_id?: string | null
          lote_validade_snapshot?: string | null
          nc_id?: string | null
          quantidade_aberta?: number | null
          quantidade_encontrada?: number | null
          quantidade_esperada?: number
          quantidade_fechada?: number | null
          restante_aberto?: number | null
          unidade_conteudo?: string | null
          updated_at?: string
          validade_informada?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_inventario_itens_ajuste_movimentacao_id_fkey"
            columns: ["ajuste_movimentacao_id"]
            isOneToOne: false
            referencedRelation: "inv_movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_inventario_itens_inventario_id_fkey"
            columns: ["inventario_id"]
            isOneToOne: false
            referencedRelation: "inv_inventarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_inventario_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_inventario_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_inventario_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_inventario_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_inventario_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_inventario_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_inventario_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_inventario_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_inventario_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_inventario_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_inventario_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_inventario_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_inventario_itens_nc_id_fkey"
            columns: ["nc_id"]
            isOneToOne: false
            referencedRelation: "nao_conformidades"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_inventarios: {
        Row: {
          ajustes_gerados: number
          almoxarifado_id: string | null
          categoria: string | null
          codigo: string | null
          created_at: string
          created_by: string | null
          data_conclusao: string | null
          data_inicio: string | null
          data_planejada: string | null
          divergencias_total: number
          id: string
          nc_abertas: number
          observacoes: string | null
          origem_lancamento: string | null
          paciente_id: string | null
          responsavel: string | null
          responsavel_nome: string | null
          setor: string | null
          status: Database["public"]["Enums"]["inv_inventario_status"]
          tipo: Database["public"]["Enums"]["inv_inventario_tipo"]
          tolerancia_percentual: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ajustes_gerados?: number
          almoxarifado_id?: string | null
          categoria?: string | null
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          data_conclusao?: string | null
          data_inicio?: string | null
          data_planejada?: string | null
          divergencias_total?: number
          id?: string
          nc_abertas?: number
          observacoes?: string | null
          origem_lancamento?: string | null
          paciente_id?: string | null
          responsavel?: string | null
          responsavel_nome?: string | null
          setor?: string | null
          status?: Database["public"]["Enums"]["inv_inventario_status"]
          tipo: Database["public"]["Enums"]["inv_inventario_tipo"]
          tolerancia_percentual?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ajustes_gerados?: number
          almoxarifado_id?: string | null
          categoria?: string | null
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          data_conclusao?: string | null
          data_inicio?: string | null
          data_planejada?: string | null
          divergencias_total?: number
          id?: string
          nc_abertas?: number
          observacoes?: string | null
          origem_lancamento?: string | null
          paciente_id?: string | null
          responsavel?: string | null
          responsavel_nome?: string | null
          setor?: string | null
          status?: Database["public"]["Enums"]["inv_inventario_status"]
          tipo?: Database["public"]["Enums"]["inv_inventario_tipo"]
          tolerancia_percentual?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_inventarios_almoxarifado_id_fkey"
            columns: ["almoxarifado_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_inventarios_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_item_alteracao_justificada: {
        Row: {
          campo: string
          created_at: string
          id: string
          item_id: string
          justificativa: string
          origem: string
          user_id: string | null
          valor_anterior: Json | null
          valor_novo: Json | null
        }
        ComputedFields: never
        Insert: {
          campo: string
          created_at?: string
          id?: string
          item_id: string
          justificativa: string
          origem?: string
          user_id?: string | null
          valor_anterior?: Json | null
          valor_novo?: Json | null
        }
        Update: {
          campo?: string
          created_at?: string
          id?: string
          item_id?: string
          justificativa?: string
          origem?: string
          user_id?: string | null
          valor_anterior?: Json | null
          valor_novo?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_item_alteracao_justificada_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_item_alteracao_justificada_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_item_alteracao_justificada_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_item_alteracao_justificada_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_item_alteracao_justificada_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_item_alteracao_justificada_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
        ]
      }
      inv_item_codigos: {
        Row: {
          apresentacao: string | null
          ativo: boolean
          codigo: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          fabricante_ref: string | null
          fornecedor_id: string | null
          id: string
          item_id: string
          metadata: NonNullable<Json>
          origem: Database["public"]["Enums"]["inv_codigo_origem"]
          principal: boolean
          tipo: Database["public"]["Enums"]["inv_codigo_tipo"]
          updated_at: string
          updated_by: string | null
          validado_em: string | null
          validado_por: string | null
        }
        ComputedFields: never
        Insert: {
          apresentacao?: string | null
          ativo?: boolean
          codigo: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          fabricante_ref?: string | null
          fornecedor_id?: string | null
          id?: string
          item_id: string
          metadata?: NonNullable<Json>
          origem?: Database["public"]["Enums"]["inv_codigo_origem"]
          principal?: boolean
          tipo: Database["public"]["Enums"]["inv_codigo_tipo"]
          updated_at?: string
          updated_by?: string | null
          validado_em?: string | null
          validado_por?: string | null
        }
        Update: {
          apresentacao?: string | null
          ativo?: boolean
          codigo?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          fabricante_ref?: string | null
          fornecedor_id?: string | null
          id?: string
          item_id?: string
          metadata?: NonNullable<Json>
          origem?: Database["public"]["Enums"]["inv_codigo_origem"]
          principal?: boolean
          tipo?: Database["public"]["Enums"]["inv_codigo_tipo"]
          updated_at?: string
          updated_by?: string | null
          validado_em?: string | null
          validado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_item_codigos_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_item_codigos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_item_codigos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_item_codigos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_item_codigos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_item_codigos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_item_codigos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
        ]
      }
      inv_itens: {
        Row: {
          almoxarifado_padrao_id: string | null
          anexos: NonNullable<Json>
          apresentacao: string | null
          calibre: string | null
          categoria: string
          classe_controle_id: string | null
          codigo: string | null
          codigo_barras: string | null
          codigo_interno: string
          codigo_legado: string | null
          composicao: string | null
          concentracao: string | null
          controla_lote: boolean
          controla_serie: boolean
          controla_validade: boolean
          controle_especial: boolean
          controle_regulatorio: string
          created_at: string
          created_by: string | null
          curva_abc: string | null
          curva_xyz: string | null
          custo_unitario_calculado: number | null
          data_emissao_registro: string | null
          data_validade_registro: string | null
          deleted_at: string | null
          descartavel: boolean | null
          descricao: string | null
          doc_registro_url: string | null
          dominio_estoque: string
          especificacao: string | null
          esteril: boolean | null
          exige_documento_anexado: boolean
          exige_receita: boolean
          exige_retencao: boolean
          exige_termo_responsabilidade: boolean
          fabricante: string | null
          fator_conversao: number
          forma_farmaceutica: string | null
          fornecedor_id: string | null
          fotos: NonNullable<Json>
          id: string
          implantado: boolean
          isento_justificativa: string | null
          isento_registro: boolean
          limite_ampolas: number | null
          limite_dias_tratamento: number | null
          limite_substancias: number | null
          lista_regulatoria: string | null
          localizacao_id: string | null
          localizacao_padrao: string | null
          nome: string
          numero_registro_sanitario: string | null
          observacoes: string | null
          orgao_regulador: string | null
          origem_recurso_default:
            | Database["public"]["Enums"]["origem_recurso"]
            | null
          origem_registro: string
          permite_dispensacao_parcial: boolean
          permite_fracionamento: boolean
          permite_uso_continuo: boolean
          ponto_reposicao: number | null
          principio_ativo: string | null
          promovido_em: string | null
          promovido_por: string | null
          qr_token: string | null
          quantidade_maxima: number | null
          quantidade_minima: number
          quantidade_por_embalagem: number
          registro_anvisa: string | null
          reutilizavel: boolean | null
          situacao_registro:
            | Database["public"]["Enums"]["registro_sanitario_situacao"]
            | null
          status: Database["public"]["Enums"]["inv_item_status"]
          subcategoria: string | null
          tamanho: string | null
          temperatura_conservacao: string | null
          tipo: string | null
          tipo_controle_especial: string | null
          tipo_farmacia: Database["public"]["Enums"]["inv_tipo_farmacia"]
          tipo_receita: string | null
          unidade_compra: string
          unidade_dispensacao: string
          unidade_estoque: string
          unidade_medida: string
          unificado_em: string | null
          unificado_para: string | null
          unificado_por: string | null
          updated_at: string
          updated_by: string | null
          validade_receita_dias: number | null
          validade_uso_continuo_dias: number | null
          valor_embalagem: number
          valor_medio: number
          valor_unitario: number
          via_administracao: string | null
        }
        ComputedFields: never
        Insert: {
          almoxarifado_padrao_id?: string | null
          anexos?: NonNullable<Json>
          apresentacao?: string | null
          calibre?: string | null
          categoria: string
          classe_controle_id?: string | null
          codigo?: string | null
          codigo_barras?: string | null
          codigo_interno: string
          codigo_legado?: string | null
          composicao?: string | null
          concentracao?: string | null
          controla_lote?: boolean
          controla_serie?: boolean
          controla_validade?: boolean
          controle_especial?: boolean
          controle_regulatorio?: string
          created_at?: string
          created_by?: string | null
          curva_abc?: string | null
          curva_xyz?: string | null
          custo_unitario_calculado?: never
          data_emissao_registro?: string | null
          data_validade_registro?: string | null
          deleted_at?: string | null
          descartavel?: boolean | null
          descricao?: string | null
          doc_registro_url?: string | null
          dominio_estoque?: string
          especificacao?: string | null
          esteril?: boolean | null
          exige_documento_anexado?: boolean
          exige_receita?: boolean
          exige_retencao?: boolean
          exige_termo_responsabilidade?: boolean
          fabricante?: string | null
          fator_conversao?: number
          forma_farmaceutica?: string | null
          fornecedor_id?: string | null
          fotos?: NonNullable<Json>
          id?: string
          implantado?: boolean
          isento_justificativa?: string | null
          isento_registro?: boolean
          limite_ampolas?: number | null
          limite_dias_tratamento?: number | null
          limite_substancias?: number | null
          lista_regulatoria?: string | null
          localizacao_id?: string | null
          localizacao_padrao?: string | null
          nome: string
          numero_registro_sanitario?: string | null
          observacoes?: string | null
          orgao_regulador?: string | null
          origem_recurso_default?:
            | Database["public"]["Enums"]["origem_recurso"]
            | null
          origem_registro?: string
          permite_dispensacao_parcial?: boolean
          permite_fracionamento?: boolean
          permite_uso_continuo?: boolean
          ponto_reposicao?: number | null
          principio_ativo?: string | null
          promovido_em?: string | null
          promovido_por?: string | null
          qr_token?: string | null
          quantidade_maxima?: number | null
          quantidade_minima?: number
          quantidade_por_embalagem?: number
          registro_anvisa?: string | null
          reutilizavel?: boolean | null
          situacao_registro?:
            | Database["public"]["Enums"]["registro_sanitario_situacao"]
            | null
          status?: Database["public"]["Enums"]["inv_item_status"]
          subcategoria?: string | null
          tamanho?: string | null
          temperatura_conservacao?: string | null
          tipo?: string | null
          tipo_controle_especial?: string | null
          tipo_farmacia?: Database["public"]["Enums"]["inv_tipo_farmacia"]
          tipo_receita?: string | null
          unidade_compra?: string
          unidade_dispensacao?: string
          unidade_estoque?: string
          unidade_medida?: string
          unificado_em?: string | null
          unificado_para?: string | null
          unificado_por?: string | null
          updated_at?: string
          updated_by?: string | null
          validade_receita_dias?: number | null
          validade_uso_continuo_dias?: number | null
          valor_embalagem?: number
          valor_medio?: number
          valor_unitario?: number
          via_administracao?: string | null
        }
        Update: {
          almoxarifado_padrao_id?: string | null
          anexos?: NonNullable<Json>
          apresentacao?: string | null
          calibre?: string | null
          categoria?: string
          classe_controle_id?: string | null
          codigo?: string | null
          codigo_barras?: string | null
          codigo_interno?: string
          codigo_legado?: string | null
          composicao?: string | null
          concentracao?: string | null
          controla_lote?: boolean
          controla_serie?: boolean
          controla_validade?: boolean
          controle_especial?: boolean
          controle_regulatorio?: string
          created_at?: string
          created_by?: string | null
          curva_abc?: string | null
          curva_xyz?: string | null
          custo_unitario_calculado?: never
          data_emissao_registro?: string | null
          data_validade_registro?: string | null
          deleted_at?: string | null
          descartavel?: boolean | null
          descricao?: string | null
          doc_registro_url?: string | null
          dominio_estoque?: string
          especificacao?: string | null
          esteril?: boolean | null
          exige_documento_anexado?: boolean
          exige_receita?: boolean
          exige_retencao?: boolean
          exige_termo_responsabilidade?: boolean
          fabricante?: string | null
          fator_conversao?: number
          forma_farmaceutica?: string | null
          fornecedor_id?: string | null
          fotos?: NonNullable<Json>
          id?: string
          implantado?: boolean
          isento_justificativa?: string | null
          isento_registro?: boolean
          limite_ampolas?: number | null
          limite_dias_tratamento?: number | null
          limite_substancias?: number | null
          lista_regulatoria?: string | null
          localizacao_id?: string | null
          localizacao_padrao?: string | null
          nome?: string
          numero_registro_sanitario?: string | null
          observacoes?: string | null
          orgao_regulador?: string | null
          origem_recurso_default?:
            | Database["public"]["Enums"]["origem_recurso"]
            | null
          origem_registro?: string
          permite_dispensacao_parcial?: boolean
          permite_fracionamento?: boolean
          permite_uso_continuo?: boolean
          ponto_reposicao?: number | null
          principio_ativo?: string | null
          promovido_em?: string | null
          promovido_por?: string | null
          qr_token?: string | null
          quantidade_maxima?: number | null
          quantidade_minima?: number
          quantidade_por_embalagem?: number
          registro_anvisa?: string | null
          reutilizavel?: boolean | null
          situacao_registro?:
            | Database["public"]["Enums"]["registro_sanitario_situacao"]
            | null
          status?: Database["public"]["Enums"]["inv_item_status"]
          subcategoria?: string | null
          tamanho?: string | null
          temperatura_conservacao?: string | null
          tipo?: string | null
          tipo_controle_especial?: string | null
          tipo_farmacia?: Database["public"]["Enums"]["inv_tipo_farmacia"]
          tipo_receita?: string | null
          unidade_compra?: string
          unidade_dispensacao?: string
          unidade_estoque?: string
          unidade_medida?: string
          unificado_em?: string | null
          unificado_para?: string | null
          unificado_por?: string | null
          updated_at?: string
          updated_by?: string | null
          validade_receita_dias?: number | null
          validade_uso_continuo_dias?: number | null
          valor_embalagem?: number
          valor_medio?: number
          valor_unitario?: number
          via_administracao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_itens_almoxarifado_padrao_id_fkey"
            columns: ["almoxarifado_padrao_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_classe_controle_id_fkey"
            columns: ["classe_controle_id"]
            isOneToOne: false
            referencedRelation: "farmacia_classes_controle"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "inv_localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_localizacoes_arvore"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
        ]
      }
      inv_kit_itens: {
        Row: {
          id: string
          item_id: string
          kit_id: string
          obrigatorio: boolean
          quantidade: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          item_id: string
          kit_id: string
          obrigatorio?: boolean
          quantidade: number
        }
        Update: {
          id?: string
          item_id?: string
          kit_id?: string
          obrigatorio?: boolean
          quantidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "inv_kit_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_kit_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_kit_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_kit_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_kit_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_kit_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_kit_itens_kit_id_fkey"
            columns: ["kit_id"]
            isOneToOne: false
            referencedRelation: "inv_kits"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_kits: {
        Row: {
          ativo: boolean
          categoria: string | null
          codigo_kit: string
          created_at: string
          created_by: string | null
          custo_estimado: number
          descricao: string | null
          id: string
          nome: string
          observacoes: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: string | null
          codigo_kit: string
          created_at?: string
          created_by?: string | null
          custo_estimado?: number
          descricao?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          categoria?: string | null
          codigo_kit?: string
          created_at?: string
          created_by?: string | null
          custo_estimado?: number
          descricao?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      inv_localizacoes: {
        Row: {
          almoxarifado_id: string
          capacidade: number | null
          codigo: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          id: string
          nome: string
          observacoes: string | null
          parent_id: string | null
          qr_token: string | null
          status: string
          tipo: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          almoxarifado_id: string
          capacidade?: number | null
          codigo: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          parent_id?: string | null
          qr_token?: string | null
          status?: string
          tipo: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          almoxarifado_id?: string
          capacidade?: number | null
          codigo?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          parent_id?: string | null
          qr_token?: string | null
          status?: string
          tipo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_localizacoes_almoxarifado_id_fkey"
            columns: ["almoxarifado_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_localizacoes_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "inv_localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_localizacoes_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_localizacoes_arvore"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_lotes: {
        Row: {
          almoxarifado_id: string | null
          anexos: NonNullable<Json>
          bloqueado: boolean
          certificado_url: string | null
          codigo_interno: string
          codigo_lote: string
          created_at: string
          created_by: string | null
          custo_unitario: number
          data_entrada: string
          data_fabricacao: string | null
          data_validade: string | null
          deleted_at: string | null
          descartado_em: string | null
          descartado_por: string | null
          fabricante: string | null
          fornecedor_id: string | null
          id: string
          item_id: string
          laudo_url: string | null
          liberado_em: string | null
          liberado_por: string | null
          localizacao_id: string | null
          motivo_bloqueio: string | null
          motivo_quarentena:
            | Database["public"]["Enums"]["inv_lote_motivo_quarentena"]
            | null
          nota_fiscal: string | null
          numero_lote_fabricante: string | null
          numero_serie: string | null
          observacoes: string | null
          origem_recurso: Database["public"]["Enums"]["origem_recurso"] | null
          qr_token: string | null
          quantidade_inicial: number
          quarentena_desde: string | null
          quarentena_por: string | null
          recolhido_em: string | null
          recolhido_por: string | null
          status: Database["public"]["Enums"]["inv_lote_status"]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          almoxarifado_id?: string | null
          anexos?: NonNullable<Json>
          bloqueado?: boolean
          certificado_url?: string | null
          codigo_interno: string
          codigo_lote: string
          created_at?: string
          created_by?: string | null
          custo_unitario?: number
          data_entrada?: string
          data_fabricacao?: string | null
          data_validade?: string | null
          deleted_at?: string | null
          descartado_em?: string | null
          descartado_por?: string | null
          fabricante?: string | null
          fornecedor_id?: string | null
          id?: string
          item_id: string
          laudo_url?: string | null
          liberado_em?: string | null
          liberado_por?: string | null
          localizacao_id?: string | null
          motivo_bloqueio?: string | null
          motivo_quarentena?:
            | Database["public"]["Enums"]["inv_lote_motivo_quarentena"]
            | null
          nota_fiscal?: string | null
          numero_lote_fabricante?: string | null
          numero_serie?: string | null
          observacoes?: string | null
          origem_recurso?: Database["public"]["Enums"]["origem_recurso"] | null
          qr_token?: string | null
          quantidade_inicial?: number
          quarentena_desde?: string | null
          quarentena_por?: string | null
          recolhido_em?: string | null
          recolhido_por?: string | null
          status?: Database["public"]["Enums"]["inv_lote_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          almoxarifado_id?: string | null
          anexos?: NonNullable<Json>
          bloqueado?: boolean
          certificado_url?: string | null
          codigo_interno?: string
          codigo_lote?: string
          created_at?: string
          created_by?: string | null
          custo_unitario?: number
          data_entrada?: string
          data_fabricacao?: string | null
          data_validade?: string | null
          deleted_at?: string | null
          descartado_em?: string | null
          descartado_por?: string | null
          fabricante?: string | null
          fornecedor_id?: string | null
          id?: string
          item_id?: string
          laudo_url?: string | null
          liberado_em?: string | null
          liberado_por?: string | null
          localizacao_id?: string | null
          motivo_bloqueio?: string | null
          motivo_quarentena?:
            | Database["public"]["Enums"]["inv_lote_motivo_quarentena"]
            | null
          nota_fiscal?: string | null
          numero_lote_fabricante?: string | null
          numero_serie?: string | null
          observacoes?: string | null
          origem_recurso?: Database["public"]["Enums"]["origem_recurso"] | null
          qr_token?: string | null
          quantidade_inicial?: number
          quarentena_desde?: string | null
          quarentena_por?: string | null
          recolhido_em?: string | null
          recolhido_por?: string | null
          status?: Database["public"]["Enums"]["inv_lote_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_lotes_almoxarifado_id_fkey"
            columns: ["almoxarifado_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_lotes_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "inv_localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_localizacoes_arvore"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_movimentacoes: {
        Row: {
          almoxarifado_destino: string | null
          almoxarifado_origem: string | null
          anexos: NonNullable<Json>
          atendimento_ref: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          codigo_mov: string | null
          created_at: string
          created_by: string | null
          data_movimentacao: string
          dispensacao_id: string | null
          equipamento_mov_id: string | null
          excecao_aprovado_por: string | null
          excecao_justificativa: string | null
          farmaceutico_responsavel_id: string | null
          id: string
          idempotency_key: string | null
          inventario_id: string | null
          item_id: string
          localizacao_logica_destino:
            | Database["public"]["Enums"]["saldo_localizacao_logica"]
            | null
          localizacao_logica_origem:
            | Database["public"]["Enums"]["saldo_localizacao_logica"]
            | null
          lote_id: string | null
          motivo: string | null
          mov_pai: string | null
          observacoes: string | null
          ooe_id: string | null
          ordem_servico_id: string | null
          origem_recurso_snapshot:
            | Database["public"]["Enums"]["origem_recurso"]
            | null
          paciente_id: string | null
          prescricao_id: string | null
          profissional_id: string | null
          quantidade: number
          receita_documento_ged_id: string | null
          receita_id: string | null
          reserva_id: string | null
          setor: string | null
          status: Database["public"]["Enums"]["inv_mov_status"]
          tipo: Database["public"]["Enums"]["inv_mov_tipo"]
          updated_at: string
          updated_by: string | null
          valor_total: number
          valor_unitario: number
          visita_ref: string | null
        }
        ComputedFields: never
        Insert: {
          almoxarifado_destino?: string | null
          almoxarifado_origem?: string | null
          anexos?: NonNullable<Json>
          atendimento_ref?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          codigo_mov?: string | null
          created_at?: string
          created_by?: string | null
          data_movimentacao?: string
          dispensacao_id?: string | null
          equipamento_mov_id?: string | null
          excecao_aprovado_por?: string | null
          excecao_justificativa?: string | null
          farmaceutico_responsavel_id?: string | null
          id?: string
          idempotency_key?: string | null
          inventario_id?: string | null
          item_id: string
          localizacao_logica_destino?:
            | Database["public"]["Enums"]["saldo_localizacao_logica"]
            | null
          localizacao_logica_origem?:
            | Database["public"]["Enums"]["saldo_localizacao_logica"]
            | null
          lote_id?: string | null
          motivo?: string | null
          mov_pai?: string | null
          observacoes?: string | null
          ooe_id?: string | null
          ordem_servico_id?: string | null
          origem_recurso_snapshot?:
            | Database["public"]["Enums"]["origem_recurso"]
            | null
          paciente_id?: string | null
          prescricao_id?: string | null
          profissional_id?: string | null
          quantidade: number
          receita_documento_ged_id?: string | null
          receita_id?: string | null
          reserva_id?: string | null
          setor?: string | null
          status?: Database["public"]["Enums"]["inv_mov_status"]
          tipo: Database["public"]["Enums"]["inv_mov_tipo"]
          updated_at?: string
          updated_by?: string | null
          valor_total?: number
          valor_unitario?: number
          visita_ref?: string | null
        }
        Update: {
          almoxarifado_destino?: string | null
          almoxarifado_origem?: string | null
          anexos?: NonNullable<Json>
          atendimento_ref?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          codigo_mov?: string | null
          created_at?: string
          created_by?: string | null
          data_movimentacao?: string
          dispensacao_id?: string | null
          equipamento_mov_id?: string | null
          excecao_aprovado_por?: string | null
          excecao_justificativa?: string | null
          farmaceutico_responsavel_id?: string | null
          id?: string
          idempotency_key?: string | null
          inventario_id?: string | null
          item_id?: string
          localizacao_logica_destino?:
            | Database["public"]["Enums"]["saldo_localizacao_logica"]
            | null
          localizacao_logica_origem?:
            | Database["public"]["Enums"]["saldo_localizacao_logica"]
            | null
          lote_id?: string | null
          motivo?: string | null
          mov_pai?: string | null
          observacoes?: string | null
          ooe_id?: string | null
          ordem_servico_id?: string | null
          origem_recurso_snapshot?:
            | Database["public"]["Enums"]["origem_recurso"]
            | null
          paciente_id?: string | null
          prescricao_id?: string | null
          profissional_id?: string | null
          quantidade?: number
          receita_documento_ged_id?: string | null
          receita_id?: string | null
          reserva_id?: string | null
          setor?: string | null
          status?: Database["public"]["Enums"]["inv_mov_status"]
          tipo?: Database["public"]["Enums"]["inv_mov_tipo"]
          updated_at?: string
          updated_by?: string | null
          valor_total?: number
          valor_unitario?: number
          visita_ref?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_mov_inventario_fk"
            columns: ["inventario_id"]
            isOneToOne: false
            referencedRelation: "inv_inventarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_mov_ooe_fk"
            columns: ["ooe_id"]
            isOneToOne: false
            referencedRelation: "inv_ooe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_mov_reserva_fk"
            columns: ["reserva_id"]
            isOneToOne: false
            referencedRelation: "inv_reservas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_almoxarifado_destino_fkey"
            columns: ["almoxarifado_destino"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_almoxarifado_origem_fkey"
            columns: ["almoxarifado_origem"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_equipamento_mov_id_fkey"
            columns: ["equipamento_mov_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_equipamento_mov_id_fkey"
            columns: ["equipamento_mov_id"]
            isOneToOne: false
            referencedRelation: "vw_movimentacoes_pendencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_mov_pai_fkey"
            columns: ["mov_pai"]
            isOneToOne: false
            referencedRelation: "inv_movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_ordem_servico_id_fkey"
            columns: ["ordem_servico_id"]
            isOneToOne: false
            referencedRelation: "maintenances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_ordem_servico_id_fkey"
            columns: ["ordem_servico_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["maintenance_id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_prescricao_id_fkey"
            columns: ["prescricao_id"]
            isOneToOne: false
            referencedRelation: "adm_prescricoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_receita_documento_ged_id_fkey"
            columns: ["receita_documento_ged_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_receita_id_fkey"
            columns: ["receita_id"]
            isOneToOne: false
            referencedRelation: "farmacia_receitas"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_ooe: {
        Row: {
          aprovada_em: string | null
          aprovada_por: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          chamado_id: string | null
          codigo: string | null
          codigo_legado: string | null
          comprovante_anexado_em: string | null
          comprovante_anexado_por: string | null
          comprovante_entrega_path: string | null
          created_at: string
          created_by: string | null
          data_prevista_entrega: string | null
          endereco_entrega: NonNullable<Json>
          entrega_fisica_confirmada_em: string | null
          entrega_fisica_confirmada_por: string | null
          entregue_em: string | null
          entregue_por: string | null
          finalidade: string | null
          finalidade_dados: NonNullable<Json>
          fluxo_versao: string
          id: string
          justificativa: string | null
          mala_validacao: Json | null
          motorista: string | null
          observacoes: string | null
          origem_tipo: string
          paciente_id: string | null
          pad_id: string | null
          responsavel_recebimento: string | null
          separada_em: string | null
          separada_por: string | null
          status: string
          telefone_contato: string | null
          updated_at: string
          updated_by: string | null
          veiculo: string | null
        }
        ComputedFields: never
        Insert: {
          aprovada_em?: string | null
          aprovada_por?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          chamado_id?: string | null
          codigo?: string | null
          codigo_legado?: string | null
          comprovante_anexado_em?: string | null
          comprovante_anexado_por?: string | null
          comprovante_entrega_path?: string | null
          created_at?: string
          created_by?: string | null
          data_prevista_entrega?: string | null
          endereco_entrega?: NonNullable<Json>
          entrega_fisica_confirmada_em?: string | null
          entrega_fisica_confirmada_por?: string | null
          entregue_em?: string | null
          entregue_por?: string | null
          finalidade?: string | null
          finalidade_dados?: NonNullable<Json>
          fluxo_versao?: string
          id?: string
          justificativa?: string | null
          mala_validacao?: Json | null
          motorista?: string | null
          observacoes?: string | null
          origem_tipo?: string
          paciente_id?: string | null
          pad_id?: string | null
          responsavel_recebimento?: string | null
          separada_em?: string | null
          separada_por?: string | null
          status?: string
          telefone_contato?: string | null
          updated_at?: string
          updated_by?: string | null
          veiculo?: string | null
        }
        Update: {
          aprovada_em?: string | null
          aprovada_por?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          chamado_id?: string | null
          codigo?: string | null
          codigo_legado?: string | null
          comprovante_anexado_em?: string | null
          comprovante_anexado_por?: string | null
          comprovante_entrega_path?: string | null
          created_at?: string
          created_by?: string | null
          data_prevista_entrega?: string | null
          endereco_entrega?: NonNullable<Json>
          entrega_fisica_confirmada_em?: string | null
          entrega_fisica_confirmada_por?: string | null
          entregue_em?: string | null
          entregue_por?: string | null
          finalidade?: string | null
          finalidade_dados?: NonNullable<Json>
          fluxo_versao?: string
          id?: string
          justificativa?: string | null
          mala_validacao?: Json | null
          motorista?: string | null
          observacoes?: string | null
          origem_tipo?: string
          paciente_id?: string | null
          pad_id?: string | null
          responsavel_recebimento?: string | null
          separada_em?: string | null
          separada_por?: string | null
          status?: string
          telefone_contato?: string | null
          updated_at?: string
          updated_by?: string | null
          veiculo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_ooe_chamado_id_fkey"
            columns: ["chamado_id"]
            isOneToOne: false
            referencedRelation: "solicitacoes_emergenciais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_pad_id_fkey"
            columns: ["pad_id"]
            isOneToOne: false
            referencedRelation: "pads"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_ooe_item_alocacoes: {
        Row: {
          almoxarifado_id: string
          alocado_por: string
          created_at: string
          id: string
          lote_id: string
          ooe_item_id: string
          quantidade_alocada: number
          reserva_id: string | null
          updated_at: string
          validade_referencia: string | null
        }
        ComputedFields: never
        Insert: {
          almoxarifado_id: string
          alocado_por: string
          created_at?: string
          id?: string
          lote_id: string
          ooe_item_id: string
          quantidade_alocada: number
          reserva_id?: string | null
          updated_at?: string
          validade_referencia?: string | null
        }
        Update: {
          almoxarifado_id?: string
          alocado_por?: string
          created_at?: string
          id?: string
          lote_id?: string
          ooe_item_id?: string
          quantidade_alocada?: number
          reserva_id?: string | null
          updated_at?: string
          validade_referencia?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_ooe_item_alocacoes_almoxarifado_id_fkey"
            columns: ["almoxarifado_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_item_alocacoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_item_alocacoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_ooe_item_alocacoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_ooe_item_alocacoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_ooe_item_alocacoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_item_alocacoes_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_item_alocacoes_ooe_item_id_fkey"
            columns: ["ooe_item_id"]
            isOneToOne: false
            referencedRelation: "inv_ooe_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_item_alocacoes_reserva_id_fkey"
            columns: ["reserva_id"]
            isOneToOne: false
            referencedRelation: "inv_reservas"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_ooe_item_equivalencias: {
        Row: {
          confirmado_em: string
          confirmado_por: string
          confirmado_por_nome: string | null
          id: string
          item_id: string
          motivo_revogacao: string | null
          ooe_id: string
          ooe_item_id: string
          quantidade_necessidade: number
          quantidade_separar: number
          revogado_em: string | null
          revogado_por: string | null
          unidade_confirmada: string
          unidade_confirmada_rotulo: string
          unidade_necessidade: string
        }
        ComputedFields: never
        Insert: {
          confirmado_em?: string
          confirmado_por: string
          confirmado_por_nome?: string | null
          id?: string
          item_id: string
          motivo_revogacao?: string | null
          ooe_id: string
          ooe_item_id: string
          quantidade_necessidade: number
          quantidade_separar: number
          revogado_em?: string | null
          revogado_por?: string | null
          unidade_confirmada: string
          unidade_confirmada_rotulo: string
          unidade_necessidade: string
        }
        Update: {
          confirmado_em?: string
          confirmado_por?: string
          confirmado_por_nome?: string | null
          id?: string
          item_id?: string
          motivo_revogacao?: string | null
          ooe_id?: string
          ooe_item_id?: string
          quantidade_necessidade?: number
          quantidade_separar?: number
          revogado_em?: string | null
          revogado_por?: string | null
          unidade_confirmada?: string
          unidade_confirmada_rotulo?: string
          unidade_necessidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "inv_ooe_item_equivalencias_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_item_equivalencias_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_item_equivalencias_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_item_equivalencias_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_ooe_item_equivalencias_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_ooe_item_equivalencias_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_ooe_item_equivalencias_ooe_id_fkey"
            columns: ["ooe_id"]
            isOneToOne: false
            referencedRelation: "inv_ooe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_item_equivalencias_ooe_item_id_fkey"
            columns: ["ooe_item_id"]
            isOneToOne: false
            referencedRelation: "inv_ooe_itens"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_ooe_itens: {
        Row: {
          apresentacao_solicitada: string | null
          cancelado_em: string | null
          cancelado_por: string | null
          categoria_solicitada: string | null
          concentracao_solicitada: string | null
          conformidade_pad: string | null
          conversao_fator_aplicado: number | null
          conversao_origem: string | null
          conversao_status: string | null
          created_at: string
          descricao_original: string | null
          devolvido_administrativo_em: string | null
          devolvido_administrativo_por: string | null
          dispensada_em: string | null
          documento_id: string | null
          em_rota_em: string | null
          especificacao_solicitada: string | null
          fefo_aprovado_em: string | null
          fefo_aprovado_por: string | null
          fefo_justificativa: string | null
          forma_solicitada: string | null
          id: string
          incluido_em: string | null
          incluido_por: string | null
          item_id: string | null
          lote_id: string | null
          motivo_cancelamento: string | null
          motivo_devolucao_administrativo: string | null
          motivo_divergencia: string | null
          motivo_inclusao: string | null
          observacoes: string | null
          ooe_id: string
          origem_item: string
          pad_item_id: string | null
          pad_justificativa: string | null
          quantidade_atendida: number | null
          quantidade_dispensar: number | null
          quantidade_entregue: number | null
          quantidade_separada: number | null
          quantidade_solicitada: number
          recebida_em: string | null
          receita_id: string | null
          reserva_id: string | null
          status_atendimento: string
          status_vinculacao: string
          tipo_linha: string | null
          unidade_estoque_referencia: string | null
          unidade_solicitada: string | null
          updated_at: string
          vinculado_em: string | null
          vinculado_por: string | null
        }
        ComputedFields: never
        Insert: {
          apresentacao_solicitada?: string | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          categoria_solicitada?: string | null
          concentracao_solicitada?: string | null
          conformidade_pad?: string | null
          conversao_fator_aplicado?: number | null
          conversao_origem?: string | null
          conversao_status?: string | null
          created_at?: string
          descricao_original?: string | null
          devolvido_administrativo_em?: string | null
          devolvido_administrativo_por?: string | null
          dispensada_em?: string | null
          documento_id?: string | null
          em_rota_em?: string | null
          especificacao_solicitada?: string | null
          fefo_aprovado_em?: string | null
          fefo_aprovado_por?: string | null
          fefo_justificativa?: string | null
          forma_solicitada?: string | null
          id?: string
          incluido_em?: string | null
          incluido_por?: string | null
          item_id?: string | null
          lote_id?: string | null
          motivo_cancelamento?: string | null
          motivo_devolucao_administrativo?: string | null
          motivo_divergencia?: string | null
          motivo_inclusao?: string | null
          observacoes?: string | null
          ooe_id: string
          origem_item?: string
          pad_item_id?: string | null
          pad_justificativa?: string | null
          quantidade_atendida?: number | null
          quantidade_dispensar?: number | null
          quantidade_entregue?: number | null
          quantidade_separada?: number | null
          quantidade_solicitada: number
          recebida_em?: string | null
          receita_id?: string | null
          reserva_id?: string | null
          status_atendimento?: string
          status_vinculacao?: string
          tipo_linha?: string | null
          unidade_estoque_referencia?: string | null
          unidade_solicitada?: string | null
          updated_at?: string
          vinculado_em?: string | null
          vinculado_por?: string | null
        }
        Update: {
          apresentacao_solicitada?: string | null
          cancelado_em?: string | null
          cancelado_por?: string | null
          categoria_solicitada?: string | null
          concentracao_solicitada?: string | null
          conformidade_pad?: string | null
          conversao_fator_aplicado?: number | null
          conversao_origem?: string | null
          conversao_status?: string | null
          created_at?: string
          descricao_original?: string | null
          devolvido_administrativo_em?: string | null
          devolvido_administrativo_por?: string | null
          dispensada_em?: string | null
          documento_id?: string | null
          em_rota_em?: string | null
          especificacao_solicitada?: string | null
          fefo_aprovado_em?: string | null
          fefo_aprovado_por?: string | null
          fefo_justificativa?: string | null
          forma_solicitada?: string | null
          id?: string
          incluido_em?: string | null
          incluido_por?: string | null
          item_id?: string | null
          lote_id?: string | null
          motivo_cancelamento?: string | null
          motivo_devolucao_administrativo?: string | null
          motivo_divergencia?: string | null
          motivo_inclusao?: string | null
          observacoes?: string | null
          ooe_id?: string
          origem_item?: string
          pad_item_id?: string | null
          pad_justificativa?: string | null
          quantidade_atendida?: number | null
          quantidade_dispensar?: number | null
          quantidade_entregue?: number | null
          quantidade_separada?: number | null
          quantidade_solicitada?: number
          recebida_em?: string | null
          receita_id?: string | null
          reserva_id?: string | null
          status_atendimento?: string
          status_vinculacao?: string
          tipo_linha?: string | null
          unidade_estoque_referencia?: string | null
          unidade_solicitada?: string | null
          updated_at?: string
          vinculado_em?: string | null
          vinculado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_ooe_itens_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_ooe_id_fkey"
            columns: ["ooe_id"]
            isOneToOne: false
            referencedRelation: "inv_ooe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_pad_item_id_fkey"
            columns: ["pad_item_id"]
            isOneToOne: false
            referencedRelation: "pad_itens_previstos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_receita_id_fkey"
            columns: ["receita_id"]
            isOneToOne: false
            referencedRelation: "farmacia_receitas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_ooe_itens_reserva_id_fkey"
            columns: ["reserva_id"]
            isOneToOne: false
            referencedRelation: "inv_reservas"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_recall_eventos: {
        Row: {
          autor: string | null
          created_at: string
          descricao: string | null
          id: string
          metadata: Json | null
          paciente_id: string | null
          quantidade: number | null
          recall_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          autor?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          metadata?: Json | null
          paciente_id?: string | null
          quantidade?: number | null
          recall_id: string
          tipo: string
        }
        Update: {
          autor?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          metadata?: Json | null
          paciente_id?: string | null
          quantidade?: number | null
          recall_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "inv_recall_eventos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_recall_eventos_recall_id_fkey"
            columns: ["recall_id"]
            isOneToOne: false
            referencedRelation: "inv_recalls"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_recall_pacientes: {
        Row: {
          contato_em: string | null
          contato_meio: string | null
          contato_responsavel: string | null
          created_at: string
          id: string
          observacoes: string | null
          paciente_id: string
          qtd_devolvida: number
          qtd_entregue: number
          qtd_recolhida: number
          qtd_saldo_estimado: number
          recall_id: string
          retorno_em: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contato_em?: string | null
          contato_meio?: string | null
          contato_responsavel?: string | null
          created_at?: string
          id?: string
          observacoes?: string | null
          paciente_id: string
          qtd_devolvida?: number
          qtd_entregue?: number
          qtd_recolhida?: number
          qtd_saldo_estimado?: number
          recall_id: string
          retorno_em?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          contato_em?: string | null
          contato_meio?: string | null
          contato_responsavel?: string | null
          created_at?: string
          id?: string
          observacoes?: string | null
          paciente_id?: string
          qtd_devolvida?: number
          qtd_entregue?: number
          qtd_recolhida?: number
          qtd_saldo_estimado?: number
          recall_id?: string
          retorno_em?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inv_recall_pacientes_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_recall_pacientes_recall_id_fkey"
            columns: ["recall_id"]
            isOneToOne: false
            referencedRelation: "inv_recalls"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_recalls: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          concluido_em: string | null
          created_at: string
          created_by: string
          deleted_at: string | null
          descricao: string | null
          destinacao_final: string | null
          documento_anvisa: string | null
          id: string
          lote_id: string
          motivo: string
          numero: string
          origem: string | null
          pacientes_afetados: number | null
          prazo_conclusao: string | null
          qtd_pendente: number | null
          qtd_recebida: number | null
          qtd_recolhida: number | null
          responsavel_id: string | null
          severidade: Database["public"]["Enums"]["recall_severidade"] | null
          snapshot: Json | null
          status: Database["public"]["Enums"]["recall_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          concluido_em?: string | null
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          descricao?: string | null
          destinacao_final?: string | null
          documento_anvisa?: string | null
          id?: string
          lote_id: string
          motivo: string
          numero?: string
          origem?: string | null
          pacientes_afetados?: number | null
          prazo_conclusao?: string | null
          qtd_pendente?: number | null
          qtd_recebida?: number | null
          qtd_recolhida?: number | null
          responsavel_id?: string | null
          severidade?: Database["public"]["Enums"]["recall_severidade"] | null
          snapshot?: Json | null
          status?: Database["public"]["Enums"]["recall_status"]
          updated_at?: string
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          concluido_em?: string | null
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          descricao?: string | null
          destinacao_final?: string | null
          documento_anvisa?: string | null
          id?: string
          lote_id?: string
          motivo?: string
          numero?: string
          origem?: string | null
          pacientes_afetados?: number | null
          prazo_conclusao?: string | null
          qtd_pendente?: number | null
          qtd_recebida?: number | null
          qtd_recolhida?: number | null
          responsavel_id?: string | null
          severidade?: Database["public"]["Enums"]["recall_severidade"] | null
          snapshot?: Json | null
          status?: Database["public"]["Enums"]["recall_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inv_recalls_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_recalls_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_recalls_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_recalls_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_recalls_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_recalls_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_recebimentos: {
        Row: {
          aceite: string
          condicao_embalagem: string | null
          created_at: string
          created_by: string | null
          divergencias: NonNullable<Json>
          fornecedor_id: string | null
          fotos: NonNullable<Json>
          id: string
          item_id: string
          lote_id: string
          nota_fiscal: string | null
          observacoes: string | null
          quantidade_conferida: number | null
          quantidade_recebida: number
          recebido_em: string
          responsavel_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aceite?: string
          condicao_embalagem?: string | null
          created_at?: string
          created_by?: string | null
          divergencias?: NonNullable<Json>
          fornecedor_id?: string | null
          fotos?: NonNullable<Json>
          id?: string
          item_id: string
          lote_id: string
          nota_fiscal?: string | null
          observacoes?: string | null
          quantidade_conferida?: number | null
          quantidade_recebida: number
          recebido_em?: string
          responsavel_id?: string | null
          updated_at?: string
        }
        Update: {
          aceite?: string
          condicao_embalagem?: string | null
          created_at?: string
          created_by?: string | null
          divergencias?: NonNullable<Json>
          fornecedor_id?: string | null
          fotos?: NonNullable<Json>
          id?: string
          item_id?: string
          lote_id?: string
          nota_fiscal?: string | null
          observacoes?: string | null
          quantidade_conferida?: number | null
          quantidade_recebida?: number
          recebido_em?: string
          responsavel_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inv_recebimentos_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_recebimentos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_recebimentos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_recebimentos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_recebimentos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_recebimentos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_recebimentos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_recebimentos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_recebimentos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_recebimentos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_recebimentos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_recebimentos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_recebimentos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_reservas: {
        Row: {
          almoxarifado_id: string
          consumida_em: string | null
          created_at: string
          created_by: string | null
          id: string
          item_id: string
          liberada_em: string | null
          lote_id: string | null
          motivo_liberacao: string | null
          observacoes: string | null
          paciente_id: string | null
          pad_id: string | null
          prescricao_id: string | null
          quantidade: number
          status: Database["public"]["Enums"]["inv_reserva_status"]
          updated_at: string
          updated_by: string | null
          valida_ate: string | null
        }
        ComputedFields: never
        Insert: {
          almoxarifado_id: string
          consumida_em?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          item_id: string
          liberada_em?: string | null
          lote_id?: string | null
          motivo_liberacao?: string | null
          observacoes?: string | null
          paciente_id?: string | null
          pad_id?: string | null
          prescricao_id?: string | null
          quantidade: number
          status?: Database["public"]["Enums"]["inv_reserva_status"]
          updated_at?: string
          updated_by?: string | null
          valida_ate?: string | null
        }
        Update: {
          almoxarifado_id?: string
          consumida_em?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          item_id?: string
          liberada_em?: string | null
          lote_id?: string | null
          motivo_liberacao?: string | null
          observacoes?: string | null
          paciente_id?: string | null
          pad_id?: string | null
          prescricao_id?: string | null
          quantidade?: number
          status?: Database["public"]["Enums"]["inv_reserva_status"]
          updated_at?: string
          updated_by?: string | null
          valida_ate?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_reservas_almoxarifado_id_fkey"
            columns: ["almoxarifado_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_reservas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_reservas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_reservas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_reservas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_reservas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_reservas_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_reservas_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_reservas_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_reservas_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_reservas_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_reservas_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_reservas_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_reservas_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_reservas_pad_id_fkey"
            columns: ["pad_id"]
            isOneToOne: false
            referencedRelation: "pads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_reservas_prescricao_id_fkey"
            columns: ["prescricao_id"]
            isOneToOne: false
            referencedRelation: "adm_prescricoes"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_saldos: {
        Row: {
          almoxarifado_id: string
          id: string
          item_id: string
          localizacao_logica: Database["public"]["Enums"]["saldo_localizacao_logica"]
          lote_id: string | null
          quantidade: number
          quantidade_reservada: number
          updated_at: string
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          almoxarifado_id: string
          id?: string
          item_id: string
          localizacao_logica?: Database["public"]["Enums"]["saldo_localizacao_logica"]
          lote_id?: string | null
          quantidade?: number
          quantidade_reservada?: number
          updated_at?: string
          valor_total?: number
        }
        Update: {
          almoxarifado_id?: string
          id?: string
          item_id?: string
          localizacao_logica?: Database["public"]["Enums"]["saldo_localizacao_logica"]
          lote_id?: string | null
          quantidade?: number
          quantidade_reservada?: number
          updated_at?: string
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "inv_saldos_almoxarifado_id_fkey"
            columns: ["almoxarifado_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
        ]
      }
      inv_transito: {
        Row: {
          almoxarifado_origem: string
          created_at: string
          created_by: string | null
          em_rota_em: string
          id: string
          item_id: string
          lote_id: string | null
          observacoes: string | null
          ooe_id: string
          ooe_item_id: string
          paciente_id: string | null
          quantidade: number
          recebido_em: string | null
          recebimento_movimentacao_id: string | null
          saida_movimentacao_id: string | null
          status: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          almoxarifado_origem: string
          created_at?: string
          created_by?: string | null
          em_rota_em?: string
          id?: string
          item_id: string
          lote_id?: string | null
          observacoes?: string | null
          ooe_id: string
          ooe_item_id: string
          paciente_id?: string | null
          quantidade: number
          recebido_em?: string | null
          recebimento_movimentacao_id?: string | null
          saida_movimentacao_id?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          almoxarifado_origem?: string
          created_at?: string
          created_by?: string | null
          em_rota_em?: string
          id?: string
          item_id?: string
          lote_id?: string | null
          observacoes?: string | null
          ooe_id?: string
          ooe_item_id?: string
          paciente_id?: string | null
          quantidade?: number
          recebido_em?: string | null
          recebimento_movimentacao_id?: string | null
          saida_movimentacao_id?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_transito_almoxarifado_origem_fkey"
            columns: ["almoxarifado_origem"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_transito_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_transito_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_transito_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_transito_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_transito_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_transito_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_transito_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_transito_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_transito_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_transito_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_transito_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_transito_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_transito_ooe_id_fkey"
            columns: ["ooe_id"]
            isOneToOne: false
            referencedRelation: "inv_ooe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_transito_ooe_item_id_fkey"
            columns: ["ooe_item_id"]
            isOneToOne: false
            referencedRelation: "inv_ooe_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_transito_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_transito_recebimento_movimentacao_id_fkey"
            columns: ["recebimento_movimentacao_id"]
            isOneToOne: false
            referencedRelation: "inv_movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_transito_saida_movimentacao_id_fkey"
            columns: ["saida_movimentacao_id"]
            isOneToOne: false
            referencedRelation: "inv_movimentacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs_execucoes_log: {
        Row: {
          data_execucao: string
          erro: string | null
          id: string
          iniciado_em: string
          itens_afetados: NonNullable<Json>
          job: string
          ok: boolean | null
          terminou_em: string | null
        }
        ComputedFields: never
        Insert: {
          data_execucao?: string
          erro?: string | null
          id?: string
          iniciado_em?: string
          itens_afetados?: NonNullable<Json>
          job: string
          ok?: boolean | null
          terminou_em?: string | null
        }
        Update: {
          data_execucao?: string
          erro?: string | null
          id?: string
          iniciado_em?: string
          itens_afetados?: NonNullable<Json>
          job?: string
          ok?: boolean | null
          terminou_em?: string | null
        }
        Relationships: []
      }
      maintenances: {
        Row: {
          anexos: NonNullable<Json>
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          checklist_liberacao: Json | null
          codigo: string | null
          codigo_os: string | null
          cost: number | null
          created_at: string
          created_by: string | null
          custo_mao_obra: number | null
          custo_pecas: number | null
          custo_total: number | null
          data_abertura: string
          data_conclusao: string | null
          data_indisponibilidade: string | null
          data_inicio: string | null
          data_liberacao: string | null
          data_prevista: string | null
          deleted_at: string | null
          description: string | null
          diagnostico: string | null
          document_url: string | null
          equipamento_substituto_id: string | null
          equipment_id: string
          fornecedor_id: string | null
          horas_tecnicas: number | null
          id: string
          impacto_assistencial: string | null
          interditar_equipamento: boolean
          liberacao_checklist: Json | null
          liberado_por: string | null
          maintenance_date: string
          maintenance_type: string
          motivo_reabertura: string | null
          next_maintenance_date: string | null
          observacoes: string | null
          origem: string
          origem_id: string | null
          paciente_id: string | null
          periodicidade_dias: number | null
          periodicidade_meses: number | null
          plano_acao_aprovado_em: string | null
          plano_acao_aprovado_por: string | null
          plano_acao_prazo: string | null
          plano_acao_responsavel_id: string | null
          plano_acao_texto: string | null
          prioridade: string
          problema_relatado: string | null
          reaberta_em: string | null
          reaberta_por: string | null
          responsible: string | null
          servico_executado: string | null
          situacao: string
          solicitante: string | null
          tecnico_responsavel: string | null
          tempo_parada_ajustado_em: string | null
          tempo_parada_ajustado_por: string | null
          tempo_parada_horas: number | null
          tempo_parada_manual: boolean
          unidade_setor: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          checklist_liberacao?: Json | null
          codigo?: string | null
          codigo_os?: string | null
          cost?: number | null
          created_at?: string
          created_by?: string | null
          custo_mao_obra?: number | null
          custo_pecas?: number | null
          custo_total?: number | null
          data_abertura?: string
          data_conclusao?: string | null
          data_indisponibilidade?: string | null
          data_inicio?: string | null
          data_liberacao?: string | null
          data_prevista?: string | null
          deleted_at?: string | null
          description?: string | null
          diagnostico?: string | null
          document_url?: string | null
          equipamento_substituto_id?: string | null
          equipment_id: string
          fornecedor_id?: string | null
          horas_tecnicas?: number | null
          id?: string
          impacto_assistencial?: string | null
          interditar_equipamento?: boolean
          liberacao_checklist?: Json | null
          liberado_por?: string | null
          maintenance_date: string
          maintenance_type: string
          motivo_reabertura?: string | null
          next_maintenance_date?: string | null
          observacoes?: string | null
          origem?: string
          origem_id?: string | null
          paciente_id?: string | null
          periodicidade_dias?: number | null
          periodicidade_meses?: number | null
          plano_acao_aprovado_em?: string | null
          plano_acao_aprovado_por?: string | null
          plano_acao_prazo?: string | null
          plano_acao_responsavel_id?: string | null
          plano_acao_texto?: string | null
          prioridade?: string
          problema_relatado?: string | null
          reaberta_em?: string | null
          reaberta_por?: string | null
          responsible?: string | null
          servico_executado?: string | null
          situacao?: string
          solicitante?: string | null
          tecnico_responsavel?: string | null
          tempo_parada_ajustado_em?: string | null
          tempo_parada_ajustado_por?: string | null
          tempo_parada_horas?: number | null
          tempo_parada_manual?: boolean
          unidade_setor?: string | null
          updated_at?: string
        }
        Update: {
          anexos?: NonNullable<Json>
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          checklist_liberacao?: Json | null
          codigo?: string | null
          codigo_os?: string | null
          cost?: number | null
          created_at?: string
          created_by?: string | null
          custo_mao_obra?: number | null
          custo_pecas?: number | null
          custo_total?: number | null
          data_abertura?: string
          data_conclusao?: string | null
          data_indisponibilidade?: string | null
          data_inicio?: string | null
          data_liberacao?: string | null
          data_prevista?: string | null
          deleted_at?: string | null
          description?: string | null
          diagnostico?: string | null
          document_url?: string | null
          equipamento_substituto_id?: string | null
          equipment_id?: string
          fornecedor_id?: string | null
          horas_tecnicas?: number | null
          id?: string
          impacto_assistencial?: string | null
          interditar_equipamento?: boolean
          liberacao_checklist?: Json | null
          liberado_por?: string | null
          maintenance_date?: string
          maintenance_type?: string
          motivo_reabertura?: string | null
          next_maintenance_date?: string | null
          observacoes?: string | null
          origem?: string
          origem_id?: string | null
          paciente_id?: string | null
          periodicidade_dias?: number | null
          periodicidade_meses?: number | null
          plano_acao_aprovado_em?: string | null
          plano_acao_aprovado_por?: string | null
          plano_acao_prazo?: string | null
          plano_acao_responsavel_id?: string | null
          plano_acao_texto?: string | null
          prioridade?: string
          problema_relatado?: string | null
          reaberta_em?: string | null
          reaberta_por?: string | null
          responsible?: string | null
          servico_executado?: string | null
          situacao?: string
          solicitante?: string | null
          tecnico_responsavel?: string | null
          tempo_parada_ajustado_em?: string | null
          tempo_parada_ajustado_por?: string | null
          tempo_parada_horas?: number | null
          tempo_parada_manual?: boolean
          unidade_setor?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "maintenances_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenances_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "maintenances_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "maintenances_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maintenances_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      movimentacoes: {
        Row: {
          acessorios: NonNullable<Json>
          anexos: NonNullable<Json>
          assinatura_url: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          checklist_entrega: Json | null
          checklist_retorno: Json | null
          codigo_mov: string | null
          comprovante_url: string | null
          condicao_retorno: Json | null
          condicao_saida: Json | null
          consumo_previsto: number | null
          created_at: string
          created_by: string | null
          data_movimentacao: string
          data_prevista_recebimento: string | null
          data_prevista_retorno: string | null
          data_retorno_efetivo: string | null
          destino: string | null
          destino_label: string | null
          destino_tipo: string | null
          dispensacao_id: string | null
          equipamento_id: string
          excecao_aprovado_por: string | null
          excecao_justificativa: string | null
          fornecedor_id: string | null
          fotos: NonNullable<Json>
          higienizacao_confirmada: boolean
          id: string
          idempotency_key: string | null
          motivo: string | null
          movimentacao_pai: string | null
          observacoes: string | null
          orientacoes: string | null
          origem: string | null
          origem_label: string | null
          origem_tipo: string | null
          paciente_id: string | null
          pad_id: string | null
          periodicidade_dias: number | null
          proxima_reposicao: string | null
          recebedor_documento: string | null
          recebedor_nome: string | null
          responsavel: string | null
          responsavel_entrega: string | null
          responsavel_recebimento: string | null
          saldo_previsto: number | null
          setor: string | null
          situacao_abastecimento:
            | Database["public"]["Enums"]["abastecimento_situacao"]
            | null
          status: Database["public"]["Enums"]["movimentacao_status"]
          termo_numero: string | null
          termo_pdf_url: string | null
          tipo: Database["public"]["Enums"]["movimentacao_tipo"]
          unidade: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          acessorios?: NonNullable<Json>
          anexos?: NonNullable<Json>
          assinatura_url?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          checklist_entrega?: Json | null
          checklist_retorno?: Json | null
          codigo_mov?: string | null
          comprovante_url?: string | null
          condicao_retorno?: Json | null
          condicao_saida?: Json | null
          consumo_previsto?: number | null
          created_at?: string
          created_by?: string | null
          data_movimentacao?: string
          data_prevista_recebimento?: string | null
          data_prevista_retorno?: string | null
          data_retorno_efetivo?: string | null
          destino?: string | null
          destino_label?: string | null
          destino_tipo?: string | null
          dispensacao_id?: string | null
          equipamento_id: string
          excecao_aprovado_por?: string | null
          excecao_justificativa?: string | null
          fornecedor_id?: string | null
          fotos?: NonNullable<Json>
          higienizacao_confirmada?: boolean
          id?: string
          idempotency_key?: string | null
          motivo?: string | null
          movimentacao_pai?: string | null
          observacoes?: string | null
          orientacoes?: string | null
          origem?: string | null
          origem_label?: string | null
          origem_tipo?: string | null
          paciente_id?: string | null
          pad_id?: string | null
          periodicidade_dias?: number | null
          proxima_reposicao?: string | null
          recebedor_documento?: string | null
          recebedor_nome?: string | null
          responsavel?: string | null
          responsavel_entrega?: string | null
          responsavel_recebimento?: string | null
          saldo_previsto?: number | null
          setor?: string | null
          situacao_abastecimento?:
            | Database["public"]["Enums"]["abastecimento_situacao"]
            | null
          status?: Database["public"]["Enums"]["movimentacao_status"]
          termo_numero?: string | null
          termo_pdf_url?: string | null
          tipo: Database["public"]["Enums"]["movimentacao_tipo"]
          unidade?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          acessorios?: NonNullable<Json>
          anexos?: NonNullable<Json>
          assinatura_url?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          checklist_entrega?: Json | null
          checklist_retorno?: Json | null
          codigo_mov?: string | null
          comprovante_url?: string | null
          condicao_retorno?: Json | null
          condicao_saida?: Json | null
          consumo_previsto?: number | null
          created_at?: string
          created_by?: string | null
          data_movimentacao?: string
          data_prevista_recebimento?: string | null
          data_prevista_retorno?: string | null
          data_retorno_efetivo?: string | null
          destino?: string | null
          destino_label?: string | null
          destino_tipo?: string | null
          dispensacao_id?: string | null
          equipamento_id?: string
          excecao_aprovado_por?: string | null
          excecao_justificativa?: string | null
          fornecedor_id?: string | null
          fotos?: NonNullable<Json>
          higienizacao_confirmada?: boolean
          id?: string
          idempotency_key?: string | null
          motivo?: string | null
          movimentacao_pai?: string | null
          observacoes?: string | null
          orientacoes?: string | null
          origem?: string | null
          origem_label?: string | null
          origem_tipo?: string | null
          paciente_id?: string | null
          pad_id?: string | null
          periodicidade_dias?: number | null
          proxima_reposicao?: string | null
          recebedor_documento?: string | null
          recebedor_nome?: string | null
          responsavel?: string | null
          responsavel_entrega?: string | null
          responsavel_recebimento?: string | null
          saldo_previsto?: number | null
          setor?: string | null
          situacao_abastecimento?:
            | Database["public"]["Enums"]["abastecimento_situacao"]
            | null
          status?: Database["public"]["Enums"]["movimentacao_status"]
          termo_numero?: string | null
          termo_pdf_url?: string | null
          tipo?: Database["public"]["Enums"]["movimentacao_tipo"]
          unidade?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "movimentacoes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "movimentacoes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "movimentacoes_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_movimentacao_pai_fkey"
            columns: ["movimentacao_pai"]
            isOneToOne: false
            referencedRelation: "movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_movimentacao_pai_fkey"
            columns: ["movimentacao_pai"]
            isOneToOne: false
            referencedRelation: "vw_movimentacoes_pendencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_pad_fk"
            columns: ["pad_id"]
            isOneToOne: false
            referencedRelation: "pads"
            referencedColumns: ["id"]
          },
        ]
      }
      nao_conformidades: {
        Row: {
          acao_imediata: string | null
          acompanhamento: string | null
          anexos: Json | null
          auditoria_id: string | null
          causa_imediata: string | null
          causa_provavel: string | null
          causa_raiz: string | null
          classificacao: string | null
          classificacao_tipo:
            | Database["public"]["Enums"]["nc_classificacao"]
            | null
          created_at: string
          created_by: string | null
          criticidade: Database["public"]["Enums"]["criticidade"]
          data_conclusao: string | null
          data_deteccao: string | null
          data_ocorrencia: string | null
          descricao: string | null
          documento_id: string | null
          equipamento_id: string | null
          evidencias: Json | null
          fornecedor_id: string | null
          gravidade: Database["public"]["Enums"]["nc_gravidade"] | null
          id: string
          impacto: string | null
          item_id: string | null
          lote_id: string | null
          metodologia_causa_raiz: string | null
          numero: string | null
          ocorrencia_id: string | null
          ooe_id: string | null
          origem: string | null
          origem_tipo: Database["public"]["Enums"]["nc_origem_tipo"] | null
          paciente_id: string | null
          plano_acao: string | null
          prazo: string | null
          reincidencia_de_id: string | null
          reincidente: boolean
          responsavel: string | null
          setor: string | null
          solicitacao_emerg_id: string | null
          status: Database["public"]["Enums"]["nc_status"]
          titulo: string
          updated_at: string
          updated_by: string | null
          verificacao_data: string | null
          verificacao_observacao: string | null
          verificacao_status:
            | Database["public"]["Enums"]["nc_verificacao_status"]
            | null
        }
        ComputedFields: never
        Insert: {
          acao_imediata?: string | null
          acompanhamento?: string | null
          anexos?: Json | null
          auditoria_id?: string | null
          causa_imediata?: string | null
          causa_provavel?: string | null
          causa_raiz?: string | null
          classificacao?: string | null
          classificacao_tipo?:
            | Database["public"]["Enums"]["nc_classificacao"]
            | null
          created_at?: string
          created_by?: string | null
          criticidade?: Database["public"]["Enums"]["criticidade"]
          data_conclusao?: string | null
          data_deteccao?: string | null
          data_ocorrencia?: string | null
          descricao?: string | null
          documento_id?: string | null
          equipamento_id?: string | null
          evidencias?: Json | null
          fornecedor_id?: string | null
          gravidade?: Database["public"]["Enums"]["nc_gravidade"] | null
          id?: string
          impacto?: string | null
          item_id?: string | null
          lote_id?: string | null
          metodologia_causa_raiz?: string | null
          numero?: string | null
          ocorrencia_id?: string | null
          ooe_id?: string | null
          origem?: string | null
          origem_tipo?: Database["public"]["Enums"]["nc_origem_tipo"] | null
          paciente_id?: string | null
          plano_acao?: string | null
          prazo?: string | null
          reincidencia_de_id?: string | null
          reincidente?: boolean
          responsavel?: string | null
          setor?: string | null
          solicitacao_emerg_id?: string | null
          status?: Database["public"]["Enums"]["nc_status"]
          titulo: string
          updated_at?: string
          updated_by?: string | null
          verificacao_data?: string | null
          verificacao_observacao?: string | null
          verificacao_status?:
            | Database["public"]["Enums"]["nc_verificacao_status"]
            | null
        }
        Update: {
          acao_imediata?: string | null
          acompanhamento?: string | null
          anexos?: Json | null
          auditoria_id?: string | null
          causa_imediata?: string | null
          causa_provavel?: string | null
          causa_raiz?: string | null
          classificacao?: string | null
          classificacao_tipo?:
            | Database["public"]["Enums"]["nc_classificacao"]
            | null
          created_at?: string
          created_by?: string | null
          criticidade?: Database["public"]["Enums"]["criticidade"]
          data_conclusao?: string | null
          data_deteccao?: string | null
          data_ocorrencia?: string | null
          descricao?: string | null
          documento_id?: string | null
          equipamento_id?: string | null
          evidencias?: Json | null
          fornecedor_id?: string | null
          gravidade?: Database["public"]["Enums"]["nc_gravidade"] | null
          id?: string
          impacto?: string | null
          item_id?: string | null
          lote_id?: string | null
          metodologia_causa_raiz?: string | null
          numero?: string | null
          ocorrencia_id?: string | null
          ooe_id?: string | null
          origem?: string | null
          origem_tipo?: Database["public"]["Enums"]["nc_origem_tipo"] | null
          paciente_id?: string | null
          plano_acao?: string | null
          prazo?: string | null
          reincidencia_de_id?: string | null
          reincidente?: boolean
          responsavel?: string | null
          setor?: string | null
          solicitacao_emerg_id?: string | null
          status?: Database["public"]["Enums"]["nc_status"]
          titulo?: string
          updated_at?: string
          updated_by?: string | null
          verificacao_data?: string | null
          verificacao_observacao?: string | null
          verificacao_status?:
            | Database["public"]["Enums"]["nc_verificacao_status"]
            | null
        }
        Relationships: [
          {
            foreignKeyName: "nao_conformidades_auditoria_id_fkey"
            columns: ["auditoria_id"]
            isOneToOne: false
            referencedRelation: "auditorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nao_conformidades_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nao_conformidades_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nao_conformidades_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "nao_conformidades_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "nao_conformidades_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nao_conformidades_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nao_conformidades_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nao_conformidades_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nao_conformidades_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "nao_conformidades_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "nao_conformidades_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "nao_conformidades_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nao_conformidades_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "nao_conformidades_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "nao_conformidades_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "nao_conformidades_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nao_conformidades_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nao_conformidades_ocorrencia_id_fkey"
            columns: ["ocorrencia_id"]
            isOneToOne: false
            referencedRelation: "ocorrencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nao_conformidades_ooe_id_fkey"
            columns: ["ooe_id"]
            isOneToOne: false
            referencedRelation: "inv_ooe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nao_conformidades_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nao_conformidades_reincidencia_de_id_fkey"
            columns: ["reincidencia_de_id"]
            isOneToOne: false
            referencedRelation: "nao_conformidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nao_conformidades_solicitacao_emerg_id_fkey"
            columns: ["solicitacao_emerg_id"]
            isOneToOne: false
            referencedRelation: "solicitacoes_emergenciais"
            referencedColumns: ["id"]
          },
        ]
      }
      nc_acoes: {
        Row: {
          concluida_em: string | null
          created_at: string
          created_by: string | null
          descricao: string | null
          evidencia_url: string | null
          id: string
          nc_id: string
          observacao: string | null
          ordem: number
          prazo: string | null
          responsavel: string | null
          status: Database["public"]["Enums"]["nc_acao_status"]
          titulo: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          concluida_em?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          evidencia_url?: string | null
          id?: string
          nc_id: string
          observacao?: string | null
          ordem?: number
          prazo?: string | null
          responsavel?: string | null
          status?: Database["public"]["Enums"]["nc_acao_status"]
          titulo: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          concluida_em?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          evidencia_url?: string | null
          id?: string
          nc_id?: string
          observacao?: string | null
          ordem?: number
          prazo?: string | null
          responsavel?: string | null
          status?: Database["public"]["Enums"]["nc_acao_status"]
          titulo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nc_acoes_nc_id_fkey"
            columns: ["nc_id"]
            isOneToOne: false
            referencedRelation: "nao_conformidades"
            referencedColumns: ["id"]
          },
        ]
      }
      nc_eventos: {
        Row: {
          autor: string | null
          created_at: string
          descricao: string | null
          id: string
          metadata: Json | null
          nc_id: string
          status_anterior: Database["public"]["Enums"]["nc_status"] | null
          status_novo: Database["public"]["Enums"]["nc_status"] | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          autor?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          metadata?: Json | null
          nc_id: string
          status_anterior?: Database["public"]["Enums"]["nc_status"] | null
          status_novo?: Database["public"]["Enums"]["nc_status"] | null
          tipo: string
        }
        Update: {
          autor?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          metadata?: Json | null
          nc_id?: string
          status_anterior?: Database["public"]["Enums"]["nc_status"] | null
          status_novo?: Database["public"]["Enums"]["nc_status"] | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "nc_eventos_nc_id_fkey"
            columns: ["nc_id"]
            isOneToOne: false
            referencedRelation: "nao_conformidades"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes: {
        Row: {
          categoria: string
          chave_dedupe: string | null
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          lida: boolean
          link: string | null
          mensagem: string | null
          prazo: string | null
          titulo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categoria: string
          chave_dedupe?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          lida?: boolean
          link?: string | null
          mensagem?: string | null
          prazo?: string | null
          titulo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          categoria?: string
          chave_dedupe?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          lida?: boolean
          link?: string | null
          mensagem?: string | null
          prazo?: string | null
          titulo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ocorrencias: {
        Row: {
          acao_corretiva: string | null
          anexos: Json | null
          created_at: string
          created_by: string | null
          criticidade: Database["public"]["Enums"]["criticidade"]
          data_conclusao: string | null
          data_ocorrencia: string
          descricao: string | null
          equipamento_id: string | null
          id: string
          investigacao: string | null
          paciente_id: string | null
          responsavel: string | null
          status: Database["public"]["Enums"]["nc_status"]
          tipo: Database["public"]["Enums"]["ocorrencia_tipo"]
          titulo: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          acao_corretiva?: string | null
          anexos?: Json | null
          created_at?: string
          created_by?: string | null
          criticidade?: Database["public"]["Enums"]["criticidade"]
          data_conclusao?: string | null
          data_ocorrencia?: string
          descricao?: string | null
          equipamento_id?: string | null
          id?: string
          investigacao?: string | null
          paciente_id?: string | null
          responsavel?: string | null
          status?: Database["public"]["Enums"]["nc_status"]
          tipo: Database["public"]["Enums"]["ocorrencia_tipo"]
          titulo: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          acao_corretiva?: string | null
          anexos?: Json | null
          created_at?: string
          created_by?: string | null
          criticidade?: Database["public"]["Enums"]["criticidade"]
          data_conclusao?: string | null
          data_ocorrencia?: string
          descricao?: string | null
          equipamento_id?: string | null
          id?: string
          investigacao?: string | null
          paciente_id?: string | null
          responsavel?: string | null
          status?: Database["public"]["Enums"]["nc_status"]
          tipo?: Database["public"]["Enums"]["ocorrencia_tipo"]
          titulo?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ocorrencias_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "ocorrencias_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "ocorrencias_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      orientacao_topicos: {
        Row: {
          id: string
          observacao: string | null
          orientacao_id: string
          registrado_em: string | null
          registrado_por: string | null
          status: Database["public"]["Enums"]["orientacao_status"]
          topico: Database["public"]["Enums"]["orientacao_topico"]
        }
        ComputedFields: never
        Insert: {
          id?: string
          observacao?: string | null
          orientacao_id: string
          registrado_em?: string | null
          registrado_por?: string | null
          status?: Database["public"]["Enums"]["orientacao_status"]
          topico: Database["public"]["Enums"]["orientacao_topico"]
        }
        Update: {
          id?: string
          observacao?: string | null
          orientacao_id?: string
          registrado_em?: string | null
          registrado_por?: string | null
          status?: Database["public"]["Enums"]["orientacao_status"]
          topico?: Database["public"]["Enums"]["orientacao_topico"]
        }
        Relationships: [
          {
            foreignKeyName: "orientacao_topicos_orientacao_id_fkey"
            columns: ["orientacao_id"]
            isOneToOne: false
            referencedRelation: "orientacoes_entrega"
            referencedColumns: ["id"]
          },
        ]
      }
      orientacoes_entrega: {
        Row: {
          assinatura_path: string | null
          concluida: boolean
          concluida_em: string | null
          created_at: string
          created_by: string | null
          cuidador_documento: string | null
          cuidador_nome: string | null
          cuidador_vinculo: string | null
          equipamento_id: string | null
          id: string
          material_entregue: string | null
          movimentacao_id: string | null
          observacoes: string | null
          orientador_id: string | null
          paciente_id: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          assinatura_path?: string | null
          concluida?: boolean
          concluida_em?: string | null
          created_at?: string
          created_by?: string | null
          cuidador_documento?: string | null
          cuidador_nome?: string | null
          cuidador_vinculo?: string | null
          equipamento_id?: string | null
          id?: string
          material_entregue?: string | null
          movimentacao_id?: string | null
          observacoes?: string | null
          orientador_id?: string | null
          paciente_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          assinatura_path?: string | null
          concluida?: boolean
          concluida_em?: string | null
          created_at?: string
          created_by?: string | null
          cuidador_documento?: string | null
          cuidador_nome?: string | null
          cuidador_vinculo?: string | null
          equipamento_id?: string | null
          id?: string
          material_entregue?: string | null
          movimentacao_id?: string | null
          observacoes?: string | null
          orientador_id?: string | null
          paciente_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orientacoes_entrega_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orientacoes_entrega_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "orientacoes_entrega_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "orientacoes_entrega_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orientacoes_entrega_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: false
            referencedRelation: "vw_movimentacoes_pendencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orientacoes_entrega_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      os_pecas: {
        Row: {
          codigo: string | null
          created_at: string
          created_by: string | null
          descricao: string
          fornecedor_id: string | null
          id: string
          lote: string | null
          maintenance_id: string
          quantidade: number
          updated_at: string
          valor_total: number
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          descricao: string
          fornecedor_id?: string | null
          id?: string
          lote?: string | null
          maintenance_id: string
          quantidade?: number
          updated_at?: string
          valor_total?: number
          valor_unitario?: number
        }
        Update: {
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string
          fornecedor_id?: string | null
          id?: string
          lote?: string | null
          maintenance_id?: string
          quantidade?: number
          updated_at?: string
          valor_total?: number
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "os_pecas_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_pecas_maintenance_id_fkey"
            columns: ["maintenance_id"]
            isOneToOne: false
            referencedRelation: "maintenances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_pecas_maintenance_id_fkey"
            columns: ["maintenance_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["maintenance_id"]
          },
        ]
      }
      os_status_historico: {
        Row: {
          comentario: string | null
          created_at: string
          id: string
          maintenance_id: string
          situacao_anterior: string | null
          situacao_nova: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          comentario?: string | null
          created_at?: string
          id?: string
          maintenance_id: string
          situacao_anterior?: string | null
          situacao_nova: string
          usuario_id?: string | null
        }
        Update: {
          comentario?: string | null
          created_at?: string
          id?: string
          maintenance_id?: string
          situacao_anterior?: string | null
          situacao_nova?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "os_status_historico_maintenance_id_fkey"
            columns: ["maintenance_id"]
            isOneToOne: false
            referencedRelation: "maintenances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_status_historico_maintenance_id_fkey"
            columns: ["maintenance_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["maintenance_id"]
          },
        ]
      }
      paciente_documentos: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          metadados: Json | null
          mime: string | null
          nome: string
          origem: string
          paciente_id: string
          storage_path: string
          tamanho_bytes: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          metadados?: Json | null
          mime?: string | null
          nome: string
          origem?: string
          paciente_id: string
          storage_path: string
          tamanho_bytes?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          metadados?: Json | null
          mime?: string | null
          nome?: string
          origem?: string
          paciente_id?: string
          storage_path?: string
          tamanho_bytes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "paciente_documentos_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      paciente_inventario_config: {
        Row: {
          created_at: string
          created_by: string | null
          intervalo_dias: number
          observacoes: string | null
          paciente_id: string
          periodicidade: string
          proxima_atualizacao: string | null
          ultima_atualizacao: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          intervalo_dias?: number
          observacoes?: string | null
          paciente_id: string
          periodicidade?: string
          proxima_atualizacao?: string | null
          ultima_atualizacao?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          intervalo_dias?: number
          observacoes?: string | null
          paciente_id?: string
          periodicidade?: string
          proxima_atualizacao?: string | null
          ultima_atualizacao?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "paciente_inventario_config_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: true
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      pacientes: {
        Row: {
          ativo: boolean
          cidade: string | null
          codigo: string | null
          cpf: string | null
          created_at: string
          created_by: string | null
          data_nascimento: string | null
          email: string | null
          endereco: string | null
          foto_path: string | null
          id: string
          nome: string
          observacoes: string | null
          responsavel: string | null
          responsavel_telefone: string | null
          telefone: string | null
          uf: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cidade?: string | null
          codigo?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          data_nascimento?: string | null
          email?: string | null
          endereco?: string | null
          foto_path?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          responsavel?: string | null
          responsavel_telefone?: string | null
          telefone?: string | null
          uf?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          cidade?: string | null
          codigo?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          data_nascimento?: string | null
          email?: string | null
          endereco?: string | null
          foto_path?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          responsavel?: string | null
          responsavel_telefone?: string | null
          telefone?: string | null
          uf?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      pad_documentos_ia: {
        Row: {
          alertas: Json | null
          aprovado_em: string | null
          aprovado_por: string | null
          arquivo_mime: string | null
          arquivo_nome: string | null
          arquivo_path: string
          arquivo_tamanho: number | null
          confianca: string | null
          created_at: string
          created_by: string | null
          documento_id: string | null
          erro_processamento: string | null
          id: string
          modelo_ia: string | null
          observacoes: string | null
          paciente_id: string | null
          pad_id: string
          processado_em: string | null
          processado_por: string | null
          qualidade_extracao: string | null
          resumo_executivo: string | null
          resumo_json: Json | null
          revisado_em: string | null
          revisado_por: string | null
          status: string
          texto_extraido: string | null
          updated_at: string
          updated_by: string | null
          versao_prompt: string | null
        }
        ComputedFields: never
        Insert: {
          alertas?: Json | null
          aprovado_em?: string | null
          aprovado_por?: string | null
          arquivo_mime?: string | null
          arquivo_nome?: string | null
          arquivo_path: string
          arquivo_tamanho?: number | null
          confianca?: string | null
          created_at?: string
          created_by?: string | null
          documento_id?: string | null
          erro_processamento?: string | null
          id?: string
          modelo_ia?: string | null
          observacoes?: string | null
          paciente_id?: string | null
          pad_id: string
          processado_em?: string | null
          processado_por?: string | null
          qualidade_extracao?: string | null
          resumo_executivo?: string | null
          resumo_json?: Json | null
          revisado_em?: string | null
          revisado_por?: string | null
          status?: string
          texto_extraido?: string | null
          updated_at?: string
          updated_by?: string | null
          versao_prompt?: string | null
        }
        Update: {
          alertas?: Json | null
          aprovado_em?: string | null
          aprovado_por?: string | null
          arquivo_mime?: string | null
          arquivo_nome?: string | null
          arquivo_path?: string
          arquivo_tamanho?: number | null
          confianca?: string | null
          created_at?: string
          created_by?: string | null
          documento_id?: string | null
          erro_processamento?: string | null
          id?: string
          modelo_ia?: string | null
          observacoes?: string | null
          paciente_id?: string | null
          pad_id?: string
          processado_em?: string | null
          processado_por?: string | null
          qualidade_extracao?: string | null
          resumo_executivo?: string | null
          resumo_json?: Json | null
          revisado_em?: string | null
          revisado_por?: string | null
          status?: string
          texto_extraido?: string | null
          updated_at?: string
          updated_by?: string | null
          versao_prompt?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pad_documentos_ia_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pad_documentos_ia_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pad_documentos_ia_pad_id_fkey"
            columns: ["pad_id"]
            isOneToOne: false
            referencedRelation: "pads"
            referencedColumns: ["id"]
          },
        ]
      }
      pad_eventos: {
        Row: {
          ator_id: string | null
          created_at: string
          dados_antes: Json | null
          dados_depois: Json | null
          descricao: string | null
          id: string
          pad_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ator_id?: string | null
          created_at?: string
          dados_antes?: Json | null
          dados_depois?: Json | null
          descricao?: string | null
          id?: string
          pad_id: string
          tipo: string
        }
        Update: {
          ator_id?: string | null
          created_at?: string
          dados_antes?: Json | null
          dados_depois?: Json | null
          descricao?: string | null
          id?: string
          pad_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "pad_eventos_pad_id_fkey"
            columns: ["pad_id"]
            isOneToOne: false
            referencedRelation: "pads"
            referencedColumns: ["id"]
          },
        ]
      }
      pad_itens_previstos: {
        Row: {
          artigo_processado_ref: string | null
          carga_horaria: string | null
          categoria_profissional: string | null
          created_at: string
          created_by: string | null
          descricao_livre: string | null
          equipamento_id: string | null
          especificacao: string | null
          frequencia: string | null
          gas_tipo: string | null
          id: string
          inv_item_id: string | null
          obrigatorio: boolean
          observacoes: string | null
          pad_id: string
          periodicidade: string | null
          quantidade_prevista: number | null
          sessoes_mes: number | null
          tipo_recurso: Database["public"]["Enums"]["pad_recurso_tipo"]
          unidade: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          artigo_processado_ref?: string | null
          carga_horaria?: string | null
          categoria_profissional?: string | null
          created_at?: string
          created_by?: string | null
          descricao_livre?: string | null
          equipamento_id?: string | null
          especificacao?: string | null
          frequencia?: string | null
          gas_tipo?: string | null
          id?: string
          inv_item_id?: string | null
          obrigatorio?: boolean
          observacoes?: string | null
          pad_id: string
          periodicidade?: string | null
          quantidade_prevista?: number | null
          sessoes_mes?: number | null
          tipo_recurso: Database["public"]["Enums"]["pad_recurso_tipo"]
          unidade?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          artigo_processado_ref?: string | null
          carga_horaria?: string | null
          categoria_profissional?: string | null
          created_at?: string
          created_by?: string | null
          descricao_livre?: string | null
          equipamento_id?: string | null
          especificacao?: string | null
          frequencia?: string | null
          gas_tipo?: string | null
          id?: string
          inv_item_id?: string | null
          obrigatorio?: boolean
          observacoes?: string | null
          pad_id?: string
          periodicidade?: string | null
          quantidade_prevista?: number | null
          sessoes_mes?: number | null
          tipo_recurso?: Database["public"]["Enums"]["pad_recurso_tipo"]
          unidade?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pad_itens_previstos_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pad_itens_previstos_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "pad_itens_previstos_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "pad_itens_previstos_inv_item_id_fkey"
            columns: ["inv_item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pad_itens_previstos_inv_item_id_fkey"
            columns: ["inv_item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pad_itens_previstos_inv_item_id_fkey"
            columns: ["inv_item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pad_itens_previstos_inv_item_id_fkey"
            columns: ["inv_item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "pad_itens_previstos_inv_item_id_fkey"
            columns: ["inv_item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "pad_itens_previstos_inv_item_id_fkey"
            columns: ["inv_item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "pad_itens_previstos_pad_id_fkey"
            columns: ["pad_id"]
            isOneToOne: false
            referencedRelation: "pads"
            referencedColumns: ["id"]
          },
        ]
      }
      pad_numero_seq: {
        Row: {
          ano: number
          tipo: Database["public"]["Enums"]["pad_tipo"]
          ultimo: number
        }
        ComputedFields: never
        Insert: {
          ano: number
          tipo: Database["public"]["Enums"]["pad_tipo"]
          ultimo?: number
        }
        Update: {
          ano?: number
          tipo?: Database["public"]["Enums"]["pad_tipo"]
          ultimo?: number
        }
        Relationships: []
      }
      pads: {
        Row: {
          cancelado_em: string | null
          cancelado_por: string | null
          cobertura_resumo: string | null
          cobertura_tipo: string
          created_at: string
          created_by: string | null
          diagnostico_resumo: string | null
          documento_ged_id: string | null
          encerrado_em: string | null
          encerrado_motivo: string | null
          encerrado_por: string | null
          id: string
          modalidade: string | null
          motivo_cancelamento: string | null
          numero: string | null
          observacoes: string | null
          paciente_id: string
          profissional_responsavel_id: string | null
          proxima_reavaliacao: string | null
          proxima_revisao: string | null
          status: Database["public"]["Enums"]["pad_status"]
          tipo: Database["public"]["Enums"]["pad_tipo"]
          updated_at: string
          updated_by: string | null
          versao: number
          versao_anterior_id: string | null
          vigencia_fim: string | null
          vigencia_inicio: string | null
        }
        ComputedFields: never
        Insert: {
          cancelado_em?: string | null
          cancelado_por?: string | null
          cobertura_resumo?: string | null
          cobertura_tipo?: string
          created_at?: string
          created_by?: string | null
          diagnostico_resumo?: string | null
          documento_ged_id?: string | null
          encerrado_em?: string | null
          encerrado_motivo?: string | null
          encerrado_por?: string | null
          id?: string
          modalidade?: string | null
          motivo_cancelamento?: string | null
          numero?: string | null
          observacoes?: string | null
          paciente_id: string
          profissional_responsavel_id?: string | null
          proxima_reavaliacao?: string | null
          proxima_revisao?: string | null
          status?: Database["public"]["Enums"]["pad_status"]
          tipo?: Database["public"]["Enums"]["pad_tipo"]
          updated_at?: string
          updated_by?: string | null
          versao?: number
          versao_anterior_id?: string | null
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Update: {
          cancelado_em?: string | null
          cancelado_por?: string | null
          cobertura_resumo?: string | null
          cobertura_tipo?: string
          created_at?: string
          created_by?: string | null
          diagnostico_resumo?: string | null
          documento_ged_id?: string | null
          encerrado_em?: string | null
          encerrado_motivo?: string | null
          encerrado_por?: string | null
          id?: string
          modalidade?: string | null
          motivo_cancelamento?: string | null
          numero?: string | null
          observacoes?: string | null
          paciente_id?: string
          profissional_responsavel_id?: string | null
          proxima_reavaliacao?: string | null
          proxima_revisao?: string | null
          status?: Database["public"]["Enums"]["pad_status"]
          tipo?: Database["public"]["Enums"]["pad_tipo"]
          updated_at?: string
          updated_by?: string | null
          versao?: number
          versao_anterior_id?: string | null
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pads_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pads_versao_anterior_id_fkey"
            columns: ["versao_anterior_id"]
            isOneToOne: false
            referencedRelation: "pads"
            referencedColumns: ["id"]
          },
        ]
      }
      pat_avaliacoes: {
        Row: {
          bem_id: string
          created_at: string
          created_by: string | null
          data_avaliacao: string
          depreciacao_acumulada: number | null
          id: string
          laudo_documento_id: string | null
          motivo: string
          responsavel_id: string | null
          tipo: string
          valor_anterior: number | null
          valor_novo: number | null
        }
        ComputedFields: never
        Insert: {
          bem_id: string
          created_at?: string
          created_by?: string | null
          data_avaliacao?: string
          depreciacao_acumulada?: number | null
          id?: string
          laudo_documento_id?: string | null
          motivo: string
          responsavel_id?: string | null
          tipo: string
          valor_anterior?: number | null
          valor_novo?: number | null
        }
        Update: {
          bem_id?: string
          created_at?: string
          created_by?: string | null
          data_avaliacao?: string
          depreciacao_acumulada?: number | null
          id?: string
          laudo_documento_id?: string | null
          motivo?: string
          responsavel_id?: string | null
          tipo?: string
          valor_anterior?: number | null
          valor_novo?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pat_avaliacoes_bem_id_fkey"
            columns: ["bem_id"]
            isOneToOne: false
            referencedRelation: "pat_bens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_avaliacoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_avaliacoes_laudo_documento_id_fkey"
            columns: ["laudo_documento_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_avaliacoes_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pat_bens: {
        Row: {
          baixa_data: string | null
          baixa_justificativa: string | null
          baixa_motivo: Database["public"]["Enums"]["pat_baixa_motivo"] | null
          baixa_por: string | null
          baixa_valor: number | null
          categoria: string
          centro_custo: string | null
          codigo_barras: string | null
          codigo_interno: string | null
          created_at: string
          created_by: string | null
          data_aquisicao: string | null
          depreciacao_inicio: string | null
          depreciacao_justificativa: string | null
          depreciacao_metodo:
            | Database["public"]["Enums"]["pat_depreciacao_metodo"]
            | null
          depreciacao_taxa_anual: number | null
          descricao: string | null
          estado_conservacao: Database["public"]["Enums"]["pat_conservacao"]
          fabricante: string | null
          fornecedor_id: string | null
          foto_url: string | null
          garantia_fim: string | null
          garantia_inicio: string | null
          grupo_id: string | null
          id: string
          legado_agregado: boolean
          localizacao_id: string | null
          localizacao_texto: string | null
          marca: string | null
          modelo: string | null
          nome: string
          nota_fiscal: string | null
          numero_patrimonial: string | null
          numero_serie: string | null
          observacoes: string | null
          qr_token: string
          quantidade: number
          responsavel_id: string | null
          responsavel_nome: string | null
          responsavel_pat_id: string | null
          setor: string | null
          situacao: Database["public"]["Enums"]["pat_situacao"]
          subcategoria: string | null
          unidade: string
          unidade_seq: number | null
          unidades_total: number | null
          updated_at: string
          updated_by: string | null
          valor_aquisicao: number | null
          valor_residual: number | null
          vida_util_meses: number | null
        }
        ComputedFields: never
        Insert: {
          baixa_data?: string | null
          baixa_justificativa?: string | null
          baixa_motivo?: Database["public"]["Enums"]["pat_baixa_motivo"] | null
          baixa_por?: string | null
          baixa_valor?: number | null
          categoria: string
          centro_custo?: string | null
          codigo_barras?: string | null
          codigo_interno?: string | null
          created_at?: string
          created_by?: string | null
          data_aquisicao?: string | null
          depreciacao_inicio?: string | null
          depreciacao_justificativa?: string | null
          depreciacao_metodo?:
            | Database["public"]["Enums"]["pat_depreciacao_metodo"]
            | null
          depreciacao_taxa_anual?: number | null
          descricao?: string | null
          estado_conservacao?: Database["public"]["Enums"]["pat_conservacao"]
          fabricante?: string | null
          fornecedor_id?: string | null
          foto_url?: string | null
          garantia_fim?: string | null
          garantia_inicio?: string | null
          grupo_id?: string | null
          id?: string
          legado_agregado?: boolean
          localizacao_id?: string | null
          localizacao_texto?: string | null
          marca?: string | null
          modelo?: string | null
          nome: string
          nota_fiscal?: string | null
          numero_patrimonial?: string | null
          numero_serie?: string | null
          observacoes?: string | null
          qr_token?: string
          quantidade?: number
          responsavel_id?: string | null
          responsavel_nome?: string | null
          responsavel_pat_id?: string | null
          setor?: string | null
          situacao?: Database["public"]["Enums"]["pat_situacao"]
          subcategoria?: string | null
          unidade?: string
          unidade_seq?: number | null
          unidades_total?: number | null
          updated_at?: string
          updated_by?: string | null
          valor_aquisicao?: number | null
          valor_residual?: number | null
          vida_util_meses?: number | null
        }
        Update: {
          baixa_data?: string | null
          baixa_justificativa?: string | null
          baixa_motivo?: Database["public"]["Enums"]["pat_baixa_motivo"] | null
          baixa_por?: string | null
          baixa_valor?: number | null
          categoria?: string
          centro_custo?: string | null
          codigo_barras?: string | null
          codigo_interno?: string | null
          created_at?: string
          created_by?: string | null
          data_aquisicao?: string | null
          depreciacao_inicio?: string | null
          depreciacao_justificativa?: string | null
          depreciacao_metodo?:
            | Database["public"]["Enums"]["pat_depreciacao_metodo"]
            | null
          depreciacao_taxa_anual?: number | null
          descricao?: string | null
          estado_conservacao?: Database["public"]["Enums"]["pat_conservacao"]
          fabricante?: string | null
          fornecedor_id?: string | null
          foto_url?: string | null
          garantia_fim?: string | null
          garantia_inicio?: string | null
          grupo_id?: string | null
          id?: string
          legado_agregado?: boolean
          localizacao_id?: string | null
          localizacao_texto?: string | null
          marca?: string | null
          modelo?: string | null
          nome?: string
          nota_fiscal?: string | null
          numero_patrimonial?: string | null
          numero_serie?: string | null
          observacoes?: string | null
          qr_token?: string
          quantidade?: number
          responsavel_id?: string | null
          responsavel_nome?: string | null
          responsavel_pat_id?: string | null
          setor?: string | null
          situacao?: Database["public"]["Enums"]["pat_situacao"]
          subcategoria?: string | null
          unidade?: string
          unidade_seq?: number | null
          unidades_total?: number | null
          updated_at?: string
          updated_by?: string | null
          valor_aquisicao?: number | null
          valor_residual?: number | null
          vida_util_meses?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pat_bens_baixa_por_fkey"
            columns: ["baixa_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_bens_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_bens_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_bens_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "inv_localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_bens_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_localizacoes_arvore"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_bens_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_bens_responsavel_pat_id_fkey"
            columns: ["responsavel_pat_id"]
            isOneToOne: false
            referencedRelation: "pat_responsaveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_bens_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pat_manutencoes: {
        Row: {
          bem_id: string
          created_at: string
          created_by: string | null
          custo: number | null
          data_abertura: string
          data_envio: string | null
          data_retorno: string | null
          defeito: string | null
          diagnostico: string | null
          fornecedor_id: string | null
          garantia_servico_meses: number | null
          id: string
          observacoes: string | null
          situacao: string
          tecnico: string | null
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bem_id: string
          created_at?: string
          created_by?: string | null
          custo?: number | null
          data_abertura?: string
          data_envio?: string | null
          data_retorno?: string | null
          defeito?: string | null
          diagnostico?: string | null
          fornecedor_id?: string | null
          garantia_servico_meses?: number | null
          id?: string
          observacoes?: string | null
          situacao?: string
          tecnico?: string | null
          tipo: string
          updated_at?: string
        }
        Update: {
          bem_id?: string
          created_at?: string
          created_by?: string | null
          custo?: number | null
          data_abertura?: string
          data_envio?: string | null
          data_retorno?: string | null
          defeito?: string | null
          diagnostico?: string | null
          fornecedor_id?: string | null
          garantia_servico_meses?: number | null
          id?: string
          observacoes?: string | null
          situacao?: string
          tecnico?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pat_manutencoes_bem_id_fkey"
            columns: ["bem_id"]
            isOneToOne: false
            referencedRelation: "pat_bens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_manutencoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_manutencoes_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      pat_movimentacoes: {
        Row: {
          bem_id: string
          created_at: string
          documento_id: string | null
          documento_ref: string | null
          executado_por: string | null
          id: string
          localizacao_anterior_id: string | null
          localizacao_anterior_texto: string | null
          localizacao_nova_id: string | null
          localizacao_nova_texto: string | null
          motivo: string
          observacoes: string | null
          responsavel_anterior_id: string | null
          responsavel_novo_id: string | null
          responsavel_pat_anterior_id: string | null
          responsavel_pat_novo_id: string | null
          setor_anterior: string | null
          setor_novo: string | null
          situacao_anterior: Database["public"]["Enums"]["pat_situacao"] | null
          situacao_nova: Database["public"]["Enums"]["pat_situacao"] | null
          tipo: Database["public"]["Enums"]["pat_mov_tipo"]
        }
        ComputedFields: never
        Insert: {
          bem_id: string
          created_at?: string
          documento_id?: string | null
          documento_ref?: string | null
          executado_por?: string | null
          id?: string
          localizacao_anterior_id?: string | null
          localizacao_anterior_texto?: string | null
          localizacao_nova_id?: string | null
          localizacao_nova_texto?: string | null
          motivo: string
          observacoes?: string | null
          responsavel_anterior_id?: string | null
          responsavel_novo_id?: string | null
          responsavel_pat_anterior_id?: string | null
          responsavel_pat_novo_id?: string | null
          setor_anterior?: string | null
          setor_novo?: string | null
          situacao_anterior?: Database["public"]["Enums"]["pat_situacao"] | null
          situacao_nova?: Database["public"]["Enums"]["pat_situacao"] | null
          tipo: Database["public"]["Enums"]["pat_mov_tipo"]
        }
        Update: {
          bem_id?: string
          created_at?: string
          documento_id?: string | null
          documento_ref?: string | null
          executado_por?: string | null
          id?: string
          localizacao_anterior_id?: string | null
          localizacao_anterior_texto?: string | null
          localizacao_nova_id?: string | null
          localizacao_nova_texto?: string | null
          motivo?: string
          observacoes?: string | null
          responsavel_anterior_id?: string | null
          responsavel_novo_id?: string | null
          responsavel_pat_anterior_id?: string | null
          responsavel_pat_novo_id?: string | null
          setor_anterior?: string | null
          setor_novo?: string | null
          situacao_anterior?: Database["public"]["Enums"]["pat_situacao"] | null
          situacao_nova?: Database["public"]["Enums"]["pat_situacao"] | null
          tipo?: Database["public"]["Enums"]["pat_mov_tipo"]
        }
        Relationships: [
          {
            foreignKeyName: "pat_movimentacoes_bem_id_fkey"
            columns: ["bem_id"]
            isOneToOne: false
            referencedRelation: "pat_bens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_movimentacoes_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_movimentacoes_executado_por_fkey"
            columns: ["executado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_movimentacoes_localizacao_anterior_id_fkey"
            columns: ["localizacao_anterior_id"]
            isOneToOne: false
            referencedRelation: "inv_localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_movimentacoes_localizacao_anterior_id_fkey"
            columns: ["localizacao_anterior_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_localizacoes_arvore"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_movimentacoes_localizacao_nova_id_fkey"
            columns: ["localizacao_nova_id"]
            isOneToOne: false
            referencedRelation: "inv_localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_movimentacoes_localizacao_nova_id_fkey"
            columns: ["localizacao_nova_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_localizacoes_arvore"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_movimentacoes_responsavel_anterior_id_fkey"
            columns: ["responsavel_anterior_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_movimentacoes_responsavel_novo_id_fkey"
            columns: ["responsavel_novo_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_movimentacoes_responsavel_pat_anterior_id_fkey"
            columns: ["responsavel_pat_anterior_id"]
            isOneToOne: false
            referencedRelation: "pat_responsaveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pat_movimentacoes_responsavel_pat_novo_id_fkey"
            columns: ["responsavel_pat_novo_id"]
            isOneToOne: false
            referencedRelation: "pat_responsaveis"
            referencedColumns: ["id"]
          },
        ]
      }
      pat_responsaveis: {
        Row: {
          ativo: boolean
          cargo: string | null
          created_at: string
          created_by: string | null
          email_corporativo: string | null
          id: string
          nome: string
          observacoes: string | null
          profile_id: string | null
          telefone: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cargo?: string | null
          created_at?: string
          created_by?: string | null
          email_corporativo?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          profile_id?: string | null
          telefone?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          cargo?: string | null
          created_at?: string
          created_by?: string | null
          email_corporativo?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          profile_id?: string | null
          telefone?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          cadastro_completo: boolean
          cadastro_decidido_em: string | null
          cadastro_decidido_por: string | null
          cadastro_rejeicao_motivo: string | null
          cadastro_situacao: string | null
          cadastro_solicitado_em: string | null
          cargo: string | null
          conselho_numero: string | null
          conselho_tipo: string | null
          cpf: string | null
          created_at: string
          data_nascimento: string | null
          email: string | null
          full_name: string | null
          homologacao: boolean
          id: string
          sessions_revoked_after: string | null
          setor: string | null
          status: Database["public"]["Enums"]["user_status"]
          telefone: string | null
          termos_aceitos_em: string | null
          tipo_lotacao: Database["public"]["Enums"]["tipo_lotacao"] | null
          ultimo_acesso: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cadastro_completo?: boolean
          cadastro_decidido_em?: string | null
          cadastro_decidido_por?: string | null
          cadastro_rejeicao_motivo?: string | null
          cadastro_situacao?: string | null
          cadastro_solicitado_em?: string | null
          cargo?: string | null
          conselho_numero?: string | null
          conselho_tipo?: string | null
          cpf?: string | null
          created_at?: string
          data_nascimento?: string | null
          email?: string | null
          full_name?: string | null
          homologacao?: boolean
          id: string
          sessions_revoked_after?: string | null
          setor?: string | null
          status?: Database["public"]["Enums"]["user_status"]
          telefone?: string | null
          termos_aceitos_em?: string | null
          tipo_lotacao?: Database["public"]["Enums"]["tipo_lotacao"] | null
          ultimo_acesso?: string | null
          updated_at?: string
        }
        Update: {
          cadastro_completo?: boolean
          cadastro_decidido_em?: string | null
          cadastro_decidido_por?: string | null
          cadastro_rejeicao_motivo?: string | null
          cadastro_situacao?: string | null
          cadastro_solicitado_em?: string | null
          cargo?: string | null
          conselho_numero?: string | null
          conselho_tipo?: string | null
          cpf?: string | null
          created_at?: string
          data_nascimento?: string | null
          email?: string | null
          full_name?: string | null
          homologacao?: boolean
          id?: string
          sessions_revoked_after?: string | null
          setor?: string | null
          status?: Database["public"]["Enums"]["user_status"]
          telefone?: string | null
          termos_aceitos_em?: string | null
          tipo_lotacao?: Database["public"]["Enums"]["tipo_lotacao"] | null
          ultimo_acesso?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      rd_entrega_participantes: {
        Row: {
          assinatura_em: string | null
          assinatura_path: string | null
          consentimento_em: string | null
          coren: string | null
          created_at: string
          documento: string | null
          entrega_id: string
          finalizado_em: string | null
          id: string
          motivo_recusa: string | null
          nome: string
          papel: string
          rd_id: string
          recusa_em: string | null
          selfie_em: string | null
          selfie_path: string | null
          selfie_recusada: boolean
          texto_consentimento: string | null
          tipo_consentimento: string
          updated_at: string
          usuario_responsavel: string
          vinculo_com_paciente: string | null
        }
        ComputedFields: never
        Insert: {
          assinatura_em?: string | null
          assinatura_path?: string | null
          consentimento_em?: string | null
          coren?: string | null
          created_at?: string
          documento?: string | null
          entrega_id: string
          finalizado_em?: string | null
          id?: string
          motivo_recusa?: string | null
          nome: string
          papel: string
          rd_id: string
          recusa_em?: string | null
          selfie_em?: string | null
          selfie_path?: string | null
          selfie_recusada?: boolean
          texto_consentimento?: string | null
          tipo_consentimento?: string
          updated_at?: string
          usuario_responsavel: string
          vinculo_com_paciente?: string | null
        }
        Update: {
          assinatura_em?: string | null
          assinatura_path?: string | null
          consentimento_em?: string | null
          coren?: string | null
          created_at?: string
          documento?: string | null
          entrega_id?: string
          finalizado_em?: string | null
          id?: string
          motivo_recusa?: string | null
          nome?: string
          papel?: string
          rd_id?: string
          recusa_em?: string | null
          selfie_em?: string | null
          selfie_path?: string | null
          selfie_recusada?: boolean
          texto_consentimento?: string | null
          tipo_consentimento?: string
          updated_at?: string
          usuario_responsavel?: string
          vinculo_com_paciente?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rd_entrega_participantes_entrega_id_fkey"
            columns: ["entrega_id"]
            isOneToOne: false
            referencedRelation: "rd_entregas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rd_entrega_participantes_rd_id_fkey"
            columns: ["rd_id"]
            isOneToOne: false
            referencedRelation: "inv_ooe"
            referencedColumns: ["id"]
          },
        ]
      }
      rd_entregas: {
        Row: {
          confirmado_em: string | null
          confirmado_por: string | null
          created_at: string
          id: string
          iniciado_em: string
          iniciado_por: string
          pdf_path: string | null
          rd_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confirmado_em?: string | null
          confirmado_por?: string | null
          created_at?: string
          id?: string
          iniciado_em?: string
          iniciado_por: string
          pdf_path?: string | null
          rd_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          confirmado_em?: string | null
          confirmado_por?: string | null
          created_at?: string
          id?: string
          iniciado_em?: string
          iniciado_por?: string
          pdf_path?: string | null
          rd_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rd_entregas_rd_id_fkey"
            columns: ["rd_id"]
            isOneToOne: true
            referencedRelation: "inv_ooe"
            referencedColumns: ["id"]
          },
        ]
      }
      reconciliacao_divergencias: {
        Row: {
          detalhes: NonNullable<Json>
          detectado_em: string
          diferenca: number | null
          id: string
          investigada_em: string | null
          investigador_id: string | null
          item_id: string | null
          lote_id: string | null
          observacoes: string | null
          quantidade_apurada: number | null
          quantidade_esperada: number | null
          status: string
        }
        ComputedFields: never
        Insert: {
          detalhes?: NonNullable<Json>
          detectado_em?: string
          diferenca?: number | null
          id?: string
          investigada_em?: string | null
          investigador_id?: string | null
          item_id?: string | null
          lote_id?: string | null
          observacoes?: string | null
          quantidade_apurada?: number | null
          quantidade_esperada?: number | null
          status?: string
        }
        Update: {
          detalhes?: NonNullable<Json>
          detectado_em?: string
          diferenca?: number | null
          id?: string
          investigada_em?: string | null
          investigador_id?: string | null
          item_id?: string | null
          lote_id?: string | null
          observacoes?: string | null
          quantidade_apurada?: number | null
          quantidade_esperada?: number | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reconciliacao_divergencias_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reconciliacao_divergencias_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reconciliacao_divergencias_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reconciliacao_divergencias_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "reconciliacao_divergencias_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "reconciliacao_divergencias_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "reconciliacao_divergencias_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reconciliacao_divergencias_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "reconciliacao_divergencias_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "reconciliacao_divergencias_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "reconciliacao_divergencias_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reconciliacao_divergencias_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
        ]
      }
      req_grupos: {
        Row: {
          area: Database["public"]["Enums"]["req_area"]
          condutor_id: string | null
          conferido_em: string | null
          created_at: string
          entregue_em: string | null
          id: string
          liberado_em: string | null
          observacoes: string | null
          requisicao_id: string
          responsavel_id: string | null
          separado_em: string | null
          status: Database["public"]["Enums"]["req_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area: Database["public"]["Enums"]["req_area"]
          condutor_id?: string | null
          conferido_em?: string | null
          created_at?: string
          entregue_em?: string | null
          id?: string
          liberado_em?: string | null
          observacoes?: string | null
          requisicao_id: string
          responsavel_id?: string | null
          separado_em?: string | null
          status?: Database["public"]["Enums"]["req_status"]
          updated_at?: string
        }
        Update: {
          area?: Database["public"]["Enums"]["req_area"]
          condutor_id?: string | null
          conferido_em?: string | null
          created_at?: string
          entregue_em?: string | null
          id?: string
          liberado_em?: string | null
          observacoes?: string | null
          requisicao_id?: string
          responsavel_id?: string | null
          separado_em?: string | null
          status?: Database["public"]["Enums"]["req_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "req_grupos_condutor_id_fkey"
            columns: ["condutor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "req_grupos_requisicao_id_fkey"
            columns: ["requisicao_id"]
            isOneToOne: false
            referencedRelation: "req_internas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "req_grupos_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      req_internas: {
        Row: {
          codigo: string | null
          created_at: string
          created_by: string | null
          data_necessaria: string | null
          destino: string | null
          finalidade: string
          forma_entrega: string
          id: string
          justificativa: string | null
          local_uso: string | null
          observacoes: string | null
          prioridade: string
          recebedor_id: string | null
          recebedor_nome: string | null
          setor_solicitante: string
          solicitante_id: string | null
          status: Database["public"]["Enums"]["req_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          data_necessaria?: string | null
          destino?: string | null
          finalidade: string
          forma_entrega?: string
          id?: string
          justificativa?: string | null
          local_uso?: string | null
          observacoes?: string | null
          prioridade?: string
          recebedor_id?: string | null
          recebedor_nome?: string | null
          setor_solicitante: string
          solicitante_id?: string | null
          status?: Database["public"]["Enums"]["req_status"]
          updated_at?: string
        }
        Update: {
          codigo?: string | null
          created_at?: string
          created_by?: string | null
          data_necessaria?: string | null
          destino?: string | null
          finalidade?: string
          forma_entrega?: string
          id?: string
          justificativa?: string | null
          local_uso?: string | null
          observacoes?: string | null
          prioridade?: string
          recebedor_id?: string | null
          recebedor_nome?: string | null
          setor_solicitante?: string
          solicitante_id?: string | null
          status?: Database["public"]["Enums"]["req_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "req_internas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "req_internas_recebedor_id_fkey"
            columns: ["recebedor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "req_internas_solicitante_id_fkey"
            columns: ["solicitante_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      req_itens: {
        Row: {
          area: Database["public"]["Enums"]["req_area"]
          bem_id: string | null
          created_at: string
          descricao: string
          equipamento_id: string | null
          grupo_id: string
          id: string
          item_id: string | null
          lote_id: string | null
          movimentacao_id: string | null
          observacoes: string | null
          quantidade: number
          quantidade_entregue: number
          quantidade_separada: number
          requisicao_id: string
          unidade: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area: Database["public"]["Enums"]["req_area"]
          bem_id?: string | null
          created_at?: string
          descricao: string
          equipamento_id?: string | null
          grupo_id: string
          id?: string
          item_id?: string | null
          lote_id?: string | null
          movimentacao_id?: string | null
          observacoes?: string | null
          quantidade: number
          quantidade_entregue?: number
          quantidade_separada?: number
          requisicao_id: string
          unidade?: string | null
          updated_at?: string
        }
        Update: {
          area?: Database["public"]["Enums"]["req_area"]
          bem_id?: string | null
          created_at?: string
          descricao?: string
          equipamento_id?: string | null
          grupo_id?: string
          id?: string
          item_id?: string | null
          lote_id?: string | null
          movimentacao_id?: string | null
          observacoes?: string | null
          quantidade?: number
          quantidade_entregue?: number
          quantidade_separada?: number
          requisicao_id?: string
          unidade?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "req_itens_bem_id_fkey"
            columns: ["bem_id"]
            isOneToOne: false
            referencedRelation: "pat_bens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "req_itens_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "req_itens_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "req_itens_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "req_itens_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "req_grupos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "req_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "req_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "req_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "req_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "req_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "req_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "req_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "req_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "req_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "req_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "req_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "req_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "req_itens_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: false
            referencedRelation: "inv_movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "req_itens_requisicao_id_fkey"
            columns: ["requisicao_id"]
            isOneToOne: false
            referencedRelation: "req_internas"
            referencedColumns: ["id"]
          },
        ]
      }
      ret_coletas: {
        Row: {
          agendado_para: string | null
          anexos: NonNullable<Json>
          assinatura_url: string | null
          codigo: string
          coletado_em: string | null
          created_at: string
          created_by: string | null
          destino_declarado: string | null
          documento_ged_id: string | null
          empresa_coletora: string
          fornecedor_id: string | null
          id: string
          manifesto: string | null
          observacoes: string | null
          responsavel_coletora: string | null
          responsavel_empresa: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agendado_para?: string | null
          anexos?: NonNullable<Json>
          assinatura_url?: string | null
          codigo: string
          coletado_em?: string | null
          created_at?: string
          created_by?: string | null
          destino_declarado?: string | null
          documento_ged_id?: string | null
          empresa_coletora: string
          fornecedor_id?: string | null
          id?: string
          manifesto?: string | null
          observacoes?: string | null
          responsavel_coletora?: string | null
          responsavel_empresa?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          agendado_para?: string | null
          anexos?: NonNullable<Json>
          assinatura_url?: string | null
          codigo?: string
          coletado_em?: string | null
          created_at?: string
          created_by?: string | null
          destino_declarado?: string | null
          documento_ged_id?: string | null
          empresa_coletora?: string
          fornecedor_id?: string | null
          id?: string
          manifesto?: string | null
          observacoes?: string | null
          responsavel_coletora?: string | null
          responsavel_empresa?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ret_coletas_documento_ged_id_fkey"
            columns: ["documento_ged_id"]
            isOneToOne: false
            referencedRelation: "documentos_ged"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_coletas_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      ret_eventos: {
        Row: {
          ator: string | null
          created_at: string
          de_status: Database["public"]["Enums"]["ret_status"] | null
          detalhes: NonNullable<Json>
          evento: string
          id: string
          ordem_id: string
          para_status: Database["public"]["Enums"]["ret_status"] | null
        }
        ComputedFields: never
        Insert: {
          ator?: string | null
          created_at?: string
          de_status?: Database["public"]["Enums"]["ret_status"] | null
          detalhes?: NonNullable<Json>
          evento: string
          id?: string
          ordem_id: string
          para_status?: Database["public"]["Enums"]["ret_status"] | null
        }
        Update: {
          ator?: string | null
          created_at?: string
          de_status?: Database["public"]["Enums"]["ret_status"] | null
          detalhes?: NonNullable<Json>
          evento?: string
          id?: string
          ordem_id?: string
          para_status?: Database["public"]["Enums"]["ret_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "ret_eventos_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "ret_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_eventos_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "vw_ret_ordens"
            referencedColumns: ["id"]
          },
        ]
      }
      ret_itens: {
        Row: {
          acessorios: string | null
          coleta_id: string | null
          condicao: string | null
          created_at: string
          descricao: string | null
          destino: Database["public"]["Enums"]["ret_destino"] | null
          destino_almoxarifado: string | null
          equipamento_id: string | null
          id: string
          item_id: string | null
          lote_id: string | null
          mov_retorno_id: string | null
          mov_saida_id: string | null
          observacao: string | null
          ordem_id: string
          quantidade_aprovada: number | null
          quantidade_divergente: number | null
          quantidade_localizada: number | null
          quantidade_prevista: number
          quantidade_recebida: number | null
          quantidade_recusada: number | null
          quantidade_retirada: number | null
          saldo_origem: number
          unidade: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acessorios?: string | null
          coleta_id?: string | null
          condicao?: string | null
          created_at?: string
          descricao?: string | null
          destino?: Database["public"]["Enums"]["ret_destino"] | null
          destino_almoxarifado?: string | null
          equipamento_id?: string | null
          id?: string
          item_id?: string | null
          lote_id?: string | null
          mov_retorno_id?: string | null
          mov_saida_id?: string | null
          observacao?: string | null
          ordem_id: string
          quantidade_aprovada?: number | null
          quantidade_divergente?: number | null
          quantidade_localizada?: number | null
          quantidade_prevista?: number
          quantidade_recebida?: number | null
          quantidade_recusada?: number | null
          quantidade_retirada?: number | null
          saldo_origem?: number
          unidade?: string | null
          updated_at?: string
        }
        Update: {
          acessorios?: string | null
          coleta_id?: string | null
          condicao?: string | null
          created_at?: string
          descricao?: string | null
          destino?: Database["public"]["Enums"]["ret_destino"] | null
          destino_almoxarifado?: string | null
          equipamento_id?: string | null
          id?: string
          item_id?: string | null
          lote_id?: string | null
          mov_retorno_id?: string | null
          mov_saida_id?: string | null
          observacao?: string | null
          ordem_id?: string
          quantidade_aprovada?: number | null
          quantidade_divergente?: number | null
          quantidade_localizada?: number | null
          quantidade_prevista?: number
          quantidade_recebida?: number | null
          quantidade_recusada?: number | null
          quantidade_retirada?: number | null
          saldo_origem?: number
          unidade?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ret_itens_coleta_fk"
            columns: ["coleta_id"]
            isOneToOne: false
            referencedRelation: "ret_coletas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_itens_destino_almoxarifado_fkey"
            columns: ["destino_almoxarifado"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_itens_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_itens_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "ret_itens_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "ret_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "ret_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "ret_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "ret_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "ret_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "ret_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "ret_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_itens_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_itens_mov_retorno_id_fkey"
            columns: ["mov_retorno_id"]
            isOneToOne: false
            referencedRelation: "inv_movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_itens_mov_saida_id_fkey"
            columns: ["mov_saida_id"]
            isOneToOne: false
            referencedRelation: "inv_movimentacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_itens_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "ret_ordens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_itens_ordem_id_fkey"
            columns: ["ordem_id"]
            isOneToOne: false
            referencedRelation: "vw_ret_ordens"
            referencedColumns: ["id"]
          },
        ]
      }
      ret_ordens: {
        Row: {
          agendado_para: string | null
          almoxarifado_origem: string | null
          cancelado_em: string | null
          cancelado_motivo: string | null
          cancelado_por: string | null
          codigo: string
          concluido_em: string | null
          concluido_por: string | null
          condutor_id: string | null
          conferido_em: string | null
          conferido_por: string | null
          created_at: string
          created_by: string | null
          destino_definido_em: string | null
          destino_definido_por: string | null
          dominio: Database["public"]["Enums"]["ret_dominio"]
          id: string
          justificativa: string | null
          local_livre: string | null
          localizacao_id: string | null
          motivo: Database["public"]["Enums"]["ret_motivo"]
          observacoes: string | null
          origem: Database["public"]["Enums"]["ret_origem"]
          paciente_id: string | null
          recebido_em: string | null
          recebido_por: string | null
          retirado_em: string | null
          retirado_por: string | null
          status: Database["public"]["Enums"]["ret_status"]
          transportado_por: string | null
          transporte_interno: boolean
          updated_at: string
          updated_by: string | null
          veiculo: string | null
        }
        ComputedFields: never
        Insert: {
          agendado_para?: string | null
          almoxarifado_origem?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          codigo: string
          concluido_em?: string | null
          concluido_por?: string | null
          condutor_id?: string | null
          conferido_em?: string | null
          conferido_por?: string | null
          created_at?: string
          created_by?: string | null
          destino_definido_em?: string | null
          destino_definido_por?: string | null
          dominio?: Database["public"]["Enums"]["ret_dominio"]
          id?: string
          justificativa?: string | null
          local_livre?: string | null
          localizacao_id?: string | null
          motivo: Database["public"]["Enums"]["ret_motivo"]
          observacoes?: string | null
          origem: Database["public"]["Enums"]["ret_origem"]
          paciente_id?: string | null
          recebido_em?: string | null
          recebido_por?: string | null
          retirado_em?: string | null
          retirado_por?: string | null
          status?: Database["public"]["Enums"]["ret_status"]
          transportado_por?: string | null
          transporte_interno?: boolean
          updated_at?: string
          updated_by?: string | null
          veiculo?: string | null
        }
        Update: {
          agendado_para?: string | null
          almoxarifado_origem?: string | null
          cancelado_em?: string | null
          cancelado_motivo?: string | null
          cancelado_por?: string | null
          codigo?: string
          concluido_em?: string | null
          concluido_por?: string | null
          condutor_id?: string | null
          conferido_em?: string | null
          conferido_por?: string | null
          created_at?: string
          created_by?: string | null
          destino_definido_em?: string | null
          destino_definido_por?: string | null
          dominio?: Database["public"]["Enums"]["ret_dominio"]
          id?: string
          justificativa?: string | null
          local_livre?: string | null
          localizacao_id?: string | null
          motivo?: Database["public"]["Enums"]["ret_motivo"]
          observacoes?: string | null
          origem?: Database["public"]["Enums"]["ret_origem"]
          paciente_id?: string | null
          recebido_em?: string | null
          recebido_por?: string | null
          retirado_em?: string | null
          retirado_por?: string | null
          status?: Database["public"]["Enums"]["ret_status"]
          transportado_por?: string | null
          transporte_interno?: boolean
          updated_at?: string
          updated_by?: string | null
          veiculo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ret_ordens_almoxarifado_origem_fkey"
            columns: ["almoxarifado_origem"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_ordens_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "inv_localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_ordens_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_localizacoes_arvore"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_ordens_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      rpc_idempotencia: {
        Row: {
          chave: string
          criado_em: string
          resultado_hash: string | null
          resultado_json: Json | null
          rpc: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          chave: string
          criado_em?: string
          resultado_hash?: string | null
          resultado_json?: Json | null
          rpc: string
          user_id?: string | null
        }
        Update: {
          chave?: string
          criado_em?: string
          resultado_hash?: string | null
          resultado_json?: Json | null
          rpc?: string
          user_id?: string | null
        }
        Relationships: []
      }
      scan_cadastro_rascunho: {
        Row: {
          alteracoes_manuais: NonNullable<Json>
          catalogo_externo: Json | null
          confirmado_em: string | null
          confirmado_por: string | null
          created_at: string
          erro_codigo: string | null
          erro_mensagem: string | null
          expires_at: string
          formato: string | null
          id: string
          idempotency_key: string | null
          item_id_final: string | null
          lote_id_final: string | null
          payload_extraido: NonNullable<Json>
          provider_id: string | null
          provider_response_hash: string | null
          raw_code: string
          session_id: string | null
          status: Database["public"]["Enums"]["scan_cadastro_status"]
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          alteracoes_manuais?: NonNullable<Json>
          catalogo_externo?: Json | null
          confirmado_em?: string | null
          confirmado_por?: string | null
          created_at?: string
          erro_codigo?: string | null
          erro_mensagem?: string | null
          expires_at?: string
          formato?: string | null
          id?: string
          idempotency_key?: string | null
          item_id_final?: string | null
          lote_id_final?: string | null
          payload_extraido?: NonNullable<Json>
          provider_id?: string | null
          provider_response_hash?: string | null
          raw_code: string
          session_id?: string | null
          status?: Database["public"]["Enums"]["scan_cadastro_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          alteracoes_manuais?: NonNullable<Json>
          catalogo_externo?: Json | null
          confirmado_em?: string | null
          confirmado_por?: string | null
          created_at?: string
          erro_codigo?: string | null
          erro_mensagem?: string | null
          expires_at?: string
          formato?: string | null
          id?: string
          idempotency_key?: string | null
          item_id_final?: string | null
          lote_id_final?: string | null
          payload_extraido?: NonNullable<Json>
          provider_id?: string | null
          provider_response_hash?: string | null
          raw_code?: string
          session_id?: string | null
          status?: Database["public"]["Enums"]["scan_cadastro_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scan_cadastro_rascunho_item_id_final_fkey"
            columns: ["item_id_final"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scan_cadastro_rascunho_item_id_final_fkey"
            columns: ["item_id_final"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scan_cadastro_rascunho_item_id_final_fkey"
            columns: ["item_id_final"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scan_cadastro_rascunho_item_id_final_fkey"
            columns: ["item_id_final"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "scan_cadastro_rascunho_item_id_final_fkey"
            columns: ["item_id_final"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "scan_cadastro_rascunho_item_id_final_fkey"
            columns: ["item_id_final"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "scan_cadastro_rascunho_lote_id_final_fkey"
            columns: ["lote_id_final"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scan_cadastro_rascunho_lote_id_final_fkey"
            columns: ["lote_id_final"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "scan_cadastro_rascunho_lote_id_final_fkey"
            columns: ["lote_id_final"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "scan_cadastro_rascunho_lote_id_final_fkey"
            columns: ["lote_id_final"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "scan_cadastro_rascunho_lote_id_final_fkey"
            columns: ["lote_id_final"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scan_cadastro_rascunho_lote_id_final_fkey"
            columns: ["lote_id_final"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
        ]
      }
      scan_log: {
        Row: {
          acao: string | null
          code_type: string | null
          created_at: string
          detalhes: NonNullable<Json>
          entidade: string | null
          entidade_id: string | null
          erro: string | null
          id: string
          origem: string | null
          raw_code: string
          sucesso: boolean
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao?: string | null
          code_type?: string | null
          created_at?: string
          detalhes?: NonNullable<Json>
          entidade?: string | null
          entidade_id?: string | null
          erro?: string | null
          id?: string
          origem?: string | null
          raw_code: string
          sucesso?: boolean
          user_id?: string | null
        }
        Update: {
          acao?: string | null
          code_type?: string | null
          created_at?: string
          detalhes?: NonNullable<Json>
          entidade?: string | null
          entidade_id?: string | null
          erro?: string | null
          id?: string
          origem?: string | null
          raw_code?: string
          sucesso?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      security_events: {
        Row: {
          created_at: string
          entity_id: string | null
          entity_type: string | null
          event_type: string
          id: string
          ip: string | null
          metadata: NonNullable<Json>
          resource: string | null
          status: string
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          event_type: string
          id?: string
          ip?: string | null
          metadata?: NonNullable<Json>
          resource?: string | null
          status?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          event_type?: string
          id?: string
          ip?: string | null
          metadata?: NonNullable<Json>
          resource?: string | null
          status?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      sncr_config: {
        Row: {
          ambiente: string
          ativo: boolean
          certificado_secret_ref: string | null
          created_at: string
          credencial_secret_ref: string | null
          endpoint: string | null
          estabelecimento_identificacao: string | null
          id: string
          observacoes: string | null
          responsavel_tecnico: string | null
          responsavel_tecnico_conselho: string | null
          retentativas: number
          singleton: boolean
          situacao: string
          timeout_ms: number
          ultima_sincronizacao: string | null
          updated_at: string
          updated_by: string | null
          versao_leiaute: string | null
        }
        ComputedFields: never
        Insert: {
          ambiente?: string
          ativo?: boolean
          certificado_secret_ref?: string | null
          created_at?: string
          credencial_secret_ref?: string | null
          endpoint?: string | null
          estabelecimento_identificacao?: string | null
          id?: string
          observacoes?: string | null
          responsavel_tecnico?: string | null
          responsavel_tecnico_conselho?: string | null
          retentativas?: number
          singleton?: boolean
          situacao?: string
          timeout_ms?: number
          ultima_sincronizacao?: string | null
          updated_at?: string
          updated_by?: string | null
          versao_leiaute?: string | null
        }
        Update: {
          ambiente?: string
          ativo?: boolean
          certificado_secret_ref?: string | null
          created_at?: string
          credencial_secret_ref?: string | null
          endpoint?: string | null
          estabelecimento_identificacao?: string | null
          id?: string
          observacoes?: string | null
          responsavel_tecnico?: string | null
          responsavel_tecnico_conselho?: string | null
          retentativas?: number
          singleton?: boolean
          situacao?: string
          timeout_ms?: number
          ultima_sincronizacao?: string | null
          updated_at?: string
          updated_by?: string | null
          versao_leiaute?: string | null
        }
        Relationships: []
      }
      sncr_sincronizacoes: {
        Row: {
          created_at: string
          erro: string | null
          evento: string
          executado_por: string | null
          id: string
          ooe_id: string | null
          origem: string
          paciente_id: string | null
          payload_hash: string | null
          protocolo_externo: string | null
          receita_id: string | null
          resposta: Json | null
          status: string
          tentativa: number
          transmitido_em: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          erro?: string | null
          evento: string
          executado_por?: string | null
          id?: string
          ooe_id?: string | null
          origem?: string
          paciente_id?: string | null
          payload_hash?: string | null
          protocolo_externo?: string | null
          receita_id?: string | null
          resposta?: Json | null
          status?: string
          tentativa?: number
          transmitido_em?: string | null
        }
        Update: {
          created_at?: string
          erro?: string | null
          evento?: string
          executado_por?: string | null
          id?: string
          ooe_id?: string | null
          origem?: string
          paciente_id?: string | null
          payload_hash?: string | null
          protocolo_externo?: string | null
          receita_id?: string | null
          resposta?: Json | null
          status?: string
          tentativa?: number
          transmitido_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sncr_sincronizacoes_ooe_id_fkey"
            columns: ["ooe_id"]
            isOneToOne: false
            referencedRelation: "inv_ooe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sncr_sincronizacoes_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sncr_sincronizacoes_receita_id_fkey"
            columns: ["receita_id"]
            isOneToOne: false
            referencedRelation: "farmacia_receitas"
            referencedColumns: ["id"]
          },
        ]
      }
      sol_emerg_atribuicoes: {
        Row: {
          ator_id: string | null
          ator_nome: string | null
          created_at: string
          id: string
          motivo: string | null
          observacao: string | null
          responsavel_anterior_id: string | null
          responsavel_anterior_nome: string | null
          responsavel_novo_id: string | null
          responsavel_novo_nome: string | null
          setor_anterior: Database["public"]["Enums"]["sol_emerg_setor"] | null
          setor_novo: Database["public"]["Enums"]["sol_emerg_setor"]
          solicitacao_id: string
          tratativa_status:
            | Database["public"]["Enums"]["sol_emerg_tratativa_status"]
            | null
        }
        ComputedFields: never
        Insert: {
          ator_id?: string | null
          ator_nome?: string | null
          created_at?: string
          id?: string
          motivo?: string | null
          observacao?: string | null
          responsavel_anterior_id?: string | null
          responsavel_anterior_nome?: string | null
          responsavel_novo_id?: string | null
          responsavel_novo_nome?: string | null
          setor_anterior?: Database["public"]["Enums"]["sol_emerg_setor"] | null
          setor_novo: Database["public"]["Enums"]["sol_emerg_setor"]
          solicitacao_id: string
          tratativa_status?:
            | Database["public"]["Enums"]["sol_emerg_tratativa_status"]
            | null
        }
        Update: {
          ator_id?: string | null
          ator_nome?: string | null
          created_at?: string
          id?: string
          motivo?: string | null
          observacao?: string | null
          responsavel_anterior_id?: string | null
          responsavel_anterior_nome?: string | null
          responsavel_novo_id?: string | null
          responsavel_novo_nome?: string | null
          setor_anterior?: Database["public"]["Enums"]["sol_emerg_setor"] | null
          setor_novo?: Database["public"]["Enums"]["sol_emerg_setor"]
          solicitacao_id?: string
          tratativa_status?:
            | Database["public"]["Enums"]["sol_emerg_tratativa_status"]
            | null
        }
        Relationships: [
          {
            foreignKeyName: "sol_emerg_atribuicoes_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "solicitacoes_emergenciais"
            referencedColumns: ["id"]
          },
        ]
      }
      sol_emerg_eventos: {
        Row: {
          ator_id: string | null
          ator_nome: string | null
          created_at: string
          descricao: string | null
          id: string
          metadata: NonNullable<Json>
          quantidade: number | null
          solicitacao_id: string
          status_anterior:
            | Database["public"]["Enums"]["sol_emerg_status"]
            | null
          status_novo: Database["public"]["Enums"]["sol_emerg_status"] | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ator_id?: string | null
          ator_nome?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          metadata?: NonNullable<Json>
          quantidade?: number | null
          solicitacao_id: string
          status_anterior?:
            | Database["public"]["Enums"]["sol_emerg_status"]
            | null
          status_novo?: Database["public"]["Enums"]["sol_emerg_status"] | null
          tipo: string
        }
        Update: {
          ator_id?: string | null
          ator_nome?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          metadata?: NonNullable<Json>
          quantidade?: number | null
          solicitacao_id?: string
          status_anterior?:
            | Database["public"]["Enums"]["sol_emerg_status"]
            | null
          status_novo?: Database["public"]["Enums"]["sol_emerg_status"] | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "sol_emerg_eventos_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "solicitacoes_emergenciais"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitacoes_emergenciais: {
        Row: {
          atrasada: boolean
          atribuido_em: string | null
          categoria: string | null
          conformidade_pad: string | null
          contexto: Database["public"]["Enums"]["chamado_contexto"]
          created_at: string
          created_by: string | null
          data_resposta: string | null
          data_solicitacao: string
          deleted_at: string | null
          encerrado_em: string | null
          encerrado_por: string | null
          encerramento_obs: string | null
          equipamento_id: string | null
          evidencias: NonNullable<Json>
          excecao_id: string | null
          id: string
          item_descricao: string
          item_fornecido: string | null
          item_id: string | null
          justificativa: string | null
          local_texto: string | null
          lote_id: string | null
          motivo: string
          motivo_transferencia: string | null
          nao_conformidade_id: string | null
          natureza: Database["public"]["Enums"]["sol_emerg_natureza"]
          numero: string
          ooe_id: string | null
          paciente_id: string | null
          pad_id: string | null
          pad_item_id: string | null
          pat_bem_id: string | null
          pendencia: string | null
          prazo_interno: string | null
          prazo_tratativa: string | null
          prescricao_id: string | null
          prioridade: Database["public"]["Enums"]["sol_emerg_prioridade"]
          protocolo: string | null
          quantidade: number
          quantidade_atendida: number
          reaberto_de: string | null
          reaberturas: number
          responsavel_id: string | null
          responsavel_nome: string | null
          responsavel_setor_id: string | null
          responsavel_setor_nome: string | null
          resultado_final: string | null
          risco_assistencial: string | null
          setor_atual: Database["public"]["Enums"]["sol_emerg_setor"] | null
          setor_solicitante: string | null
          solicitante_contato: string | null
          solicitante_id: string | null
          solicitante_nome: string
          status: Database["public"]["Enums"]["sol_emerg_status"]
          subcategoria: string | null
          tipo_item: Database["public"]["Enums"]["sol_emerg_tipo_item"]
          titulo: string | null
          tratativa_status: Database["public"]["Enums"]["sol_emerg_tratativa_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atrasada?: boolean
          atribuido_em?: string | null
          categoria?: string | null
          conformidade_pad?: string | null
          contexto?: Database["public"]["Enums"]["chamado_contexto"]
          created_at?: string
          created_by?: string | null
          data_resposta?: string | null
          data_solicitacao?: string
          deleted_at?: string | null
          encerrado_em?: string | null
          encerrado_por?: string | null
          encerramento_obs?: string | null
          equipamento_id?: string | null
          evidencias?: NonNullable<Json>
          excecao_id?: string | null
          id?: string
          item_descricao: string
          item_fornecido?: string | null
          item_id?: string | null
          justificativa?: string | null
          local_texto?: string | null
          lote_id?: string | null
          motivo: string
          motivo_transferencia?: string | null
          nao_conformidade_id?: string | null
          natureza?: Database["public"]["Enums"]["sol_emerg_natureza"]
          numero?: string
          ooe_id?: string | null
          paciente_id?: string | null
          pad_id?: string | null
          pad_item_id?: string | null
          pat_bem_id?: string | null
          pendencia?: string | null
          prazo_interno?: string | null
          prazo_tratativa?: string | null
          prescricao_id?: string | null
          prioridade?: Database["public"]["Enums"]["sol_emerg_prioridade"]
          protocolo?: string | null
          quantidade?: number
          quantidade_atendida?: number
          reaberto_de?: string | null
          reaberturas?: number
          responsavel_id?: string | null
          responsavel_nome?: string | null
          responsavel_setor_id?: string | null
          responsavel_setor_nome?: string | null
          resultado_final?: string | null
          risco_assistencial?: string | null
          setor_atual?: Database["public"]["Enums"]["sol_emerg_setor"] | null
          setor_solicitante?: string | null
          solicitante_contato?: string | null
          solicitante_id?: string | null
          solicitante_nome: string
          status?: Database["public"]["Enums"]["sol_emerg_status"]
          subcategoria?: string | null
          tipo_item: Database["public"]["Enums"]["sol_emerg_tipo_item"]
          titulo?: string | null
          tratativa_status?: Database["public"]["Enums"]["sol_emerg_tratativa_status"]
          updated_at?: string
        }
        Update: {
          atrasada?: boolean
          atribuido_em?: string | null
          categoria?: string | null
          conformidade_pad?: string | null
          contexto?: Database["public"]["Enums"]["chamado_contexto"]
          created_at?: string
          created_by?: string | null
          data_resposta?: string | null
          data_solicitacao?: string
          deleted_at?: string | null
          encerrado_em?: string | null
          encerrado_por?: string | null
          encerramento_obs?: string | null
          equipamento_id?: string | null
          evidencias?: NonNullable<Json>
          excecao_id?: string | null
          id?: string
          item_descricao?: string
          item_fornecido?: string | null
          item_id?: string | null
          justificativa?: string | null
          local_texto?: string | null
          lote_id?: string | null
          motivo?: string
          motivo_transferencia?: string | null
          nao_conformidade_id?: string | null
          natureza?: Database["public"]["Enums"]["sol_emerg_natureza"]
          numero?: string
          ooe_id?: string | null
          paciente_id?: string | null
          pad_id?: string | null
          pad_item_id?: string | null
          pat_bem_id?: string | null
          pendencia?: string | null
          prazo_interno?: string | null
          prazo_tratativa?: string | null
          prescricao_id?: string | null
          prioridade?: Database["public"]["Enums"]["sol_emerg_prioridade"]
          protocolo?: string | null
          quantidade?: number
          quantidade_atendida?: number
          reaberto_de?: string | null
          reaberturas?: number
          responsavel_id?: string | null
          responsavel_nome?: string | null
          responsavel_setor_id?: string | null
          responsavel_setor_nome?: string | null
          resultado_final?: string | null
          risco_assistencial?: string | null
          setor_atual?: Database["public"]["Enums"]["sol_emerg_setor"] | null
          setor_solicitante?: string | null
          solicitante_contato?: string | null
          solicitante_id?: string | null
          solicitante_nome?: string
          status?: Database["public"]["Enums"]["sol_emerg_status"]
          subcategoria?: string | null
          tipo_item?: Database["public"]["Enums"]["sol_emerg_tipo_item"]
          titulo?: string | null
          tratativa_status?: Database["public"]["Enums"]["sol_emerg_tratativa_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "solicitacoes_emergenciais_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_excecao_id_fkey"
            columns: ["excecao_id"]
            isOneToOne: false
            referencedRelation: "excecoes_regulatorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_nao_conformidade_id_fkey"
            columns: ["nao_conformidade_id"]
            isOneToOne: false
            referencedRelation: "nao_conformidades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_ooe_id_fkey"
            columns: ["ooe_id"]
            isOneToOne: false
            referencedRelation: "inv_ooe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_pad_id_fkey"
            columns: ["pad_id"]
            isOneToOne: false
            referencedRelation: "pads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_pad_item_id_fkey"
            columns: ["pad_item_id"]
            isOneToOne: false
            referencedRelation: "pad_itens_previstos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_pat_bem_id_fkey"
            columns: ["pat_bem_id"]
            isOneToOne: false
            referencedRelation: "pat_bens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_prescricao_id_fkey"
            columns: ["prescricao_id"]
            isOneToOne: false
            referencedRelation: "adm_prescricoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitacoes_emergenciais_reaberto_de_fkey"
            columns: ["reaberto_de"]
            isOneToOne: false
            referencedRelation: "solicitacoes_emergenciais"
            referencedColumns: ["id"]
          },
        ]
      }
      tra_abastecimentos: {
        Row: {
          condutor_id: string | null
          created_at: string
          created_by: string | null
          data: string
          empresa_id: string
          id: string
          km: number | null
          litros: number | null
          posto: string | null
          updated_at: string
          valor: number
          veiculo_id: string
        }
        ComputedFields: never
        Insert: {
          condutor_id?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          empresa_id: string
          id?: string
          km?: number | null
          litros?: number | null
          posto?: string | null
          updated_at?: string
          valor: number
          veiculo_id: string
        }
        Update: {
          condutor_id?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          empresa_id?: string
          id?: string
          km?: number | null
          litros?: number | null
          posto?: string | null
          updated_at?: string
          valor?: number
          veiculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tra_abastecimentos_condutor_id_fkey"
            columns: ["condutor_id"]
            isOneToOne: false
            referencedRelation: "tra_condutores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tra_abastecimentos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tra_abastecimentos_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "tra_veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      tra_checklists: {
        Row: {
          aprovado: boolean
          condutor_id: string | null
          created_at: string
          created_by: string | null
          data: string
          empresa_id: string
          id: string
          itens: NonNullable<Json>
          km: number | null
          observacao: string | null
          tipo: string
          updated_at: string
          veiculo_id: string
        }
        ComputedFields: never
        Insert: {
          aprovado?: boolean
          condutor_id?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          empresa_id: string
          id?: string
          itens?: NonNullable<Json>
          km?: number | null
          observacao?: string | null
          tipo?: string
          updated_at?: string
          veiculo_id: string
        }
        Update: {
          aprovado?: boolean
          condutor_id?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          empresa_id?: string
          id?: string
          itens?: NonNullable<Json>
          km?: number | null
          observacao?: string | null
          tipo?: string
          updated_at?: string
          veiculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tra_checklists_condutor_id_fkey"
            columns: ["condutor_id"]
            isOneToOne: false
            referencedRelation: "tra_condutores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tra_checklists_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tra_checklists_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "tra_veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      tra_condutores: {
        Row: {
          ativo: boolean
          cnh_categoria: string | null
          cnh_numero: string | null
          cnh_validade: string | null
          cpf: string | null
          created_at: string
          created_by: string | null
          empresa_id: string
          id: string
          nome: string
          telefone: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cnh_categoria?: string | null
          cnh_numero?: string | null
          cnh_validade?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          empresa_id: string
          id?: string
          nome: string
          telefone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          ativo?: boolean
          cnh_categoria?: string | null
          cnh_numero?: string | null
          cnh_validade?: string | null
          cpf?: string | null
          created_at?: string
          created_by?: string | null
          empresa_id?: string
          id?: string
          nome?: string
          telefone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tra_condutores_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      tra_documentos: {
        Row: {
          anexos: NonNullable<Json>
          condutor_id: string | null
          created_at: string
          created_by: string | null
          emissao: string | null
          empresa_id: string
          id: string
          numero: string | null
          observacao: string | null
          tipo: string
          updated_at: string
          valor: number | null
          veiculo_id: string | null
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          condutor_id?: string | null
          created_at?: string
          created_by?: string | null
          emissao?: string | null
          empresa_id: string
          id?: string
          numero?: string | null
          observacao?: string | null
          tipo: string
          updated_at?: string
          valor?: number | null
          veiculo_id?: string | null
          vencimento?: string | null
        }
        Update: {
          anexos?: NonNullable<Json>
          condutor_id?: string | null
          created_at?: string
          created_by?: string | null
          emissao?: string | null
          empresa_id?: string
          id?: string
          numero?: string | null
          observacao?: string | null
          tipo?: string
          updated_at?: string
          valor?: number | null
          veiculo_id?: string | null
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tra_documentos_condutor_id_fkey"
            columns: ["condutor_id"]
            isOneToOne: false
            referencedRelation: "tra_condutores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tra_documentos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tra_documentos_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "tra_veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      tra_manutencoes: {
        Row: {
          anexos: NonNullable<Json>
          created_at: string
          created_by: string | null
          data_prevista: string | null
          data_realizada: string | null
          descricao: string
          empresa_id: string
          id: string
          itens: NonNullable<Json>
          km_prevista: number | null
          km_realizada: number | null
          lancamento_id: string | null
          numero_os: string | null
          observacao: string | null
          oficina: string | null
          status: string
          tipo: string
          updated_at: string
          valor_final: number | null
          valor_orcado: number | null
          veiculo_id: string
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          data_prevista?: string | null
          data_realizada?: string | null
          descricao: string
          empresa_id: string
          id?: string
          itens?: NonNullable<Json>
          km_prevista?: number | null
          km_realizada?: number | null
          lancamento_id?: string | null
          numero_os?: string | null
          observacao?: string | null
          oficina?: string | null
          status?: string
          tipo?: string
          updated_at?: string
          valor_final?: number | null
          valor_orcado?: number | null
          veiculo_id: string
        }
        Update: {
          anexos?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          data_prevista?: string | null
          data_realizada?: string | null
          descricao?: string
          empresa_id?: string
          id?: string
          itens?: NonNullable<Json>
          km_prevista?: number | null
          km_realizada?: number | null
          lancamento_id?: string | null
          numero_os?: string | null
          observacao?: string | null
          oficina?: string | null
          status?: string
          tipo?: string
          updated_at?: string
          valor_final?: number | null
          valor_orcado?: number | null
          veiculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tra_manutencoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tra_manutencoes_lancamento_id_fkey"
            columns: ["lancamento_id"]
            isOneToOne: false
            referencedRelation: "fin_lancamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tra_manutencoes_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "tra_veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      tra_veiculos: {
        Row: {
          ano_fabricacao: number | null
          ano_modelo: number | null
          centro_custo_id: string | null
          chassi: string | null
          combustivel: string | null
          cor: string | null
          created_at: string
          created_by: string | null
          empresa_id: string
          id: string
          km_atual: number
          marca: string | null
          modelo: string
          observacao: string | null
          placa: string
          renavam: string | null
          status: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ano_fabricacao?: number | null
          ano_modelo?: number | null
          centro_custo_id?: string | null
          chassi?: string | null
          combustivel?: string | null
          cor?: string | null
          created_at?: string
          created_by?: string | null
          empresa_id: string
          id?: string
          km_atual?: number
          marca?: string | null
          modelo: string
          observacao?: string | null
          placa: string
          renavam?: string | null
          status?: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          ano_fabricacao?: number | null
          ano_modelo?: number | null
          centro_custo_id?: string | null
          chassi?: string | null
          combustivel?: string | null
          cor?: string | null
          created_at?: string
          created_by?: string | null
          empresa_id?: string
          id?: string
          km_atual?: number
          marca?: string | null
          modelo?: string
          observacao?: string | null
          placa?: string
          renavam?: string | null
          status?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tra_veiculos_centro_custo_id_fkey"
            columns: ["centro_custo_id"]
            isOneToOne: false
            referencedRelation: "fin_centros_custo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tra_veiculos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "corp_empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      user_pacientes: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          id: string
          paciente_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          paciente_id: string
          user_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          paciente_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_pacientes_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_scan_prefs: {
        Row: {
          camera_preferida: string | null
          som: boolean
          tela_cheia: boolean
          updated_at: string
          user_id: string
          vibracao: boolean
        }
        ComputedFields: never
        Insert: {
          camera_preferida?: string | null
          som?: boolean
          tela_cheia?: boolean
          updated_at?: string
          user_id: string
          vibracao?: boolean
        }
        Update: {
          camera_preferida?: string | null
          som?: boolean
          tela_cheia?: boolean
          updated_at?: string
          user_id?: string
          vibracao?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      inv_itens_oficiais: {
        Row: {
          almoxarifado_padrao_id: string | null
          anexos: Json | null
          apresentacao: string | null
          calibre: string | null
          categoria: string | null
          classe_controle_id: string | null
          codigo: string | null
          codigo_barras: string | null
          codigo_interno: string | null
          codigo_legado: string | null
          composicao: string | null
          concentracao: string | null
          controla_lote: boolean | null
          controla_serie: boolean | null
          controla_validade: boolean | null
          controle_especial: boolean | null
          controle_regulatorio: string | null
          created_at: string | null
          created_by: string | null
          curva_abc: string | null
          curva_xyz: string | null
          custo_unitario_calculado: number | null
          data_emissao_registro: string | null
          data_validade_registro: string | null
          deleted_at: string | null
          descartavel: boolean | null
          descricao: string | null
          doc_registro_url: string | null
          dominio_estoque: string | null
          especificacao: string | null
          esteril: boolean | null
          exige_documento_anexado: boolean | null
          exige_receita: boolean | null
          exige_retencao: boolean | null
          exige_termo_responsabilidade: boolean | null
          fabricante: string | null
          fator_conversao: number | null
          forma_farmaceutica: string | null
          fornecedor_id: string | null
          fotos: Json | null
          id: string | null
          implantado: boolean | null
          isento_justificativa: string | null
          isento_registro: boolean | null
          limite_ampolas: number | null
          limite_dias_tratamento: number | null
          limite_substancias: number | null
          lista_regulatoria: string | null
          localizacao_id: string | null
          localizacao_padrao: string | null
          nome: string | null
          numero_registro_sanitario: string | null
          observacoes: string | null
          orgao_regulador: string | null
          origem_recurso_default:
            | Database["public"]["Enums"]["origem_recurso"]
            | null
          origem_registro: string | null
          permite_dispensacao_parcial: boolean | null
          permite_fracionamento: boolean | null
          permite_uso_continuo: boolean | null
          ponto_reposicao: number | null
          principio_ativo: string | null
          promovido_em: string | null
          promovido_por: string | null
          qr_token: string | null
          quantidade_maxima: number | null
          quantidade_minima: number | null
          quantidade_por_embalagem: number | null
          registro_anvisa: string | null
          reutilizavel: boolean | null
          situacao_registro:
            | Database["public"]["Enums"]["registro_sanitario_situacao"]
            | null
          status: Database["public"]["Enums"]["inv_item_status"] | null
          subcategoria: string | null
          tamanho: string | null
          temperatura_conservacao: string | null
          tipo: string | null
          tipo_controle_especial: string | null
          tipo_farmacia: Database["public"]["Enums"]["inv_tipo_farmacia"] | null
          tipo_receita: string | null
          unidade_compra: string | null
          unidade_dispensacao: string | null
          unidade_estoque: string | null
          unidade_medida: string | null
          unificado_em: string | null
          unificado_para: string | null
          unificado_por: string | null
          updated_at: string | null
          updated_by: string | null
          validade_receita_dias: number | null
          validade_uso_continuo_dias: number | null
          valor_embalagem: number | null
          valor_medio: number | null
          valor_unitario: number | null
          via_administracao: string | null
        }
        ComputedFields: never
        Insert: {
          almoxarifado_padrao_id?: string | null
          anexos?: Json | null
          apresentacao?: string | null
          calibre?: string | null
          categoria?: string | null
          classe_controle_id?: string | null
          codigo?: string | null
          codigo_barras?: string | null
          codigo_interno?: string | null
          codigo_legado?: string | null
          composicao?: string | null
          concentracao?: string | null
          controla_lote?: boolean | null
          controla_serie?: boolean | null
          controla_validade?: boolean | null
          controle_especial?: boolean | null
          controle_regulatorio?: string | null
          created_at?: string | null
          created_by?: string | null
          curva_abc?: string | null
          curva_xyz?: string | null
          custo_unitario_calculado?: number | null
          data_emissao_registro?: string | null
          data_validade_registro?: string | null
          deleted_at?: string | null
          descartavel?: boolean | null
          descricao?: string | null
          doc_registro_url?: string | null
          dominio_estoque?: string | null
          especificacao?: string | null
          esteril?: boolean | null
          exige_documento_anexado?: boolean | null
          exige_receita?: boolean | null
          exige_retencao?: boolean | null
          exige_termo_responsabilidade?: boolean | null
          fabricante?: string | null
          fator_conversao?: number | null
          forma_farmaceutica?: string | null
          fornecedor_id?: string | null
          fotos?: Json | null
          id?: string | null
          implantado?: boolean | null
          isento_justificativa?: string | null
          isento_registro?: boolean | null
          limite_ampolas?: number | null
          limite_dias_tratamento?: number | null
          limite_substancias?: number | null
          lista_regulatoria?: string | null
          localizacao_id?: string | null
          localizacao_padrao?: string | null
          nome?: string | null
          numero_registro_sanitario?: string | null
          observacoes?: string | null
          orgao_regulador?: string | null
          origem_recurso_default?:
            | Database["public"]["Enums"]["origem_recurso"]
            | null
          origem_registro?: string | null
          permite_dispensacao_parcial?: boolean | null
          permite_fracionamento?: boolean | null
          permite_uso_continuo?: boolean | null
          ponto_reposicao?: number | null
          principio_ativo?: string | null
          promovido_em?: string | null
          promovido_por?: string | null
          qr_token?: string | null
          quantidade_maxima?: number | null
          quantidade_minima?: number | null
          quantidade_por_embalagem?: number | null
          registro_anvisa?: string | null
          reutilizavel?: boolean | null
          situacao_registro?:
            | Database["public"]["Enums"]["registro_sanitario_situacao"]
            | null
          status?: Database["public"]["Enums"]["inv_item_status"] | null
          subcategoria?: string | null
          tamanho?: string | null
          temperatura_conservacao?: string | null
          tipo?: string | null
          tipo_controle_especial?: string | null
          tipo_farmacia?:
            | Database["public"]["Enums"]["inv_tipo_farmacia"]
            | null
          tipo_receita?: string | null
          unidade_compra?: string | null
          unidade_dispensacao?: string | null
          unidade_estoque?: string | null
          unidade_medida?: string | null
          unificado_em?: string | null
          unificado_para?: string | null
          unificado_por?: string | null
          updated_at?: string | null
          updated_by?: string | null
          validade_receita_dias?: number | null
          validade_uso_continuo_dias?: number | null
          valor_embalagem?: number | null
          valor_medio?: number | null
          valor_unitario?: number | null
          via_administracao?: string | null
        }
        Update: {
          almoxarifado_padrao_id?: string | null
          anexos?: Json | null
          apresentacao?: string | null
          calibre?: string | null
          categoria?: string | null
          classe_controle_id?: string | null
          codigo?: string | null
          codigo_barras?: string | null
          codigo_interno?: string | null
          codigo_legado?: string | null
          composicao?: string | null
          concentracao?: string | null
          controla_lote?: boolean | null
          controla_serie?: boolean | null
          controla_validade?: boolean | null
          controle_especial?: boolean | null
          controle_regulatorio?: string | null
          created_at?: string | null
          created_by?: string | null
          curva_abc?: string | null
          curva_xyz?: string | null
          custo_unitario_calculado?: number | null
          data_emissao_registro?: string | null
          data_validade_registro?: string | null
          deleted_at?: string | null
          descartavel?: boolean | null
          descricao?: string | null
          doc_registro_url?: string | null
          dominio_estoque?: string | null
          especificacao?: string | null
          esteril?: boolean | null
          exige_documento_anexado?: boolean | null
          exige_receita?: boolean | null
          exige_retencao?: boolean | null
          exige_termo_responsabilidade?: boolean | null
          fabricante?: string | null
          fator_conversao?: number | null
          forma_farmaceutica?: string | null
          fornecedor_id?: string | null
          fotos?: Json | null
          id?: string | null
          implantado?: boolean | null
          isento_justificativa?: string | null
          isento_registro?: boolean | null
          limite_ampolas?: number | null
          limite_dias_tratamento?: number | null
          limite_substancias?: number | null
          lista_regulatoria?: string | null
          localizacao_id?: string | null
          localizacao_padrao?: string | null
          nome?: string | null
          numero_registro_sanitario?: string | null
          observacoes?: string | null
          orgao_regulador?: string | null
          origem_recurso_default?:
            | Database["public"]["Enums"]["origem_recurso"]
            | null
          origem_registro?: string | null
          permite_dispensacao_parcial?: boolean | null
          permite_fracionamento?: boolean | null
          permite_uso_continuo?: boolean | null
          ponto_reposicao?: number | null
          principio_ativo?: string | null
          promovido_em?: string | null
          promovido_por?: string | null
          qr_token?: string | null
          quantidade_maxima?: number | null
          quantidade_minima?: number | null
          quantidade_por_embalagem?: number | null
          registro_anvisa?: string | null
          reutilizavel?: boolean | null
          situacao_registro?:
            | Database["public"]["Enums"]["registro_sanitario_situacao"]
            | null
          status?: Database["public"]["Enums"]["inv_item_status"] | null
          subcategoria?: string | null
          tamanho?: string | null
          temperatura_conservacao?: string | null
          tipo?: string | null
          tipo_controle_especial?: string | null
          tipo_farmacia?:
            | Database["public"]["Enums"]["inv_tipo_farmacia"]
            | null
          tipo_receita?: string | null
          unidade_compra?: string | null
          unidade_dispensacao?: string | null
          unidade_estoque?: string | null
          unidade_medida?: string | null
          unificado_em?: string | null
          unificado_para?: string | null
          unificado_por?: string | null
          updated_at?: string | null
          updated_by?: string | null
          validade_receita_dias?: number | null
          validade_uso_continuo_dias?: number | null
          valor_embalagem?: number | null
          valor_medio?: number | null
          valor_unitario?: number | null
          via_administracao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_itens_almoxarifado_padrao_id_fkey"
            columns: ["almoxarifado_padrao_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_classe_controle_id_fkey"
            columns: ["classe_controle_id"]
            isOneToOne: false
            referencedRelation: "farmacia_classes_controle"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "inv_localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_localizacoes_arvore"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
        ]
      }
      inv_itens_referencia: {
        Row: {
          almoxarifado_padrao_id: string | null
          anexos: Json | null
          apresentacao: string | null
          calibre: string | null
          categoria: string | null
          classe_controle_id: string | null
          codigo: string | null
          codigo_barras: string | null
          codigo_interno: string | null
          codigo_legado: string | null
          composicao: string | null
          concentracao: string | null
          controla_lote: boolean | null
          controla_serie: boolean | null
          controla_validade: boolean | null
          controle_especial: boolean | null
          controle_regulatorio: string | null
          created_at: string | null
          created_by: string | null
          curva_abc: string | null
          curva_xyz: string | null
          custo_unitario_calculado: number | null
          data_emissao_registro: string | null
          data_validade_registro: string | null
          deleted_at: string | null
          descartavel: boolean | null
          descricao: string | null
          doc_registro_url: string | null
          dominio_estoque: string | null
          especificacao: string | null
          esteril: boolean | null
          exige_documento_anexado: boolean | null
          exige_receita: boolean | null
          exige_retencao: boolean | null
          exige_termo_responsabilidade: boolean | null
          fabricante: string | null
          fator_conversao: number | null
          forma_farmaceutica: string | null
          fornecedor_id: string | null
          fotos: Json | null
          id: string | null
          implantado: boolean | null
          isento_justificativa: string | null
          isento_registro: boolean | null
          limite_ampolas: number | null
          limite_dias_tratamento: number | null
          limite_substancias: number | null
          lista_regulatoria: string | null
          localizacao_id: string | null
          localizacao_padrao: string | null
          nome: string | null
          numero_registro_sanitario: string | null
          observacoes: string | null
          orgao_regulador: string | null
          origem_recurso_default:
            | Database["public"]["Enums"]["origem_recurso"]
            | null
          origem_registro: string | null
          permite_dispensacao_parcial: boolean | null
          permite_fracionamento: boolean | null
          permite_uso_continuo: boolean | null
          ponto_reposicao: number | null
          principio_ativo: string | null
          promovido_em: string | null
          promovido_por: string | null
          qr_token: string | null
          quantidade_maxima: number | null
          quantidade_minima: number | null
          quantidade_por_embalagem: number | null
          registro_anvisa: string | null
          reutilizavel: boolean | null
          situacao_registro:
            | Database["public"]["Enums"]["registro_sanitario_situacao"]
            | null
          status: Database["public"]["Enums"]["inv_item_status"] | null
          subcategoria: string | null
          tamanho: string | null
          temperatura_conservacao: string | null
          tipo: string | null
          tipo_controle_especial: string | null
          tipo_farmacia: Database["public"]["Enums"]["inv_tipo_farmacia"] | null
          tipo_receita: string | null
          unidade_compra: string | null
          unidade_dispensacao: string | null
          unidade_estoque: string | null
          unidade_medida: string | null
          unificado_em: string | null
          unificado_para: string | null
          unificado_por: string | null
          updated_at: string | null
          updated_by: string | null
          validade_receita_dias: number | null
          validade_uso_continuo_dias: number | null
          valor_embalagem: number | null
          valor_medio: number | null
          valor_unitario: number | null
          via_administracao: string | null
        }
        ComputedFields: never
        Insert: {
          almoxarifado_padrao_id?: string | null
          anexos?: Json | null
          apresentacao?: string | null
          calibre?: string | null
          categoria?: string | null
          classe_controle_id?: string | null
          codigo?: string | null
          codigo_barras?: string | null
          codigo_interno?: string | null
          codigo_legado?: string | null
          composicao?: string | null
          concentracao?: string | null
          controla_lote?: boolean | null
          controla_serie?: boolean | null
          controla_validade?: boolean | null
          controle_especial?: boolean | null
          controle_regulatorio?: string | null
          created_at?: string | null
          created_by?: string | null
          curva_abc?: string | null
          curva_xyz?: string | null
          custo_unitario_calculado?: number | null
          data_emissao_registro?: string | null
          data_validade_registro?: string | null
          deleted_at?: string | null
          descartavel?: boolean | null
          descricao?: string | null
          doc_registro_url?: string | null
          dominio_estoque?: string | null
          especificacao?: string | null
          esteril?: boolean | null
          exige_documento_anexado?: boolean | null
          exige_receita?: boolean | null
          exige_retencao?: boolean | null
          exige_termo_responsabilidade?: boolean | null
          fabricante?: string | null
          fator_conversao?: number | null
          forma_farmaceutica?: string | null
          fornecedor_id?: string | null
          fotos?: Json | null
          id?: string | null
          implantado?: boolean | null
          isento_justificativa?: string | null
          isento_registro?: boolean | null
          limite_ampolas?: number | null
          limite_dias_tratamento?: number | null
          limite_substancias?: number | null
          lista_regulatoria?: string | null
          localizacao_id?: string | null
          localizacao_padrao?: string | null
          nome?: string | null
          numero_registro_sanitario?: string | null
          observacoes?: string | null
          orgao_regulador?: string | null
          origem_recurso_default?:
            | Database["public"]["Enums"]["origem_recurso"]
            | null
          origem_registro?: string | null
          permite_dispensacao_parcial?: boolean | null
          permite_fracionamento?: boolean | null
          permite_uso_continuo?: boolean | null
          ponto_reposicao?: number | null
          principio_ativo?: string | null
          promovido_em?: string | null
          promovido_por?: string | null
          qr_token?: string | null
          quantidade_maxima?: number | null
          quantidade_minima?: number | null
          quantidade_por_embalagem?: number | null
          registro_anvisa?: string | null
          reutilizavel?: boolean | null
          situacao_registro?:
            | Database["public"]["Enums"]["registro_sanitario_situacao"]
            | null
          status?: Database["public"]["Enums"]["inv_item_status"] | null
          subcategoria?: string | null
          tamanho?: string | null
          temperatura_conservacao?: string | null
          tipo?: string | null
          tipo_controle_especial?: string | null
          tipo_farmacia?:
            | Database["public"]["Enums"]["inv_tipo_farmacia"]
            | null
          tipo_receita?: string | null
          unidade_compra?: string | null
          unidade_dispensacao?: string | null
          unidade_estoque?: string | null
          unidade_medida?: string | null
          unificado_em?: string | null
          unificado_para?: string | null
          unificado_por?: string | null
          updated_at?: string | null
          updated_by?: string | null
          validade_receita_dias?: number | null
          validade_uso_continuo_dias?: number | null
          valor_embalagem?: number | null
          valor_medio?: number | null
          valor_unitario?: number | null
          via_administracao?: string | null
        }
        Update: {
          almoxarifado_padrao_id?: string | null
          anexos?: Json | null
          apresentacao?: string | null
          calibre?: string | null
          categoria?: string | null
          classe_controle_id?: string | null
          codigo?: string | null
          codigo_barras?: string | null
          codigo_interno?: string | null
          codigo_legado?: string | null
          composicao?: string | null
          concentracao?: string | null
          controla_lote?: boolean | null
          controla_serie?: boolean | null
          controla_validade?: boolean | null
          controle_especial?: boolean | null
          controle_regulatorio?: string | null
          created_at?: string | null
          created_by?: string | null
          curva_abc?: string | null
          curva_xyz?: string | null
          custo_unitario_calculado?: number | null
          data_emissao_registro?: string | null
          data_validade_registro?: string | null
          deleted_at?: string | null
          descartavel?: boolean | null
          descricao?: string | null
          doc_registro_url?: string | null
          dominio_estoque?: string | null
          especificacao?: string | null
          esteril?: boolean | null
          exige_documento_anexado?: boolean | null
          exige_receita?: boolean | null
          exige_retencao?: boolean | null
          exige_termo_responsabilidade?: boolean | null
          fabricante?: string | null
          fator_conversao?: number | null
          forma_farmaceutica?: string | null
          fornecedor_id?: string | null
          fotos?: Json | null
          id?: string | null
          implantado?: boolean | null
          isento_justificativa?: string | null
          isento_registro?: boolean | null
          limite_ampolas?: number | null
          limite_dias_tratamento?: number | null
          limite_substancias?: number | null
          lista_regulatoria?: string | null
          localizacao_id?: string | null
          localizacao_padrao?: string | null
          nome?: string | null
          numero_registro_sanitario?: string | null
          observacoes?: string | null
          orgao_regulador?: string | null
          origem_recurso_default?:
            | Database["public"]["Enums"]["origem_recurso"]
            | null
          origem_registro?: string | null
          permite_dispensacao_parcial?: boolean | null
          permite_fracionamento?: boolean | null
          permite_uso_continuo?: boolean | null
          ponto_reposicao?: number | null
          principio_ativo?: string | null
          promovido_em?: string | null
          promovido_por?: string | null
          qr_token?: string | null
          quantidade_maxima?: number | null
          quantidade_minima?: number | null
          quantidade_por_embalagem?: number | null
          registro_anvisa?: string | null
          reutilizavel?: boolean | null
          situacao_registro?:
            | Database["public"]["Enums"]["registro_sanitario_situacao"]
            | null
          status?: Database["public"]["Enums"]["inv_item_status"] | null
          subcategoria?: string | null
          tamanho?: string | null
          temperatura_conservacao?: string | null
          tipo?: string | null
          tipo_controle_especial?: string | null
          tipo_farmacia?:
            | Database["public"]["Enums"]["inv_tipo_farmacia"]
            | null
          tipo_receita?: string | null
          unidade_compra?: string | null
          unidade_dispensacao?: string | null
          unidade_estoque?: string | null
          unidade_medida?: string | null
          unificado_em?: string | null
          unificado_para?: string | null
          unificado_por?: string | null
          updated_at?: string | null
          updated_by?: string | null
          validade_receita_dias?: number | null
          validade_uso_continuo_dias?: number | null
          valor_embalagem?: number | null
          valor_medio?: number | null
          valor_unitario?: number | null
          via_administracao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_itens_almoxarifado_padrao_id_fkey"
            columns: ["almoxarifado_padrao_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_classe_controle_id_fkey"
            columns: ["classe_controle_id"]
            isOneToOne: false
            referencedRelation: "farmacia_classes_controle"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "inv_localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_localizacoes_arvore"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_itens_unificado_para_fkey"
            columns: ["unificado_para"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
        ]
      }
      v_inv_estoque_disponivel_real: {
        Row: {
          almoxarifado_id: string | null
          disponivel_real: number | null
          item_id: string | null
          lote_id: string | null
          reservado: number | null
          saldo_fisico: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "inv_saldos_almoxarifado_id_fkey"
            columns: ["almoxarifado_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
        ]
      }
      v_inv_estoque_facetado: {
        Row: {
          almoxarifado_id: string | null
          disponivel_real: number | null
          em_transito: number | null
          item_id: string | null
          lote_id: string | null
          reservado: number | null
          saldo_fisico: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "inv_saldos_almoxarifado_id_fkey"
            columns: ["almoxarifado_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
        ]
      }
      v_inv_paciente_completa: {
        Row: {
          codigo_lote: string | null
          data_validade: string | null
          item_codigo: string | null
          item_id: string | null
          item_nome: string | null
          lote_id: string | null
          lote_status: Database["public"]["Enums"]["inv_lote_status"] | null
          paciente_id: string | null
          paciente_nome: string | null
          quantidade_administrada: number | null
          quantidade_consumida: number | null
          quantidade_devolvida: number | null
          quantidade_perdida: number | null
          quantidade_recebida: number | null
          saldo_atualizado_em: string | null
          saldo_domiciliar_estimado: number | null
          tipo_farmacia: string | null
          ultima_conferencia: string | null
          ultima_divergencia: number | null
          ultimas_fotos: Json | null
          ultimo_responsavel: string | null
          unidade_medida: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "adm_saldo_domiciliar_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "adm_saldo_domiciliar_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      v_inv_paciente_equipamentos: {
        Row: {
          assinatura_url: string | null
          ativo: boolean | null
          categoria: string | null
          checklist_devolucao: Json | null
          checklist_entrega: Json | null
          data_entrega: string | null
          data_retirada: string | null
          equipamento_id: string | null
          equipamento_nome: string | null
          equipamento_status: string | null
          localizacao: string | null
          marca: string | null
          modelo: string | null
          numero_serie: string | null
          paciente_id: string | null
          paciente_nome: string | null
          patrimonio: string | null
          responsavel_entrega: string | null
          responsavel_retirada: string | null
          termo_url: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "equipamento_paciente_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipamento_paciente_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "equipamento_paciente_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "equipamento_paciente_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      v_inv_sede_completa: {
        Row: {
          almoxarifado_id: string | null
          almoxarifado_nome: string | null
          codigo_lote: string | null
          data_validade: string | null
          descartes_acumulados: number | null
          disponivel_real: number | null
          em_calibracao: number | null
          em_manutencao: number | null
          em_quarentena: number | null
          em_recall: number | null
          em_separacao: number | null
          em_transito: number | null
          fornecedor_id: string | null
          fornecedor_nome: string | null
          item_codigo: string | null
          item_id: string | null
          item_nome: string | null
          localizacao_id: string | null
          localizacao_nome: string | null
          lote_id: string | null
          lote_status: Database["public"]["Enums"]["inv_lote_status"] | null
          numero_lote_fabricante: string | null
          origem_recurso: string | null
          perdas_acumuladas: number | null
          reservado: number | null
          saldo_fisico: number | null
          tipo_farmacia: string | null
          unidade_medida: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "inv_lotes_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "inv_localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_localizacoes_arvore"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_almoxarifado_id_fkey"
            columns: ["almoxarifado_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_saldos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "inv_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_admin_auditoria_custo_lotes"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["lote_id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_completo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_lotes_minimo"
            referencedColumns: ["id"]
          },
        ]
      }
      v_mapa_patrimonial_totais: {
        Row: {
          calibracao: number | null
          descartes: number | null
          dominio: string | null
          manutencao: number | null
          paciente: number | null
          perdas: number | null
          quarentena: number | null
          recall: number | null
          sede: number | null
          terceiros: number | null
          transito: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_pad_conformidade_itens: {
        Row: {
          conformidade_pad: string | null
          created_at: string | null
          inv_item_id: string | null
          item_id: string | null
          item_nome: string | null
          origem: string | null
          origem_codigo: string | null
          origem_id: string | null
          paciente_id: string | null
          paciente_nome: string | null
          pad_id: string | null
          pad_item_id: string | null
          pad_justificativa: string | null
          quantidade: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_pad_conformidade_resumo: {
        Row: {
          conformes: number | null
          nao_conformes: number | null
          paciente_id: string | null
          paciente_nome: string | null
          parciais: number | null
          sem_pad: number | null
          taxa_conformidade: number | null
          total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_admin_auditoria_custo_lotes: {
        Row: {
          codigo_interno: string | null
          codigo_lote: string | null
          custo_atual: number | null
          custo_calculado_estoque: number | null
          deleted_at: string | null
          fator_conversao: number | null
          fator_total: number | null
          item_id: string | null
          item_nome: string | null
          lote_codigo_interno: string | null
          lote_id: string | null
          numero_lote_fabricante: string | null
          quantidade_lote: number | null
          quantidade_por_embalagem: number | null
          situacao: string | null
          tipo_farmacia: Database["public"]["Enums"]["inv_tipo_farmacia"] | null
          unidade_compra: string | null
          unidade_estoque: string | null
          valor_embalagem: number | null
          valor_total_atual: number | null
          valor_total_calculado: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
        ]
      }
      vw_auditoria: {
        Row: {
          acao: string | null
          codigo_interno: string | null
          created_at: string | null
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          id: string | null
          modulo: string | null
          paciente_id: string | null
          paciente_nome: string | null
          resultado: string | null
          user_id: string | null
          usuario_cargo: string | null
          usuario_email: string | null
          usuario_nome: string | null
          usuario_setor: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_calibracao_status: {
        Row: {
          calibration_date: string | null
          calibration_id: string | null
          categoria: string | null
          certificate_number: string | null
          codigo_interno: string | null
          dias_restantes: number | null
          equipamento_id: string | null
          equipamento_status: string | null
          fornecedor_id: string | null
          localizacao: string | null
          marca: string | null
          modelo: string | null
          next_calibration_date: string | null
          nome: string | null
          numero_serie: string | null
          patrimonio: string | null
          responsavel_tecnico: string | null
          setor_ou_paciente: string | null
          situacao: string | null
          status_calibracao: string | null
          valor: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "calibrations_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_estoque_domiciliar_por_lote: {
        Row: {
          codigo_interno: string | null
          codigo_lote: string | null
          data_fabricacao: string | null
          data_validade: string | null
          elegivel_operacional: boolean | null
          is_fefo: boolean | null
          item_id: string | null
          lote_codigo_interno: string | null
          lote_id: string | null
          lote_status: Database["public"]["Enums"]["inv_lote_status"] | null
          numero_lote_fabricante: string | null
          paciente_id: string | null
          paciente_nome: string | null
          primeira_movimentacao: string | null
          prioridade_fefo: number | null
          produto: string | null
          qtd_administrada: number | null
          qtd_consumida: number | null
          qtd_devolvida: number | null
          qtd_perdida: number | null
          qtd_recebida: number | null
          saldo_atualizado_em: string | null
          saldo_domiciliar: number | null
          situacao_vencimento: string | null
          tipo_farmacia: Database["public"]["Enums"]["inv_tipo_farmacia"] | null
          ultima_conferencia: string | null
          ultima_divergencia: number | null
          ultima_movimentacao: string | null
          unidade_dispensacao: string | null
          unidade_estoque: string | null
          valor_total_lote: number | null
          valor_unitario: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_farmacia_catalogo_fefo: {
        Row: {
          item_id: string | null
          lote_prioritario_codigo: string | null
          lote_prioritario_id: string | null
          lotes_ativos: number | null
          proximo_vencimento: string | null
          saldo_lote_prioritario: number | null
          saldo_total: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
        ]
      }
      vw_inv_alertas: {
        Row: {
          categoria: string | null
          codigo_interno: string | null
          data_referencia: string | null
          detalhe: string | null
          item_id: string | null
          lote_id: string | null
          severidade: string | null
          titulo: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_inv_conferencia_farmacia_kpis: {
        Row: {
          materiais_conferidos: number | null
          materiais_pendentes: number | null
          medicamentos_conferidos: number | null
          medicamentos_pendentes: number | null
          total_pendentes: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_inv_curva_abc: {
        Row: {
          classe: string | null
          codigo_interno: string | null
          item_id: string | null
          nome: string | null
          valor: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "inv_movimentacoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_movimentacoes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
        ]
      }
      vw_inv_estoque_por_lote: {
        Row: {
          almoxarifado_id: string | null
          almoxarifado_nome: string | null
          bloqueado: boolean | null
          categoria: string | null
          codigo: string | null
          codigo_interno: string | null
          codigo_lote: string | null
          custo_unitario: number | null
          data_entrada: string | null
          data_fabricacao: string | null
          data_validade: string | null
          dias_para_vencer: number | null
          fabricante: string | null
          fator_conversao: number | null
          fornecedor_id: string | null
          gtin: string | null
          implantado: boolean | null
          is_fefo: boolean | null
          item_id: string | null
          item_status: Database["public"]["Enums"]["inv_item_status"] | null
          localizacao_logica:
            | Database["public"]["Enums"]["saldo_localizacao_logica"]
            | null
          lote_codigo_interno: string | null
          lote_id: string | null
          lote_status: Database["public"]["Enums"]["inv_lote_status"] | null
          motivo_quarentena:
            | Database["public"]["Enums"]["inv_lote_motivo_quarentena"]
            | null
          nota_fiscal: string | null
          numero_lote_fabricante: string | null
          permite_fracionamento: boolean | null
          prioridade_fefo: number | null
          produto: string | null
          quantidade_reservada: number | null
          saldo: number | null
          saldo_disponivel: number | null
          saldo_id: string | null
          situacao_validade: string | null
          tipo_farmacia: Database["public"]["Enums"]["inv_tipo_farmacia"] | null
          unidade_compra: string | null
          unidade_dispensacao: string | null
          unidade_estoque: string | null
          valor_total: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "inv_lotes_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_saldos_almoxarifado_id_fkey"
            columns: ["almoxarifado_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_inv_inconsistencias: {
        Row: {
          almoxarifado_id: string | null
          categoria: string | null
          codigo_interno: string | null
          detalhe: string | null
          item_id: string | null
          nome: string | null
          quantidade: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_inv_item_dados_consolidados: {
        Row: {
          almoxarifado_id: string | null
          apresentacao: string | null
          categoria: string | null
          classe_controle_id: string | null
          codigo: string | null
          codigo_barras: string | null
          codigo_interno: string | null
          codigo_lote: string | null
          concentracao: string | null
          conferido_em: string | null
          conferido_por: string | null
          controla_lote: boolean | null
          controla_validade: boolean | null
          custo_unitario_calculado: number | null
          data_validade: string | null
          descricao: string | null
          fabricante: string | null
          fator_conversao: number | null
          forma_farmaceutica: string | null
          implantado: boolean | null
          item_id: string | null
          localizacao_id: string | null
          lote_custo_unitario: number | null
          lote_fabricante: string | null
          lote_id: string | null
          lote_import_id: string | null
          nome: string | null
          numero_lote_fabricante: string | null
          pendencia_id: string | null
          pendencia_status:
            | Database["public"]["Enums"]["inv_conferencia_status"]
            | null
          permite_fracionamento: boolean | null
          principio_ativo: string | null
          qr_token: string | null
          quantidade_planilha: number | null
          quantidade_por_embalagem: number | null
          registro_anvisa: string | null
          saldo_atual: number | null
          status: Database["public"]["Enums"]["inv_item_status"] | null
          subcategoria: string | null
          tipo_farmacia: Database["public"]["Enums"]["inv_tipo_farmacia"] | null
          unidade_compra: string | null
          unidade_dispensacao: string | null
          unidade_estoque: string | null
          unidade_medida: string | null
          valor_embalagem: number | null
          valor_unitario: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "inv_conferencia_pendente_lote_import_id_fkey"
            columns: ["lote_import_id"]
            isOneToOne: false
            referencedRelation: "inv_import_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_itens_classe_controle_id_fkey"
            columns: ["classe_controle_id"]
            isOneToOne: false
            referencedRelation: "farmacia_classes_controle"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_almoxarifado_id_fkey"
            columns: ["almoxarifado_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "inv_localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_localizacoes_arvore"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_inv_kpis: {
        Row: {
          ajustes_mes: number | null
          consumo_valor_mes: number | null
          entradas_mes: number | null
          inventarios_pendentes: number | null
          itens_abaixo_minimo: number | null
          lotes_prox_vencimento: number | null
          lotes_vencidos: number | null
          perdas_mes: number | null
          saidas_mes: number | null
          valor_total_estoque: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_inv_localizacoes_arvore: {
        Row: {
          almoxarifado_id: string | null
          capacidade: number | null
          codigo: string | null
          deleted_at: string | null
          id: string | null
          nome: string | null
          parent_id: string | null
          qr_token: string | null
          qtd_filhas: number | null
          qtd_itens: number | null
          status: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          almoxarifado_id?: string | null
          capacidade?: number | null
          codigo?: string | null
          deleted_at?: string | null
          id?: string | null
          nome?: string | null
          parent_id?: string | null
          qr_token?: string | null
          qtd_filhas?: never
          qtd_itens?: never
          status?: string | null
          tipo?: string | null
        }
        Update: {
          almoxarifado_id?: string | null
          capacidade?: number | null
          codigo?: string | null
          deleted_at?: string | null
          id?: string | null
          nome?: string | null
          parent_id?: string | null
          qr_token?: string | null
          qtd_filhas?: never
          qtd_itens?: never
          status?: string | null
          tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_localizacoes_almoxarifado_id_fkey"
            columns: ["almoxarifado_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_localizacoes_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "inv_localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_localizacoes_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_localizacoes_arvore"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_inv_lotes_completo: {
        Row: {
          almoxarifado_codigo: string | null
          almoxarifado_id: string | null
          almoxarifado_nome: string | null
          anexos: Json | null
          bloqueado: boolean | null
          certificado_url: string | null
          codigo_lote: string | null
          controla_lote: boolean | null
          created_at: string | null
          created_by: string | null
          custo_unitario: number | null
          data_entrada: string | null
          data_fabricacao: string | null
          data_validade: string | null
          deleted_at: string | null
          descartado_em: string | null
          descartado_por: string | null
          dias_para_vencer: number | null
          fabricante: string | null
          fornecedor_id: string | null
          fornecedor_nome: string | null
          id: string | null
          item_codigo: string | null
          item_descricao: string | null
          item_id: string | null
          item_unidade: string | null
          laudo_url: string | null
          liberado_em: string | null
          liberado_por: string | null
          localizacao_codigo: string | null
          localizacao_id: string | null
          localizacao_nome: string | null
          lote_codigo_interno: string | null
          motivo_bloqueio: string | null
          motivo_quarentena:
            | Database["public"]["Enums"]["inv_lote_motivo_quarentena"]
            | null
          nota_fiscal: string | null
          numero_lote_fabricante: string | null
          numero_serie: string | null
          observacoes: string | null
          qr_token: string | null
          quantidade_disponivel: number | null
          quantidade_inicial: number | null
          quarentena_desde: string | null
          quarentena_por: string | null
          recolhido_em: string | null
          recolhido_por: string | null
          status: Database["public"]["Enums"]["inv_lote_status"] | null
          status_calculado:
            | Database["public"]["Enums"]["inv_lote_status"]
            | null
          updated_at: string | null
          updated_by: string | null
          valor_disponivel: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "inv_lotes_almoxarifado_id_fkey"
            columns: ["almoxarifado_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_lotes_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "inv_localizacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_localizacao_id_fkey"
            columns: ["localizacao_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_localizacoes_arvore"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_inv_lotes_minimo: {
        Row: {
          almoxarifado_id: string | null
          codigo_lote: string | null
          data_validade: string | null
          id: string | null
          item_id: string | null
          numero_lote_fabricante: string | null
          quantidade_referencia: number | null
          status: Database["public"]["Enums"]["inv_lote_status"] | null
        }
        ComputedFields: never
        Insert: {
          almoxarifado_id?: string | null
          codigo_lote?: string | null
          data_validade?: string | null
          id?: string | null
          item_id?: string | null
          numero_lote_fabricante?: string | null
          quantidade_referencia?: never
          status?: Database["public"]["Enums"]["inv_lote_status"] | null
        }
        Update: {
          almoxarifado_id?: string | null
          codigo_lote?: string | null
          data_validade?: string | null
          id?: string | null
          item_id?: string | null
          numero_lote_fabricante?: string | null
          quantidade_referencia?: never
          status?: Database["public"]["Enums"]["inv_lote_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "inv_lotes_almoxarifado_id_fkey"
            columns: ["almoxarifado_id"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_oficiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "inv_itens_referencia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_estoque_por_lote"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_item_dados_consolidados"
            referencedColumns: ["item_id"]
          },
          {
            foreignKeyName: "inv_lotes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "vw_inv_saldo_por_item"
            referencedColumns: ["item_id"]
          },
        ]
      }
      vw_inv_saldo_por_item: {
        Row: {
          categoria: string | null
          codigo_interno: string | null
          item_id: string | null
          nome: string | null
          ponto_reposicao: number | null
          quantidade_maxima: number | null
          quantidade_minima: number | null
          quantidade_total: number | null
          situacao_saldo: string | null
          unidade_medida: string | null
          valor_medio: number | null
          valor_total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_inventario_domiciliar_status: {
        Row: {
          intervalo_dias: number | null
          itens: number | null
          itens_a_repor: number | null
          itens_adicionais: number | null
          itens_criticos: number | null
          paciente_id: string | null
          paciente_nome: string | null
          periodicidade: string | null
          plano_desde: string | null
          proxima_atualizacao: string | null
          situacao: string | null
          tem_plano_vigente: boolean | null
          ultima_atualizacao: string | null
          ultima_movimentacao: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_manutencao_status: {
        Row: {
          codigo_interno: string | null
          codigo_os: string | null
          dias_restantes: number | null
          equipamento_id: string | null
          maintenance_id: string | null
          maintenance_type: string | null
          next_maintenance_date: string | null
          nome: string | null
          situacao: string | null
          status_manutencao: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_movimentacoes_inconsistencias: {
        Row: {
          categoria: string | null
          codigo_interno: string | null
          detalhe: string | null
          equipamento_id: string | null
          equipamento_nome: string | null
          estado_atual: string | null
          movimentacao_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_movimentacoes_pendencias: {
        Row: {
          codigo_interno: string | null
          codigo_mov: string | null
          data_movimentacao: string | null
          data_prevista_retorno: string | null
          destino_label: string | null
          dias_atraso: number | null
          equipamento_id: string | null
          equipamento_nome: string | null
          fornecedor_id: string | null
          fornecedor_nome: string | null
          id: string | null
          paciente_id: string | null
          paciente_nome: string | null
          patrimonio: string | null
          status: Database["public"]["Enums"]["movimentacao_status"] | null
          tipo: Database["public"]["Enums"]["movimentacao_tipo"] | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "movimentacoes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "equipamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_calibracao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "movimentacoes_equipamento_id_fkey"
            columns: ["equipamento_id"]
            isOneToOne: false
            referencedRelation: "vw_manutencao_status"
            referencedColumns: ["equipamento_id"]
          },
          {
            foreignKeyName: "movimentacoes_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_rastreabilidade_kpis: {
        Row: {
          baixados: number | null
          com_fornecedor: number | null
          devolucoes_atrasadas: number | null
          em_calibracao: number | null
          em_estoque: number | null
          em_manutencao: number | null
          em_transito: number | null
          em_uso_paciente: number | null
          emprestados: number | null
          interditados: number | null
          movimentacoes_mes: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_ret_ordens: {
        Row: {
          agendado_para: string | null
          almoxarifado_nome: string | null
          almoxarifado_origem: string | null
          codigo: string | null
          concluido_em: string | null
          condutor_id: string | null
          conferido_em: string | null
          created_at: string | null
          created_by: string | null
          destino_definido_em: string | null
          dominio: Database["public"]["Enums"]["ret_dominio"] | null
          id: string | null
          justificativa: string | null
          local_livre: string | null
          motivo: Database["public"]["Enums"]["ret_motivo"] | null
          origem: Database["public"]["Enums"]["ret_origem"] | null
          paciente_id: string | null
          paciente_nome: string | null
          recebido_em: string | null
          retirado_em: string | null
          status: Database["public"]["Enums"]["ret_status"] | null
          tem_equipamento: boolean | null
          total_itens: number | null
          total_previsto: number | null
          total_retirado: number | null
          transporte_interno: boolean | null
          veiculo: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "ret_ordens_almoxarifado_origem_fkey"
            columns: ["almoxarifado_origem"]
            isOneToOne: false
            referencedRelation: "inv_almoxarifados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ret_ordens_paciente_id_fkey"
            columns: ["paciente_id"]
            isOneToOne: false
            referencedRelation: "pacientes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _admin_log: {
        Args: {
          _action: string
          _id: string
          _meta: Json
          _status: string
          _tipo: string
        }
        Returns: undefined
      }
      _admin_require: { Args: Record<PropertyKey, never>; Returns: string }
      _admin_wrap: {
        Args: {
          _acao: string
          _bloqueios: Json
          _criado_em: string
          _criado_por: string
          _found: boolean
          _id: string
          _justificativa: string
          _resumo: string
          _status: string
          _tipo: string
          _vinculos: Json
        }
        Returns: Json
      }
      _corp_demanda_visivel: {
        Args: {
          _dest: Database["public"]["Enums"]["corp_interface"]
          _emp: string
          _orig: Database["public"]["Enums"]["corp_interface"]
          _resp: string
          _restrita: boolean
          _solic: string
        }
        Returns: boolean
      }
      _corp_notificar: {
        Args: {
          _dedupe: string
          _entity: string
          _entity_type: string
          _link: string
          _mensagem: string
          _titulo: string
          _user: string
        }
        Returns: undefined
      }
      _corp_pub_alcanca: {
        Args: {
          _dest: string[]
          _empresa: string
          _interface: Database["public"]["Enums"]["corp_interface"]
          _publico: string
          _user: string
        }
        Returns: boolean
      }
      _corp_pub_visivel: {
        Args: {
          _autor: string
          _dest: string[]
          _empresa: string
          _interface: Database["public"]["Enums"]["corp_interface"]
          _publico: string
          _status: string
        }
        Returns: boolean
      }
      _corp_tarefa_link: {
        Args: { _interface: Database["public"]["Enums"]["corp_interface"] }
        Returns: string
      }
      _entrega_marcar_em_rota_exec: {
        Args: {
          _idempotency_key: string
          _motorista: string
          _ooe_id: string
          _uid: string
          _veiculo: string
        }
        Returns: Json
      }
      _fin_baixas_recalcular: {
        Args: { _lanc: string }
        Returns: {
          anexos: NonNullable<Json>
          atividade: string | null
          cancelado_motivo: string | null
          categoria_id: string | null
          centro_custo_id: string | null
          conta_bancaria_id: string | null
          contraparte_id: string | null
          contrato: string | null
          created_at: string
          created_by: string | null
          data_competencia: string | null
          data_emissao: string | null
          data_pagamento: string | null
          data_vencimento: string
          desconto: number
          descricao: string
          documento_numero: string | null
          empresa_id: string
          forma_pagamento: string | null
          grupo_id: string | null
          id: string
          juros: number
          observacao: string | null
          origem: string
          origem_id: string | null
          parcela_numero: number
          parcela_total: number
          projeto: string | null
          recorrencia: string
          setor: string | null
          status: string
          tipo: string
          updated_at: string
          valor: number
          valor_pago: number | null
        }
        SetofOptions: {
          from: "*"
          to: "fin_lancamentos"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      _fin_compra_demanda_checar: {
        Args: { _demanda: string; _empresa: string }
        Returns: {
          aprovada_em: string | null
          aprovada_por: string | null
          cancelado_em: string | null
          categoria_id: string
          chave_idempotencia: string
          concluido_em: string | null
          created_at: string
          descricao: string
          empresa_id: string | null
          id: string
          interface_destino: Database["public"]["Enums"]["corp_interface"]
          interface_origem: Database["public"]["Enums"]["corp_interface"]
          origem_id: string | null
          origem_tabela: string | null
          prazo: string | null
          prioridade: string
          protocolo: string
          resolucao: string | null
          resolvido_em: string | null
          responsavel_id: string | null
          restrita: boolean
          setor_destino: string | null
          setor_origem: string | null
          solicitante_id: string
          status: string
          titulo: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "corp_demandas"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      _fin_compra_evento_demanda: {
        Args: {
          _compra: string
          _dados: Json
          _dedupe: string
          _demanda: string
          _mensagem: string
        }
        Returns: undefined
      }
      _fin_compra_rotulo: { Args: { _s: string }; Returns: string }
      _hml_assert_admin: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _hml_collect_anchors: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _home_stock_authorized_aggregates: {
        Args: Record<PropertyKey, never>
        Returns: {
          atualizado_em: string
          item_id: string
          lote_id: string
          paciente_id: string
          primeira_administracao: string
          qtd_administrada: number
          quantidade_estimada: number
          ultima_administracao: string
        }[]
      }
      _inv_conferencia_require: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _inv_import_classificar: {
        Args: { _aba: string; _categoria: string; _descricao: string }
        Returns: {
          confianca: Database["public"]["Enums"]["inv_import_confianca"]
          origem: Database["public"]["Enums"]["inv_import_origem_class"]
          tipo: Database["public"]["Enums"]["inv_import_tipo_destino"]
        }[]
      }
      _inv_import_require: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      _inv_is_concentracao: { Args: { u: string }; Returns: boolean }
      _inv_recalc_implantado: { Args: { _item_id: string }; Returns: undefined }
      _ooe_calcular_dispensa: {
        Args: { _ooe_item_id: string }
        Returns: {
          fator_aplicado: number
          mensagem: string
          origem: string
          quantidade_dispensar: number
          quantidade_necessidade: number
          status: string
          unidade_estoque: string
          unidade_necessidade: string
        }[]
      }
      _ooe_equivalencia_bloqueio: {
        Args: {
          _quantidade: number
          _quantidade_por_embalagem: number
          _unidade_compra: string
          _unidade_estoque: string
          _unidade_necessidade: string
        }
        Returns: string
      }
      _ooe_farmacia_tudo_dispensado: {
        Args: { _ooe_id: string }
        Returns: boolean
      }
      _ooe_item_exigir_prescricao_valida: {
        Args: { _ooe_item_id: string }
        Returns: undefined
      }
      _ooe_item_quantidade_alvo: {
        Args: { _ooe_item_id: string }
        Returns: number
      }
      _ooe_resolver_quantidade_v2: {
        Args: { _item_id?: string; _ooe_item_id: string }
        Returns: Json
      }
      _ooe_texto_normalizado: { Args: { _valor: string }; Returns: string }
      _ooe_unidade_normalizada: { Args: { _valor: string }; Returns: string }
      _ooe_validar_mala_compativel: {
        Args: { _ooe_id: string; _validar_fefo?: boolean }
        Returns: Json
      }
      _rd_reconciliar_carga_transito: {
        Args: { _ooe_id: string; _uid: string }
        Returns: number
      }
      _ret_log: {
        Args: {
          _de: Database["public"]["Enums"]["ret_status"]
          _det?: Json
          _evento: string
          _ordem: string
          _para: Database["public"]["Enums"]["ret_status"]
        }
        Returns: undefined
      }
      _ret_require: {
        Args: { _roles: Database["public"]["Enums"]["app_role"][] }
        Returns: undefined
      }
      _rpc_idemp_check: {
        Args: { _chave: string; _rpc: string }
        Returns: Json
      }
      _rpc_idemp_save: {
        Args: { _chave: string; _resultado: Json; _rpc: string }
        Returns: undefined
      }
      _uuid_or_null: { Args: { _t: string }; Returns: string }
      adm_gerar_aprazamentos: {
        Args: { _ate?: string; _prescricao_item_id: string }
        Returns: Json
      }
      adm_marcar_atrasos: { Args: { _toleranci_min?: number }; Returns: number }
      adm_pode_administrar: { Args: { _uid: string }; Returns: boolean }
      adm_pode_prescrever: { Args: { _uid: string }; Returns: boolean }
      adm_pode_validar_correcao: { Args: { _uid: string }; Returns: boolean }
      adm_pode_ver: { Args: { _uid: string }; Returns: boolean }
      admin_analisar_registro: {
        Args: { _id: string; _tipo: string }
        Returns: Json
      }
      admin_arquivar_documento_ged: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_arquivar_pad: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_buscar_registros: {
        Args: {
          _ate?: string
          _de?: string
          _limit?: number
          _offset?: number
          _q?: string
          _status?: string[]
          _tipos?: string[]
        }
        Returns: Json
      }
      admin_cancelar_nc: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_cancelar_ooe: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_cancelar_recall: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_cancelar_solicitacao_emergencial: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_corrigir_lote: {
        Args: { _campos: Json; _lote_id: string; _motivo: string }
        Returns: Json
      }
      admin_corrigir_saldo_valor: {
        Args: {
          _lote_id: string
          _motivo: string
          _novo_custo_unitario: number
          _novo_saldo: number
          _tipo_valor?: string
        }
        Returns: Json
      }
      admin_decidir_cadastro: {
        Args: {
          _decisao: string
          _motivo?: string
          _paciente_ids?: string[]
          _roles?: Database["public"]["Enums"]["app_role"][]
          _target: string
          _tipo_lotacao?: Database["public"]["Enums"]["tipo_lotacao"]
        }
        Returns: undefined
      }
      admin_excluir_almoxarifado_sem_uso: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_excluir_equipamento_sem_historico: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_excluir_fornecedor_sem_uso: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_excluir_item_sem_movimentacao: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_excluir_localizacao_sem_uso: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_excluir_ooe_rascunho: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_excluir_paciente_sem_vinculos: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_excluir_pad_sem_vinculos: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_inativar_almoxarifado: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_inativar_equipamento: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_inativar_fornecedor: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_inativar_item: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_inativar_localizacao: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_inativar_paciente: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_inativar_usuario: {
        Args: { _id: string; _justificativa: string }
        Returns: Json
      }
      admin_item_excluir_definitivo: {
        Args: {
          _codigo_confirmacao: string
          _id: string
          _justificativa: string
        }
        Returns: Json
      }
      admin_item_previa_exclusao: { Args: { _id: string }; Returns: Json }
      admin_lixeira_expurgar: { Args: { _id: string }; Returns: Json }
      admin_lixeira_restaurar: { Args: { _id: string }; Returns: Json }
      admin_pad_excluir_definitivo: { Args: { _id: string }; Returns: Json }
      admin_revoke_user_sessions: {
        Args: { _target: string }
        Returns: undefined
      }
      admin_set_user_roles: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _target: string
        }
        Returns: undefined
      }
      admin_set_user_status: {
        Args: {
          _status: Database["public"]["Enums"]["user_status"]
          _target: string
        }
        Returns: undefined
      }
      admin_update_user_basic: {
        Args: { _full_name: string; _target: string; _telefone: string }
        Returns: undefined
      }
      audit_registrar: {
        Args: {
          _acao: string
          _codigo_interno?: string
          _detalhes?: Json
          _entity_id?: string
          _entity_type?: string
          _modulo: string
          _paciente_id?: string
          _resultado?: string
        }
        Returns: string
      }
      calc_inv_lote_validade_status: {
        Args: {
          _quantidade: number
          _status_manual: Database["public"]["Enums"]["inv_lote_status"]
          _validade: string
        }
        Returns: Database["public"]["Enums"]["inv_lote_status"]
      }
      can_release_equipment: {
        Args: { _current_maintenance_id?: string; _equipment_id: string }
        Returns: Json
      }
      cancelar_os: {
        Args: { _id: string; _motivo: string }
        Returns: undefined
      }
      chamado_acao: {
        Args: {
          _acao: string
          _anexos?: Json
          _id: string
          _idempotency_key?: string
          _motivo?: string
          _responsavel_id?: string
          _setor?: Database["public"]["Enums"]["sol_emerg_setor"]
          _texto?: string
        }
        Returns: Json
      }
      chamado_andamento_registrar: {
        Args: {
          _aba: string
          _acao?: string
          _anexos?: Json
          _chamado_id: string
          _descricao: string
          _pendencia?: string
          _prazo?: string
          _proximo_responsavel_id?: string
          _resultado?: string
          _tratativa_id?: string
        }
        Returns: string
      }
      chamado_criar: {
        Args: {
          _categoria?: string
          _contexto: Database["public"]["Enums"]["chamado_contexto"]
          _descricao: string
          _equipamento_id?: string
          _local_texto?: string
          _natureza?: Database["public"]["Enums"]["sol_emerg_natureza"]
          _paciente_id?: string
          _pat_bem_id?: string
          _prazo?: string
          _prioridade?: Database["public"]["Enums"]["sol_emerg_prioridade"]
          _setor_solicitante?: string
          _solicitante_contato?: string
          _subcategoria?: string
          _tipo_item?: Database["public"]["Enums"]["sol_emerg_tipo_item"]
          _titulo: string
        }
        Returns: string
      }
      chamado_encerrar: {
        Args: { _id: string; _obs?: string; _resultado_final: string }
        Returns: undefined
      }
      chamado_proximo_protocolo: {
        Args: { _contexto: Database["public"]["Enums"]["chamado_contexto"] }
        Returns: string
      }
      chamado_reabrir: {
        Args: { _id: string; _justificativa: string }
        Returns: undefined
      }
      chamado_tratativa_criar: {
        Args: {
          _chamado_id: string
          _descricao?: string
          _documento_id?: string
          _equipamento_id?: string
          _maintenance_id?: string
          _obrigatoria?: boolean
          _ooe_id?: string
          _pat_bem_id?: string
          _prazo?: string
          _req_id?: string
          _responsavel_id?: string
          _ret_ordem_id?: string
          _setor: Database["public"]["Enums"]["sol_emerg_setor"]
          _tipo: Database["public"]["Enums"]["chamado_trat_tipo"]
          _titulo?: string
        }
        Returns: string
      }
      chamado_tratativa_status: {
        Args: {
          _id: string
          _justificativa?: string
          _novo: Database["public"]["Enums"]["chamado_trat_status"]
          _obs?: string
        }
        Returns: undefined
      }
      contagem_abrir: {
        Args: {
          _almoxarifado_id?: string
          _escopo: string
          _idempotency_key?: string
          _observacoes?: string
          _paciente_id?: string
          _tolerancia_percentual?: number
        }
        Returns: Json
      }
      contagem_finalizar: {
        Args: {
          _abrir_nc?: boolean
          _criticidade?: string
          _gerar_ajustes?: boolean
          _idempotency_key?: string
          _inventario_id: string
        }
        Returns: Json
      }
      contagem_registrar_item: {
        Args: {
          _estado_item?: string
          _fotos?: Json
          _idempotency_key?: string
          _inventario_id: string
          _item_id: string
          _justificativa?: string
          _lote_id: string
          _quantidade_encontrada: number
        }
        Returns: Json
      }
      corp_demanda_comentar: {
        Args: {
          _anexo_mime?: string
          _anexo_nome?: string
          _anexo_path?: string
          _id: string
          _mensagem: string
        }
        Returns: string
      }
      corp_demanda_compras: {
        Args: { _demanda: string }
        Returns: {
          conta_gerada: boolean
          created_at: string
          empresa_id: string
          id: string
          status: string
          titulo: string
          updated_at: string
        }[]
      }
      corp_demanda_criar: {
        Args: {
          _categoria: string
          _chave: string
          _descricao: string
          _empresa?: string
          _interface_destino: Database["public"]["Enums"]["corp_interface"]
          _interface_origem: Database["public"]["Enums"]["corp_interface"]
          _prazo: string
          _prioridade: string
          _responsavel: string
          _restrita?: boolean
          _setor_destino: string
          _setor_origem: string
          _titulo: string
        }
        Returns: string
      }
      corp_demanda_encaminhar: {
        Args: {
          _id: string
          _interface_destino: Database["public"]["Enums"]["corp_interface"]
          _mensagem: string
          _responsavel: string
          _setor_destino: string
        }
        Returns: undefined
      }
      corp_demanda_meus_papeis: {
        Args: { _id: string }
        Returns: {
          executor: boolean
          gestor: boolean
          master: boolean
          solicitante: boolean
        }[]
      }
      corp_demanda_pode_ver: { Args: { _id: string }; Returns: boolean }
      corp_demanda_transicionar: {
        Args: { _id: string; _mensagem: string; _para: string }
        Returns: string
      }
      corp_demanda_vincular_origem: {
        Args: { _id: string; _origem: string; _tabela: string }
        Returns: undefined
      }
      corp_diretorio: {
        Args: Record<PropertyKey, never>
        Returns: {
          ativo: boolean
          cargo: string
          contato: string
          empresa_id: string
          foto_path: string
          id: string
          nome: string
          setor: string
        }[]
      }
      corp_evento_confirmar_participacao: {
        Args: { _id: string }
        Returns: undefined
      }
      corp_evento_gerencia: { Args: { _evento: string }; Returns: boolean }
      corp_evento_integrante: { Args: { _evento: string }; Returns: boolean }
      corp_is_master: { Args: { _uid: string }; Returns: boolean }
      corp_minhas_interfaces: {
        Args: Record<PropertyKey, never>
        Returns: {
          empresa_id: string
          interface: Database["public"]["Enums"]["corp_interface"]
          nivel: Database["public"]["Enums"]["corp_nivel"]
        }[]
      }
      corp_nivel_rank: {
        Args: { _n: Database["public"]["Enums"]["corp_nivel"] }
        Returns: number
      }
      corp_perfil_salvar: {
        Args: {
          _cargo?: string
          _contato: string
          _empresa?: string
          _foto_path: string
          _responsabilidades?: string
          _setor?: string
          _user: string
        }
        Returns: undefined
      }
      corp_pode: {
        Args: {
          _empresa?: string
          _interface: Database["public"]["Enums"]["corp_interface"]
          _nivel: Database["public"]["Enums"]["corp_nivel"]
        }
        Returns: boolean
      }
      corp_pode_iface: {
        Args: {
          _empresa?: string
          _iface: Database["public"]["Enums"]["corp_interface"]
          _nivel: Database["public"]["Enums"]["corp_nivel"]
        }
        Returns: boolean
      }
      corp_pub_comentar: {
        Args: { _conteudo: string; _pub: string }
        Returns: string
      }
      corp_pub_comentario_ocultar: {
        Args: { _id: string; _motivo: string }
        Returns: undefined
      }
      corp_pub_moderador: {
        Args: {
          _empresa: string
          _interface: Database["public"]["Enums"]["corp_interface"]
          _publico: string
        }
        Returns: boolean
      }
      corp_pub_moderar: {
        Args: { _acao: string; _id: string; _motivo: string }
        Returns: undefined
      }
      corp_pub_pode_ver: { Args: { _id: string }; Returns: boolean }
      corp_pub_publicar: {
        Args: {
          _anexos: Json
          _chave: string
          _conteudo: string
          _destinatarios: string[]
          _empresa: string
          _interface: Database["public"]["Enums"]["corp_interface"]
          _mencoes: string[]
          _publico: string
          _tipo: string
          _titulo: string
        }
        Returns: string
      }
      corp_pub_reagir: {
        Args: { _pub: string; _tipo: string }
        Returns: undefined
      }
      corp_pub_responder: {
        Args: { _conteudo: string; _pub: string; _resposta_a: string }
        Returns: string
      }
      corp_reuniao_gerar_tarefas: {
        Args: { _evento: string; _ids: string[] }
        Returns: number
      }
      corp_reuniao_salvar: {
        Args: { _dados: Json; _evento: string }
        Returns: string
      }
      corp_tarefas_lembrar_prazos: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      count_active_admins: { Args: { _exclude?: string }; Returns: number }
      criar_item_e_receber: {
        Args: {
          _codigo_alt: Json
          _item_payload: Json
          _lote_payload: Json
          _rascunho_id: string
          _recebimento: Json
        }
        Returns: Json
      }
      cur_matricula_transferir: {
        Args: { _origem: string; _turma_destino: string }
        Returns: string
      }
      dom_conferencia_fisica_registrar: {
        Args: {
          _idempotency_key?: string
          _itens: Json
          _origem?: string
          _paciente_id: string
        }
        Returns: Json
      }
      dom_consumo_registrar: {
        Args: {
          p_itens: Json
          p_paciente: string
          p_periodo_fim: string
          p_periodo_inicio: string
          p_ref: string
        }
        Returns: Json
      }
      dom_inventario_ajustar: {
        Args: {
          p_item: string
          p_justificativa: string
          p_lote: string
          p_paciente: string
          p_quantidade_contada: number
          p_ref: string
        }
        Returns: Json
      }
      dom_pode_controlar: { Args: { _uid: string }; Returns: boolean }
      enforce_active_user: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      entrega_buscar_estoque: {
        Args: { _limit?: number; _q: string }
        Returns: Json
      }
      entrega_cancelar: {
        Args: { _idempotency_key?: string; _motivo: string; _ooe_id: string }
        Returns: Json
      }
      entrega_cancelar_em_rota: {
        Args: { _idempotency_key?: string; _motivo: string; _ooe_id: string }
        Returns: Json
      }
      entrega_condutor_retirar: {
        Args: {
          _condutor_nome?: string
          _idempotency_key?: string
          _ooe_id: string
          _veiculo?: string
          _volumes?: number
        }
        Returns: Json
      }
      entrega_conferir: {
        Args: { _idempotency_key?: string; _ooe_id: string }
        Returns: Json
      }
      entrega_confirmar_ordem: {
        Args: { _linhas: Json; _observacoes?: string; _paciente_id: string }
        Returns: Json
      }
      entrega_confirmar_recebimento: {
        Args: {
          _idempotency_key?: string
          _linhas: Json
          _observacoes?: string
          _ooe_id: string
        }
        Returns: Json
      }
      entrega_iniciar_separacao: {
        Args: { _idempotency_key?: string; _ooe_id: string }
        Returns: Json
      }
      entrega_liberar_saida:
        | {
            Args: { _idempotency_key?: string; _ooe_id: string }
            Returns: Json
          }
        | {
            Args: {
              _idempotency_key?: string
              _ooe_id: string
              _volumes?: number
            }
            Returns: Json
          }
      entrega_marcar_em_rota: {
        Args: {
          _idempotency_key?: string
          _motorista?: string
          _ooe_id: string
          _veiculo?: string
        }
        Returns: Json
      }
      entrega_marcar_separada: {
        Args: { _idempotency_key?: string; _ooe_id: string }
        Returns: Json
      }
      entrega_registrar_retorno_rota: {
        Args: { _idempotency_key?: string; _motivo?: string; _ooe_id: string }
        Returns: Json
      }
      equipamento_instalar: {
        Args: {
          _acessorios?: Json
          _assinatura_path?: string
          _condicoes_ambiente?: Json
          _conforme_manual?: boolean
          _equipamento_id: string
          _fotos?: string[]
          _idempotency_key?: string
          _liberar_uso?: boolean
          _local_instalacao?: string
          _movimentacao_id?: string
          _observacoes?: string
          _paciente_id?: string
          _pendencias?: string
          _resultado?: string
          _tecnico_id?: string
        }
        Returns: Json
      }
      estoque_liberar_reserva: {
        Args: {
          _idempotency_key?: string
          _motivo: string
          _reserva_id: string
        }
        Returns: Json
      }
      estoque_reservar: {
        Args: {
          _almoxarifado_id: string
          _idempotency_key?: string
          _item_id: string
          _lote_id?: string
          _observacoes?: string
          _paciente_id?: string
          _pad_id?: string
          _prescricao_id?: string
          _quantidade: number
          _valida_ate?: string
        }
        Returns: Json
      }
      excecao_registrar: {
        Args: {
          _entidade_id: string
          _entidade_tipo: string
          _evidencia_ged_id?: string
          _idempotency_key?: string
          _item_id?: string
          _lote_id?: string
          _motivo_estruturado: Database["public"]["Enums"]["motivo_excecao"]
          _motivo_texto: string
          _paciente_id?: string
          _prazo_regularizacao?: string
          _regra_descricao?: string
          _tipo_regra: Database["public"]["Enums"]["regra_excecao_tipo"]
        }
        Returns: Json
      }
      farmacia_baixa_historica_sem_lote: {
        Args: { _almox_id: string; _itens: Json; _origem?: string }
        Returns: Json
      }
      farmacia_baixa_historica_sem_lote_admin: {
        Args: {
          _actor_id: string
          _almox_id: string
          _itens: Json
          _origem?: string
        }
        Returns: Json
      }
      farmacia_dispensar:
        | {
            Args: {
              _almoxarifado_id: string
              _excecao_justificativa?: string
              _farmaceutico_responsavel_id?: string
              _idempotency_key?: string
              _item_id: string
              _lote_id?: string
              _observacoes?: string
              _ooe_id?: string
              _ooe_item_id?: string
              _origem_recurso?: Database["public"]["Enums"]["origem_recurso"]
              _paciente_id?: string
              _prescricao_id?: string
              _quantidade: number
              _receita_documento_ged_id?: string
              _reserva_id?: string
            }
            Returns: Json
          }
        | {
            Args: {
              _almoxarifado_id: string
              _excecao_justificativa?: string
              _farmaceutico_responsavel_id?: string
              _idempotency_key?: string
              _item_id: string
              _lote_id?: string
              _observacoes?: string
              _ooe_id?: string
              _origem_recurso?: Database["public"]["Enums"]["origem_recurso"]
              _paciente_id?: string
              _prescricao_id?: string
              _quantidade: number
              _receita_documento_ged_id?: string
              _reserva_id?: string
            }
            Returns: Json
          }
      farmacia_item_regulatorio_definir: {
        Args: {
          _controle: string
          _item_id: string
          _lista?: string
          _overrides?: Json
        }
        Returns: Json
      }
      farmacia_receita_cancelar: {
        Args: { _motivo: string; _receita_id: string }
        Returns: Json
      }
      farmacia_receita_dispensado: {
        Args: { _receita_id: string }
        Returns: number
      }
      farmacia_receita_registrar: { Args: { _dados: Json }; Returns: Json }
      farmacia_receita_saldo: { Args: { _receita_id: string }; Returns: number }
      farmacia_receita_status_recalcular: {
        Args: { _receita_id: string }
        Returns: undefined
      }
      farmacia_receita_substituir: {
        Args: { _dados: Json; _motivo: string; _receita_id: string }
        Returns: Json
      }
      farmacia_receita_validar: {
        Args: { _aprovada: boolean; _motivo?: string; _receita_id: string }
        Returns: Json
      }
      farmacia_regularizar_dispensa: {
        Args: {
          _almox_id: string
          _data_original: string
          _idempotency_key: string
          _item_id: string
          _lote_id: string
          _lote_informado: string
          _origem: string
          _paciente_id: string
          _paciente_nome: string
          _quantidade: number
        }
        Returns: Json
      }
      farmacia_saida_controlada_validar: {
        Args: {
          _item_id: string
          _lote_id?: string
          _ooe_id?: string
          _paciente_id: string
          _quantidade: number
          _receita_id?: string
        }
        Returns: Json
      }
      fefo_lotes_disponiveis: {
        Args: { _almoxarifado_id?: string; _item_id: string }
        Returns: {
          almoxarifado_id: string
          bloqueado: boolean
          codigo_interno: string
          codigo_lote: string
          data_entrada: string
          data_fabricacao: string
          data_validade: string
          dias_para_vencer: number
          is_fefo: boolean
          lote_id: string
          motivo_quarentena: string
          numero_lote_fabricante: string
          prioridade: number
          saldo: number
          situacao_validade: string
          status: string
        }[]
      }
      fefo_planejar_dispensacao: {
        Args: {
          _almoxarifado_id: string
          _item_id: string
          _quantidade: number
        }
        Returns: Json
      }
      fefo_sugerir_lote: {
        Args: {
          _almoxarifado_id: string
          _item_id: string
          _quantidade: number
        }
        Returns: {
          codigo_lote: string
          data_validade: string
          dias_para_vencer: number
          lote_id: string
          quantidade_disponivel: number
          status: Database["public"]["Enums"]["inv_lote_status"]
        }[]
      }
      fin_compra_decidir: {
        Args: { _compra: string; _decisao: string; _motivo: string }
        Returns: string
      }
      fin_compra_gerar_de_demanda: {
        Args: {
          _categoria?: string
          _centro_custo?: string
          _chave: string
          _demanda: string
          _descricao: string
          _empresa: string
          _titulo: string
          _valor_estimado?: number
        }
        Returns: string
      }
      fin_compra_vincular_demanda: {
        Args: { _compra: string; _demanda: string }
        Returns: string
      }
      fin_estornar_baixa: {
        Args: { _baixa: string; _motivo: string }
        Returns: Json
      }
      fin_registrar_baixa: {
        Args: {
          _chave: string
          _conta: string
          _data: string
          _desconto: number
          _forma: string
          _juros: number
          _lancamento: string
          _observacao: string
          _valor: number
        }
        Returns: Json
      }
      ged_gerar_codigo_interno: {
        Args: { _categoria: string; _setor: string }
        Returns: string
      }
      ged_prefixo: {
        Args: { _categoria: string; _setor: string }
        Returns: string
      }
      gerar_codigo: {
        Args: { _ano?: number; _domain: string }
        Returns: string
      }
      get_profile_names: {
        Args: { _ids: string[] }
        Returns: {
          full_name: string
          id: string
        }[]
      }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_operational_role: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hml_audit: { Args: Record<PropertyKey, never>; Returns: Json }
      hml_purge_all: { Args: { _dry_run?: boolean }; Returns: Json }
      hml_purge_seed: { Args: Record<PropertyKey, never>; Returns: Json }
      inv_conferencia_confirmar: {
        Args: {
          _divergencia_justificativa?: string
          _lotes: Json
          _pendencia_id: string
        }
        Returns: Json
      }
      inv_conferencia_listar: {
        Args: { _limit: number; _lote_id: string; _somente_pendentes: boolean }
        Returns: {
          apresentacao: string
          arquivo_nome: string
          conferido_em: string
          conferido_por: string
          controla_lote: boolean
          controla_serie: boolean
          controla_validade: boolean
          controle_especial: boolean
          created_at: string
          custo_unitario_calculado: number
          exige_lote: boolean
          exige_serie: boolean
          exige_validade: boolean
          fator_conversao: number
          fator_total: number
          item_categoria: string
          item_id: string
          item_nome: string
          linha_import_id: string
          lote_import_id: string
          observacao: string
          pendencia_id: string
          permite_fracionamento: boolean
          quantidade_planilha: number
          quantidade_por_embalagem: number
          status: Database["public"]["Enums"]["inv_conferencia_status"]
          tipo_farmacia: Database["public"]["Enums"]["inv_tipo_farmacia"]
          unidade_compra: string
          unidade_dispensacao: string
          unidade_estoque: string
          valor_embalagem: number
        }[]
      }
      inv_converter_saldo_fracionamento: {
        Args: { p_fator: number; p_justificativa: string; p_saldo_id: string }
        Returns: Json
      }
      inv_corrigir_saldo: {
        Args: {
          p_almoxarifado_id: string
          p_item_id: string
          p_justificativa: string
          p_localizacao?: string
          p_lote_id: string
          p_motivo: string
          p_saldo_fisico: number
        }
        Returns: Json
      }
      inv_equip_revisao_confirmar: {
        Args: {
          _criar_equipamento?: Json
          _equipamento_id?: string
          _fila_id: string
          _unidades: Json
        }
        Returns: Json
      }
      inv_equip_revisao_descartar: {
        Args: { _fila_id: string; _motivo: string }
        Returns: Json
      }
      inv_gtin_eh_valido: { Args: { _codigo: string }; Returns: boolean }
      inv_gtin_normalizar: { Args: { _codigo: string }; Returns: string }
      inv_import_confirmar: { Args: { _lote_id: string }; Returns: Json }
      inv_import_definir_decisao: {
        Args: {
          _campos_alterar?: string[]
          _decisao: Database["public"]["Enums"]["inv_import_decisao"]
          _linha_id: string
          _tipo_destino?: Database["public"]["Enums"]["inv_import_tipo_destino"]
        }
        Returns: undefined
      }
      inv_import_processar_linha: {
        Args: {
          _aba: string
          _dados_raw: Json
          _linha_num: number
          _lote_id: string
        }
        Returns: string
      }
      inv_import_registrar_upload: {
        Args: { _arquivo_nome: string; _arquivo_path: string; _sha256: string }
        Returns: {
          lote_id: string
          reaproveitado: boolean
        }[]
      }
      inv_item_checklist_ativacao: { Args: { _item_id: string }; Returns: Json }
      inv_item_completar_faltantes: {
        Args: { _item_id: string; _justificativa?: string; _patch: Json }
        Returns: Json
      }
      inv_item_promover_oficial: {
        Args: { _item_id: string; _motivo?: string }
        Returns: Json
      }
      inv_lote_transition: {
        Args: {
          _lote_id: string
          _motivo: string
          _motivo_quarentena?: Database["public"]["Enums"]["inv_lote_motivo_quarentena"]
          _novo_status: Database["public"]["Enums"]["inv_lote_status"]
        }
        Returns: Json
      }
      inv_mov_rapida_confirmar:
        | {
            Args: {
              _almox_destino?: string
              _almox_origem?: string
              _excecao_justificativa?: string
              _item_id: string
              _lote_id?: string
              _motivo?: string
              _observacoes?: string
              _paciente_id?: string
              _quantidade: number
              _setor?: string
              _tipo: Database["public"]["Enums"]["inv_mov_tipo"]
              _valor_unitario?: number
            }
            Returns: Json
          }
        | {
            Args: {
              _almox_destino: string
              _almox_origem: string
              _excecao_justificativa: string
              _idempotency_key: string
              _item_id: string
              _lote_id: string
              _motivo: string
              _observacoes: string
              _paciente_id: string
              _quantidade: number
              _setor: string
              _tipo: Database["public"]["Enums"]["inv_mov_tipo"]
              _valor_unitario: number
            }
            Returns: Json
          }
      inv_recebimento_registrar: {
        Args: {
          _confirmar_duplicidade?: boolean
          _documento_ref?: string
          _fornecedor_id?: string
          _idempotency_key?: string
          _item_id: string
          _justificativa?: string
          _lotes: Json
          _nota_fiscal?: string
          _observacao?: string
        }
        Returns: Json
      }
      inv_saldo_inicial_registrar: {
        Args: {
          _almoxarifado_id: string
          _codigo_lote?: string
          _custo_unitario?: number
          _data_fabricacao?: string
          _data_validade?: string
          _fabricante?: string
          _fornecedor_id?: string
          _idempotency_key?: string
          _item_id: string
          _localizacao_id?: string
          _observacao?: string
          _quantidade: number
        }
        Returns: Json
      }
      inv_unificar_itens: {
        Args: {
          p_duplicados_ids: string[]
          p_justificativa: string
          p_principal_id: string
          p_somar_saldos?: boolean
        }
        Returns: Json
      }
      is_active_user: { Args: { _user_id: string }; Returns: boolean }
      liberar_equipamento_os: {
        Args: { _checklist: Json; _forcar?: boolean; _maintenance_id: string }
        Returns: Json
      }
      log_security_event: {
        Args: {
          _entity_id?: string
          _entity_type?: string
          _event_type: string
          _metadata?: Json
          _resource?: string
          _status?: string
        }
        Returns: string
      }
      me_complete_registration: {
        Args: {
          _full_name: string
          _paciente_ids: string[]
          _telefone: string
          _tipo_lotacao: Database["public"]["Enums"]["tipo_lotacao"]
        }
        Returns: undefined
      }
      me_registration_context: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      me_update_document: { Args: { _cpf: string }; Returns: Json }
      nc_criar: {
        Args: {
          _causa_imediata?: string
          _classificacao: Database["public"]["Enums"]["nc_classificacao"]
          _data_ocorrencia?: string
          _descricao: string
          _documento_id?: string
          _equipamento_id?: string
          _fornecedor_id?: string
          _gravidade: Database["public"]["Enums"]["nc_gravidade"]
          _item_id?: string
          _lote_id?: string
          _ocorrencia_id?: string
          _ooe_id?: string
          _origem_tipo: Database["public"]["Enums"]["nc_origem_tipo"]
          _paciente_id?: string
          _prazo?: string
          _reincidencia_de_id?: string
          _responsavel?: string
          _solicitacao_emerg_id?: string
          _titulo: string
        }
        Returns: string
      }
      nc_reabrir: { Args: { _id: string; _motivo: string }; Returns: undefined }
      nc_registrar_evento: {
        Args: {
          _descricao: string
          _id: string
          _metadata?: Json
          _tipo: string
        }
        Returns: undefined
      }
      nc_transicao: {
        Args: {
          _id: string
          _novo: Database["public"]["Enums"]["nc_status"]
          _obs?: string
        }
        Returns: undefined
      }
      nc_verificar_eficacia: {
        Args: {
          _id: string
          _observacao?: string
          _status: Database["public"]["Enums"]["nc_verificacao_status"]
        }
        Returns: undefined
      }
      ooe_adicionar_item: {
        Args: {
          _idempotency_key?: string
          _item_id: string
          _lote_id?: string
          _observacoes?: string
          _ooe_id: string
          _quantidade: number
          _reserva_id?: string
        }
        Returns: Json
      }
      ooe_admin_confirmar_saida: {
        Args: {
          _idempotency_key?: string
          _ooe_id: string
          _retirado_por?: string
        }
        Returns: Json
      }
      ooe_admin_criar: {
        Args: {
          _chamado_id: string
          _finalidade: string
          _finalidade_dados: Json
          _idempotency_key?: string
          _justificativa: string
          _linhas: Json
          _observacoes?: string
        }
        Returns: Json
      }
      ooe_admin_registrar_retorno: {
        Args: {
          _idempotency_key?: string
          _linhas: Json
          _motivo?: string
          _ooe_id: string
        }
        Returns: Json
      }
      ooe_aprovar: {
        Args: { _idempotency_key?: string; _ooe_id: string }
        Returns: Json
      }
      ooe_criar: {
        Args: {
          _data_prevista?: string
          _endereco?: Json
          _idempotency_key?: string
          _observacoes?: string
          _paciente_id: string
          _pad_id?: string
          _responsavel?: string
          _telefone?: string
        }
        Returns: Json
      }
      ooe_devolver_administrativo: {
        Args: { _idempotency_key?: string; _motivo: string; _ooe_id: string }
        Returns: Json
      }
      ooe_devolver_farmacia: {
        Args: {
          _idempotency_key?: string
          _motivo: string
          _observacao?: string
          _ooe_id: string
        }
        Returns: Json
      }
      ooe_fefo_pendencias: {
        Args: { _ooe_id: string }
        Returns: {
          codigo_lote: string
          data_validade: string
          fefo_justificativa: string
          item_id: string
          item_nome: string
          justificada: boolean
          lote_fefo_codigo: string
          lote_fefo_validade: string
          lote_id: string
          ooe_item_id: string
        }[]
      }
      ooe_garantir_reservas: { Args: { _ooe_id: string }; Returns: number }
      ooe_item_alocacao_remover: {
        Args: {
          _alocacao_id: string
          _idempotency_key?: string
          _motivo: string
        }
        Returns: Json
      }
      ooe_item_alocacao_salvar:
        | {
            Args: {
              _idempotency_key?: string
              _lote_id: string
              _ooe_item_id: string
              _quantidade: number
            }
            Returns: Json
          }
        | {
            Args: {
              _idempotency_key?: string
              _lote_id: string
              _ooe_item_id: string
              _quantidade: number
              _quantidade_dispensar?: number
            }
            Returns: Json
          }
      ooe_item_alocacao_salvar_plano: {
        Args: { _idempotency_key: string; _ooe_item_id: string; _plano: Json }
        Returns: Json
      }
      ooe_item_alterar_quantidade: {
        Args: { _ooe_item_id: string; _quantidade: number }
        Returns: Json
      }
      ooe_item_cancelar: {
        Args: {
          _idempotency_key?: string
          _motivo: string
          _ooe_item_id: string
        }
        Returns: Json
      }
      ooe_item_corrigir: {
        Args: {
          _lote_id?: string
          _motivo_divergencia?: string
          _ooe_item_id: string
          _quantidade: number
        }
        Returns: Json
      }
      ooe_item_definir_atendimento: {
        Args: {
          _motivo?: string
          _ooe_item_id: string
          _quantidade_atendida: number
        }
        Returns: Json
      }
      ooe_item_devolver_administrativo: {
        Args: {
          _idempotency_key?: string
          _motivo: string
          _ooe_item_id: string
        }
        Returns: Json
      }
      ooe_item_equivalencia_confirmar: {
        Args: {
          _idempotency_key: string
          _ooe_item_id: string
          _unidade_confirmada: string
        }
        Returns: Json
      }
      ooe_item_fefo_justificar: {
        Args: { _justificativa: string; _ooe_item_id: string }
        Returns: Json
      }
      ooe_item_necessidade_atualizar: {
        Args: {
          _especificacao?: string
          _observacoes?: string
          _ooe_item_id: string
          _quantidade: number
        }
        Returns: Json
      }
      ooe_item_remover: {
        Args: { _motivo?: string; _ooe_item_id: string }
        Returns: Json
      }
      ooe_item_separacao_fefo_salvar: {
        Args: {
          _idempotency_key?: string
          _ooe_item_id: string
          _quantidade_dispensar?: number
        }
        Returns: Json
      }
      ooe_item_separar: {
        Args: {
          _lote_id?: string
          _motivo_divergencia?: string
          _ooe_item_id: string
          _quantidade: number
        }
        Returns: Json
      }
      ooe_item_status_atendimento: {
        Args: {
          _idempotency_key?: string
          _justificativa?: string
          _ooe_item_id: string
          _status: string
        }
        Returns: Json
      }
      ooe_item_vincular_e_separar_fefo: {
        Args: {
          _idempotency_key?: string
          _item_id: string
          _ooe_item_id: string
        }
        Returns: Json
      }
      ooe_item_vincular_produto: {
        Args: {
          _idempotency_key?: string
          _item_id: string
          _ooe_item_id: string
        }
        Returns: Json
      }
      ooe_item_vincular_receita: {
        Args: { _ooe_item_id: string; _receita_id: string }
        Returns: Json
      }
      ooe_item_vinculo_definir: {
        Args: {
          _confirmar_limpeza?: boolean
          _idempotency_key?: string
          _novo_item_id?: string
          _ooe_item_id: string
        }
        Returns: Json
      }
      ooe_lotes_disponiveis: {
        Args: { _ooe_item_id: string }
        Returns: {
          almoxarifado_id: string
          bloqueado: boolean
          codigo_interno: string
          codigo_lote: string
          data_entrada: string
          data_fabricacao: string
          data_validade: string
          dias_para_vencer: number
          disponivel_para_rd: number
          is_fefo: boolean
          lote_id: string
          motivo_quarentena: string
          numero_lote_fabricante: string
          prioridade: number
          reserva_desta_rd: number
          reservado_outras_rds: number
          reservado_total: number
          saldo_fisico: number
          situacao_validade: string
          status: string
        }[]
      }
      ooe_necessidade_adicionar: {
        Args: {
          _descricao: string
          _especificacao?: string
          _idempotency_key?: string
          _item_id?: string
          _motivo?: string
          _observacoes?: string
          _ooe_id: string
          _origem?: string
          _quantidade: number
          _unidade: string
        }
        Returns: Json
      }
      ooe_prescricao_pendencias: {
        Args: { _ooe_id: string }
        Returns: {
          data_validade: string
          documento_ged_id: string
          exige_receita: boolean
          item_id: string
          item_nome: string
          motivo: string
          numero_conselho: string
          ooe_item_id: string
          prescritor: string
          quantidade_dispensada: number
          quantidade_prescrita: number
          quantidade_solicitada: number
          receita_id: string
          saldo_prescricional: number
          situacao: string
          uf_conselho: string
        }[]
      }
      ooe_quantidades_alvo: {
        Args: { _ooe_id: string }
        Returns: {
          ooe_item_id: string
          origem: string
          quantidade_alvo: number
          unidade_oficial: string
        }[]
      }
      ooe_rascunho_atualizar: {
        Args: { _dados: Json; _ooe_id: string }
        Returns: Json
      }
      ooe_reabrir_farmacia: {
        Args: {
          _idempotency_key?: string
          _justificativa: string
          _ooe_id: string
        }
        Returns: Json
      }
      ooe_receita_registrar_e_vincular: {
        Args: { _dados: Json; _ooe_item_id: string }
        Returns: Json
      }
      ooe_reservas_comprometedoras: {
        Args: { _lote_id: string; _ooe_item_id: string }
        Returns: {
          lote_codigo: string
          lote_id: string
          ooe_item_id: string
          produto_nome: string
          quantidade_alocada: number
          quantidade_reservada: number
          rd_codigo: string
          rd_id: string
          rd_status: string
          reserva_criada_em: string
          reserva_id: string
          reserva_status: string
          valida_ate: string
        }[]
      }
      ooe_validar_mala: { Args: { _ooe_id: string }; Returns: Json }
      ooe_validar_mala_leve: { Args: { _ooe_id: string }; Returns: Json }
      orientacao_registrar: {
        Args: {
          _assinatura_path?: string
          _concluir?: boolean
          _cuidador_documento?: string
          _cuidador_nome?: string
          _cuidador_vinculo?: string
          _equipamento_id?: string
          _idempotency_key?: string
          _material_entregue?: string
          _movimentacao_id?: string
          _observacoes?: string
          _orientador_id?: string
          _paciente_id: string
          _topicos?: Json
        }
        Returns: Json
      }
      pad_cancelar: {
        Args: { _motivo: string; _pad_id: string }
        Returns: Json
      }
      pad_criar_revisao: {
        Args: { _observacoes?: string; _pad_id: string }
        Returns: string
      }
      pad_gerar_numero: {
        Args: { _tipo: Database["public"]["Enums"]["pad_tipo"] }
        Returns: string
      }
      pad_item_upsert: {
        Args: {
          _artigo_processado_ref?: string
          _carga_horaria?: string
          _categoria_profissional?: string
          _descricao_livre?: string
          _equipamento_id?: string
          _especificacao?: string
          _frequencia?: string
          _gas_tipo?: string
          _id?: string
          _idempotency_key?: string
          _inv_item_id?: string
          _obrigatorio?: boolean
          _observacoes?: string
          _pad_id?: string
          _periodicidade?: string
          _quantidade_prevista?: number
          _sessoes_mes?: number
          _tipo_recurso?: Database["public"]["Enums"]["pad_recurso_tipo"]
          _unidade?: string
        }
        Returns: Json
      }
      pad_registrar_evento: {
        Args: {
          _dados_antes?: Json
          _dados_depois?: Json
          _descricao?: string
          _pad_id: string
          _tipo: string
        }
        Returns: string
      }
      pad_registrar_reavaliacao: {
        Args: {
          _decisao: string
          _observacoes?: string
          _pad_id: string
          _proxima_reavaliacao?: string
        }
        Returns: string
      }
      pad_substituir: {
        Args: { _motivo?: string; _novo_id: string; _origem_id: string }
        Returns: undefined
      }
      pad_upsert:
        | {
            Args: {
              _diagnostico_resumo?: string
              _documento_ged_id?: string
              _id?: string
              _idempotency_key?: string
              _numero?: string
              _observacoes?: string
              _paciente_id?: string
              _profissional_responsavel_id?: string
              _status?: Database["public"]["Enums"]["pad_status"]
              _vigencia_fim?: string
              _vigencia_inicio?: string
            }
            Returns: Json
          }
        | {
            Args: {
              _cobertura_resumo?: string
              _cobertura_tipo?: string
              _diagnostico_resumo?: string
              _documento_ged_id?: string
              _id?: string
              _idempotency_key?: string
              _modalidade?: string
              _numero?: string
              _observacoes?: string
              _paciente_id?: string
              _profissional_responsavel_id?: string
              _proxima_reavaliacao?: string
              _proxima_revisao?: string
              _status?: Database["public"]["Enums"]["pad_status"]
              _tipo?: Database["public"]["Enums"]["pad_tipo"]
              _vigencia_fim?: string
              _vigencia_inicio?: string
            }
            Returns: Json
          }
      pad_verificar_conformidade: {
        Args: {
          _equipamento_id?: string
          _gas_tipo?: string
          _inv_item_id?: string
          _paciente_id: string
          _quantidade?: number
          _tipo: Database["public"]["Enums"]["pad_recurso_tipo"]
        }
        Returns: Json
      }
      pad_vigente: { Args: { _paciente_id: string }; Returns: string }
      pode_gerir_almoxarifado: { Args: { _user_id: string }; Returns: boolean }
      pode_gerir_patrimonio: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      pode_ver_patrimonio: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      pode_ver_valor_patrimonio: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      rast_estoque_distribuido: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      rast_item_lotes: {
        Args: { _item_id: string }
        Returns: {
          codigo_lote: string
          fabricante: string
          lote_id: string
          qtd_pacientes: number
          saldo_atual: number
          saldo_domiciliar_total: number
          status: string
          ultima_entrega: string
          validade: string
        }[]
      }
      rast_lote_pacientes: {
        Args: { _lote_id: string }
        Returns: {
          paciente_id: string
          paciente_nome: string
          primeira_entrega: string
          qtd_consumida: number
          qtd_devolvida: number
          qtd_entregue: number
          saldo_estimado: number
          status_final: string
          ultima_movimentacao: string
        }[]
      }
      rast_lote_resumo: { Args: { _lote_id: string }; Returns: Json }
      rast_lote_timeline: {
        Args: { _lote_id: string }
        Returns: {
          ator: string
          descricao: string
          evento_tipo: string
          evento_ts: string
          metadata: Json
          quantidade: number
          referencia_id: string
          titulo: string
        }[]
      }
      rast_paciente_estoque: { Args: { _paciente_id: string }; Returns: Json }
      rast_paciente_lotes: {
        Args: { _paciente_id: string }
        Returns: {
          categoria: string
          codigo_lote: string
          fabricante: string
          item_id: string
          item_nome: string
          lote_id: string
          primeira_entrega: string
          qtd_consumida: number
          qtd_devolvida: number
          qtd_entregue: number
          saldo_estimado: number
          status_lote: string
          tipo_farmacia: string
          ultima_movimentacao: string
          validade: string
        }[]
      }
      rast_recall_lote: { Args: { _lote_id: string }; Returns: Json }
      rd_catalogo_buscar_necessidade: {
        Args: { _limit?: number; _q: string }
        Returns: Json
      }
      rd_entrega_anexar_pdf: {
        Args: { _entrega_id: string; _pdf_path: string }
        Returns: undefined
      }
      rd_entrega_carga: { Args: { _rd_id: string }; Returns: Json }
      rd_entrega_confirmar:
        | {
            Args: {
              _idempotency_key?: string
              _linhas: Json
              _observacoes?: string
              _ooe_id: string
            }
            Returns: Json
          }
        | {
            Args: {
              _idempotency_key?: string
              _linhas: Json
              _observacoes?: string
              _ooe_id: string
              _pdf_path?: string
            }
            Returns: Json
          }
        | {
            Args: {
              _idempotency_key?: string
              _linhas: Json
              _observacoes?: string
              _ooe_id: string
              _pdf_path?: string
              _substituicao_motivo?: string
            }
            Returns: Json
          }
      rd_entrega_participante_etapa: {
        Args: {
          _arquivo_path?: string
          _etapa: string
          _idempotency_key?: string
          _motivo_recusa?: string
          _participante_id: string
          _texto_consentimento?: string
        }
        Returns: Json
      }
      rd_entrega_participante_finalizar: {
        Args: {
          _assinatura_path: string
          _idempotency_key?: string
          _motivo_recusa?: string
          _participante_id: string
          _selfie_path?: string
          _selfie_recusada?: boolean
          _texto_consentimento?: string
        }
        Returns: Json
      }
      rd_entrega_participante_preparar: {
        Args: {
          _coren?: string
          _documento?: string
          _entrega_id: string
          _nome: string
          _papel: string
          _vinculo?: string
        }
        Returns: Json
      }
      rd_entrega_preparar: { Args: { _rd_id: string }; Returns: Json }
      rd_entrega_validar_evidencias: {
        Args: { _rd_id: string }
        Returns: string
      }
      rd_evidencia_diagnostico_registrar: {
        Args: {
          _codigo_erro?: string
          _entrega_id: string
          _evento: string
          _papel?: string
          _participante_id?: string
          _rd_id: string
          _resultado: string
        }
        Returns: Json
      }
      rd_necessidade_criar_enviar: {
        Args: {
          _idempotency_key?: string
          _linhas: Json
          _observacoes?: string
          _paciente_id: string
        }
        Returns: Json
      }
      rd_v2_comprovante_anexar: {
        Args: {
          _arquivo_path: string
          _idempotency_key?: string
          _ooe_id: string
        }
        Returns: Json
      }
      rd_v2_comprovante_confirmar_entrega: {
        Args: {
          _arquivo_path: string
          _confirmacao_explicita: boolean
          _idempotency_key?: string
          _observacoes?: string
          _ooe_id: string
        }
        Returns: Json
      }
      rd_v2_confirmar_entrega: {
        Args: {
          _confirmacao_explicita: boolean
          _idempotency_key?: string
          _observacoes?: string
          _ooe_id: string
        }
        Returns: Json
      }
      rd_v2_entrega_estornar: {
        Args: {
          _confirmacao_explicita: boolean
          _idempotency_key?: string
          _motivo: string
          _ooe_id: string
        }
        Returns: Json
      }
      reabrir_os: { Args: { _id: string; _motivo: string }; Returns: undefined }
      recall_ativar: { Args: { _recall_id: string }; Returns: Json }
      recall_concluir: {
        Args: { _destinacao: string; _obs?: string; _recall_id: string }
        Returns: undefined
      }
      recall_registrar_retorno: {
        Args: {
          _obs?: string
          _paciente_id: string
          _qtd: number
          _recall_id: string
        }
        Returns: undefined
      }
      recall_transicao: {
        Args: {
          _novo: Database["public"]["Enums"]["recall_status"]
          _obs?: string
          _recall_id: string
        }
        Returns: undefined
      }
      resolver_codigo: { Args: { _codigo: string }; Returns: Json }
      ret_coleta_registrar: {
        Args: {
          _anexos?: Json
          _assinatura_url?: string
          _coletado_em?: string
          _destino_declarado: string
          _empresa_coletora: string
          _fornecedor_id?: string
          _manifesto: string
          _ordem_id: string
          _responsavel_coletora: string
          _responsavel_empresa: string
        }
        Returns: string
      }
      ret_ordem_agendar: {
        Args: {
          _agendado_para: string
          _condutor_id?: string
          _ordem_id: string
          _veiculo?: string
        }
        Returns: undefined
      }
      ret_ordem_cancelar: {
        Args: { _motivo: string; _ordem_id: string }
        Returns: undefined
      }
      ret_ordem_concluir: { Args: { _ordem_id: string }; Returns: undefined }
      ret_ordem_confirmar_retirada: {
        Args: { _linhas: Json; _observacoes?: string; _ordem_id: string }
        Returns: undefined
      }
      ret_ordem_criar: {
        Args: {
          _almoxarifado_origem?: string
          _dominio: Database["public"]["Enums"]["ret_dominio"]
          _itens: Json
          _justificativa?: string
          _local_livre?: string
          _localizacao_id?: string
          _motivo: Database["public"]["Enums"]["ret_motivo"]
          _observacoes?: string
          _origem: Database["public"]["Enums"]["ret_origem"]
          _paciente_id?: string
          _transporte_interno?: boolean
        }
        Returns: string
      }
      ret_ordem_definir_destino: {
        Args: { _linhas: Json; _ordem_id: string }
        Returns: undefined
      }
      ret_ordem_em_rota: { Args: { _ordem_id: string }; Returns: undefined }
      ret_ordem_receber: {
        Args: { _linhas: Json; _ordem_id: string }
        Returns: undefined
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      sncr_config_atualizar: { Args: { _dados: Json }; Returns: Json }
      sol_emerg_assumir: {
        Args: { _id: string; _obs?: string }
        Returns: undefined
      }
      sol_emerg_criar: {
        Args: {
          _equipamento_id?: string
          _excecao_id?: string
          _item_descricao: string
          _item_id?: string
          _motivo: string
          _natureza?: Database["public"]["Enums"]["sol_emerg_natureza"]
          _paciente_id: string
          _pad_id?: string
          _prazo_interno?: string
          _prescricao_id?: string
          _prioridade?: Database["public"]["Enums"]["sol_emerg_prioridade"]
          _quantidade: number
          _risco_assistencial?: string
          _solicitante_contato?: string
          _solicitante_nome?: string
          _tipo_item: Database["public"]["Enums"]["sol_emerg_tipo_item"]
        }
        Returns: string
      }
      sol_emerg_gerar_ooe: { Args: { _id: string }; Returns: Json }
      sol_emerg_marcar_atrasadas: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      sol_emerg_setor_padrao: {
        Args: { _tipo: Database["public"]["Enums"]["sol_emerg_tipo_item"] }
        Returns: Database["public"]["Enums"]["sol_emerg_setor"]
      }
      sol_emerg_transferir: {
        Args: {
          _id: string
          _motivo: string
          _obs?: string
          _setor_novo: Database["public"]["Enums"]["sol_emerg_setor"]
        }
        Returns: undefined
      }
      sol_emerg_transicao: {
        Args: {
          _id: string
          _item_fornecido?: string
          _justificativa?: string
          _lote_id?: string
          _novo: Database["public"]["Enums"]["sol_emerg_status"]
          _obs?: string
          _pendencia?: string
          _qtd_atendida?: number
        }
        Returns: undefined
      }
      sol_emerg_tratativa_status_set: {
        Args: {
          _id: string
          _novo: Database["public"]["Enums"]["sol_emerg_tratativa_status"]
          _obs?: string
        }
        Returns: undefined
      }
      sol_emerg_vincular_ooe: {
        Args: { _id: string; _ooe_id: string }
        Returns: undefined
      }
      sugerir_duplicados_item: {
        Args: {
          _codigo_fabricante?: string
          _fabricante?: string
          _gtin?: string
          _nome?: string
          _registro_anvisa?: string
        }
        Returns: Json
      }
      touch_last_access: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      unaccent: { Args: { "": string }; Returns: string }
      vf_unaccent_lower: { Args: { _t: string }; Returns: string }
      vincular_codigo_item: {
        Args: {
          _apresentacao?: string
          _codigo: string
          _fabricante_ref?: string
          _fornecedor_id?: string
          _item_id: string
          _justificativa?: string
          _metadata?: Json
          _origem?: Database["public"]["Enums"]["inv_codigo_origem"]
          _principal?: boolean
          _tipo: Database["public"]["Enums"]["inv_codigo_tipo"]
        }
        Returns: Json
      }
    }
    Enums: {
      abastecimento_situacao:
        | "programado"
        | "separado"
        | "em_rota"
        | "entregue"
        | "parcial"
        | "recusado"
        | "devolvido"
        | "recolhido"
        | "cancelado"
      adm_administracao_status:
        | "administrado"
        | "administrado_parcial"
        | "atrasado"
        | "recusado"
        | "nao_administrado"
        | "indisponivel"
        | "suspenso"
        | "paciente_ausente"
        | "intercorrencia"
        | "cancelado_correcao"
      adm_aprazamento_status:
        | "programado"
        | "em_atraso"
        | "realizado"
        | "nao_realizado"
        | "suspenso"
        | "cancelado"
      adm_dispositivo: "web" | "mobile"
      adm_frequencia_tipo:
        | "horario_fixo"
        | "intervalo"
        | "dias"
        | "unico"
        | "sos"
        | "continuo"
      adm_item_status: "ativo" | "suspenso" | "encerrado"
      adm_motivo:
        | "recusa_paciente"
        | "paciente_ausente"
        | "medicamento_indisponivel"
        | "alteracao_clinica"
        | "orientacao_enfermeiro"
        | "orientacao_medica"
        | "problema_medicamento"
        | "divergencia_lote"
        | "medicamento_vencido"
        | "outro"
      adm_origem_leitura: "scan_gs1" | "scan_qr" | "scan_barcode" | "manual"
      adm_prescricao_status:
        | "rascunho"
        | "vigente"
        | "suspensa"
        | "encerrada"
        | "cancelada"
      adm_prescricao_tipo: "medica" | "orientacao_enfermagem"
      adm_sync_resultado: "ok" | "conflito" | "erro"
      app_role:
        | "admin"
        | "tecnico"
        | "almoxarifado"
        | "colaborador"
        | "auditor"
        | "gestor"
        | "enfermagem"
        | "financeiro"
        | "visualizacao"
        | "enfermeiro_responsavel"
        | "tecnico_enfermagem"
        | "prescritor"
        | "auditor_assistencial"
        | "farmaceutico_responsavel"
        | "logistica"
        | "condutor"
      auditoria_item_status:
        | "conforme"
        | "nao_conforme"
        | "observacao"
        | "nao_aplicavel"
      auditoria_status: "planejada" | "em_andamento" | "concluida" | "cancelada"
      chamado_contexto: "domiciliar" | "administrativo"
      chamado_trat_status:
        | "pendente"
        | "em_andamento"
        | "aguardando_informacao"
        | "aguardando_material"
        | "aguardando_terceiro"
        | "concluida"
        | "cancelada"
      chamado_trat_tipo:
        | "reposicao_domiciliar"
        | "retirada_destinacao"
        | "troca_equipamento"
        | "manutencao_equipamento"
        | "patrimonio"
        | "manutencao_patrimonio"
        | "estoque_administrativo"
        | "requisicao_interna"
        | "compra"
        | "farmacia"
        | "condutor"
        | "visita_tecnica"
        | "documento"
        | "outra"
      corp_interface:
        | "direcao"
        | "homecare"
        | "cursos"
        | "transportes"
        | "financeiro"
      corp_nivel: "leitor" | "operador" | "gestor"
      criticidade: "baixa" | "media" | "alta" | "critica"
      document_type:
        | "certificado"
        | "laudo"
        | "nota_fiscal"
        | "manual"
        | "ordem_servico"
        | "outro"
      documento_ged_tipo:
        | "pop"
        | "manual"
        | "licenca"
        | "alvara"
        | "certificado"
        | "rdc"
        | "protocolo"
        | "formulario"
        | "treinamento"
        | "politica"
        | "outro"
      equipamento_estado:
        | "estoque"
        | "em_uso_paciente"
        | "em_manutencao"
        | "em_calibracao"
        | "com_fornecedor"
        | "emprestado"
        | "interditado"
        | "baixado"
        | "descartado"
        | "extraviado"
        | "em_transito"
      equipamento_teste_momento:
        | "recebimento"
        | "pre_entrega"
        | "retorno_paciente"
        | "pos_preventiva"
        | "pos_corretiva"
        | "pos_calibracao"
        | "pre_liberacao"
        | "periodico"
      equipamento_teste_resultado:
        | "pendente"
        | "aprovado"
        | "reprovado"
        | "aprovado_ressalva"
      equipment_status:
        | "ativo"
        | "manutencao"
        | "vencido"
        | "inutilizado"
        | "baixado"
      ged_ia_confianca: "alta" | "media" | "baixa"
      ged_ia_status:
        | "processando"
        | "rascunho"
        | "conferindo"
        | "aprovado"
        | "rejeitado"
        | "erro"
      inv_codigo_origem: "manual" | "scan" | "catalogo_externo" | "importacao"
      inv_codigo_tipo:
        | "gtin"
        | "ean"
        | "datamatrix"
        | "qr"
        | "fabricante"
        | "fornecedor"
        | "interno"
        | "outro"
      inv_compra_status:
        | "solicitacao"
        | "cotacao"
        | "pedido"
        | "recebimento"
        | "concluida"
        | "cancelada"
      inv_conferencia_status: "aguardando_lote" | "conferido" | "cancelado"
      inv_equip_fila_status:
        | "aguardando_revisao"
        | "individualizado"
        | "descartado"
      inv_import_confianca: "alta" | "media" | "baixa"
      inv_import_decisao:
        | "pendente"
        | "novo"
        | "atualizar"
        | "ignorar"
        | "revisar_manual"
      inv_import_lote_status:
        | "aguardando_previa"
        | "em_previa"
        | "confirmado"
        | "cancelado"
      inv_import_origem_class:
        | "aba_planilha"
        | "coluna_categoria"
        | "regra_automatica"
        | "ajuste_manual"
      inv_import_tipo_destino:
        | "medicamento"
        | "material"
        | "equipamento"
        | "revisao_manual"
      inv_import_tipo_match: "novo" | "duplicidade_gtin" | "duplicidade_nome"
      inv_inventario_status:
        | "planejado"
        | "em_execucao"
        | "concluido"
        | "cancelado"
      inv_inventario_tipo:
        | "geral"
        | "rotativo"
        | "setor"
        | "categoria"
        | "paciente"
      inv_item_status:
        | "ativo"
        | "inativo"
        | "descontinuado"
        | "bloqueado"
        | "inativo_unificado"
      inv_lote_motivo_quarentena:
        | "analise"
        | "suspeita_avaria"
        | "desvio_qualidade"
        | "aguardando_documento"
        | "recolhimento"
        | "bloqueio_vigilancia"
        | "bloqueio_fabricante"
      inv_lote_status:
        | "disponivel"
        | "proximo_vencimento"
        | "vencido"
        | "bloqueado"
        | "quarentena"
        | "esgotado"
        | "recolhido"
        | "descartado"
      inv_mov_status:
        | "rascunho"
        | "confirmada"
        | "concluida"
        | "cancelada"
        | "excecao"
      inv_mov_tipo:
        | "entrada"
        | "saida"
        | "consumo"
        | "ajuste"
        | "transferencia"
        | "devolucao"
        | "perda"
        | "extravio"
        | "baixa"
        | "inventario"
        | "emprestimo_interno"
        | "retorno_emprestimo"
      inv_ooe_status:
        | "rascunho"
        | "aprovada"
        | "separada"
        | "em_transito"
        | "entregue"
        | "cancelada"
      inv_reserva_status:
        | "ativa"
        | "consumida"
        | "liberada"
        | "expirada"
        | "cancelada"
      inv_tipo_farmacia: "medicamento" | "material_hospitalar" | "outro"
      maintenance_type: "preventiva" | "corretiva"
      motivo_excecao:
        | "emergencia_assistencial"
        | "documento_em_atualizacao"
        | "fornecimento_externo_paciente"
        | "transporte_urgente"
        | "substituicao_temporaria"
        | "auditoria_autorizada"
        | "outros"
      movimentacao_status:
        | "rascunho"
        | "confirmada"
        | "em_transito"
        | "concluida"
        | "cancelada"
        | "excecao"
      movimentacao_tipo:
        | "entrada"
        | "saida"
        | "transferencia"
        | "baixa"
        | "perda"
        | "ajuste"
        | "emprestimo"
        | "devolucao"
        | "entrega_paciente"
        | "retirada_paciente"
        | "envio_manutencao"
        | "retorno_manutencao"
        | "envio_calibracao"
        | "retorno_calibracao"
        | "envio_fornecedor"
        | "retorno_fornecedor"
        | "descarte"
        | "extravio"
      nc_acao_status:
        | "pendente"
        | "em_andamento"
        | "concluida"
        | "cancelada"
        | "atrasada"
      nc_classificacao:
        | "processo"
        | "produto"
        | "servico"
        | "documental"
        | "regulatoria"
        | "seguranca_paciente"
        | "farmacovigilancia"
        | "tecnovigilancia"
        | "logistica"
        | "outra"
      nc_gravidade: "baixa" | "media" | "alta" | "critica"
      nc_origem_tipo:
        | "auditoria"
        | "ocorrencia"
        | "ooe"
        | "estoque"
        | "inventario_domiciliar"
        | "equipamento"
        | "farmacia"
        | "recall"
        | "solicitacao_emergencial"
        | "documento_ged"
        | "fornecedor"
        | "externa"
        | "outra"
      nc_status:
        | "aberta"
        | "em_analise"
        | "em_acao"
        | "concluida"
        | "cancelada"
        | "em_verificacao"
        | "acao_imediata"
        | "plano_em_andamento"
        | "aguardando_evidencia"
        | "aguardando_verificacao"
        | "reaberta"
      nc_verificacao_status:
        | "pendente"
        | "eficaz"
        | "ineficaz"
        | "nao_aplicavel"
      ocorrencia_tipo:
        | "quebra"
        | "falha"
        | "extravio"
        | "reclamacao"
        | "acidente"
        | "incidente"
      orientacao_status: "pendente" | "orientado" | "nao_aplicavel"
      orientacao_topico:
        | "funcionamento"
        | "cuidados"
        | "limpeza"
        | "riscos"
        | "conduta_falha"
        | "contato_responsavel"
      origem_recurso:
        | "vital_family"
        | "paciente_familia"
        | "estado"
        | "terceirizada"
        | "locacao"
        | "comodato"
      pad_recurso_tipo:
        | "equipamento"
        | "medicamento"
        | "material_hospitalar"
        | "gas_medicinal"
        | "artigo_processado"
        | "servico"
        | "dieta"
        | "higiene"
        | "insumo"
        | "outro"
      pad_status:
        | "rascunho"
        | "vigente"
        | "suspenso"
        | "vencido"
        | "encerrado"
        | "cancelado"
      pad_tipo: "PAD" | "PID"
      pat_baixa_motivo:
        | "obsolescencia"
        | "descarte"
        | "perda"
        | "furto"
        | "doacao"
        | "venda"
        | "sinistro"
        | "inutilizacao"
        | "outro"
      pat_conservacao: "novo" | "bom" | "regular" | "ruim" | "inservivel"
      pat_depreciacao_metodo: "linear" | "nao_depreciavel" | "suspensa"
      pat_inv_situacao:
        | "localizado"
        | "nao_localizado"
        | "localizacao_divergente"
        | "responsavel_divergente"
        | "avariado"
        | "excedente"
        | "sem_etiqueta"
        | "em_manutencao"
        | "baixado_indevidamente"
      pat_mov_tipo:
        | "aquisicao"
        | "entrada"
        | "transferencia"
        | "mudanca_setor"
        | "mudanca_localizacao"
        | "mudanca_responsavel"
        | "emprestimo"
        | "devolucao"
        | "envio_manutencao"
        | "retorno_manutencao"
        | "inventario"
        | "baixa"
        | "alienacao"
        | "venda"
        | "doacao"
        | "perda"
        | "furto"
        | "avaria"
        | "descarte"
        | "reavaliacao"
      pat_situacao:
        | "ativo"
        | "em_uso"
        | "em_manutencao"
        | "emprestado"
        | "em_transferencia"
        | "inservivel"
        | "extraviado"
        | "baixado"
      recall_severidade: "classe_i" | "classe_ii" | "classe_iii"
      recall_status:
        | "rascunho"
        | "em_analise"
        | "aprovado"
        | "ativo"
        | "em_recolhimento"
        | "parcialmente_recolhido"
        | "concluido"
        | "cancelado"
      registro_sanitario_situacao:
        | "vigente"
        | "vencido"
        | "suspenso"
        | "cancelado"
        | "em_analise"
      regra_excecao_tipo:
        | "entrega_sem_pad"
        | "entrega_sem_prescricao"
        | "entrega_medicamento_controlado_sem_receita"
        | "entrega_com_calibracao_vencida"
        | "entrega_com_manutencao_vencida"
        | "entrega_sem_teste"
        | "fefo_excecao"
        | "baixa_com_vinculo_ativo"
        | "saida_sem_dispensacao"
        | "liberacao_sem_orientacao_completa"
        | "liberacao_sem_instalacao"
        | "ajuste_manual_saldo"
        | "outros"
      req_area:
        | "farmacia"
        | "estoque_administrativo"
        | "equipamentos_hospitalares"
        | "patrimonio_administrativo"
      req_status:
        | "rascunho"
        | "aberta"
        | "aprovada"
        | "em_separacao"
        | "separada"
        | "conferida"
        | "liberada"
        | "em_rota"
        | "entregue"
        | "concluida"
        | "cancelada"
      ret_destino:
        | "retorno_estoque"
        | "mudanca_localizacao"
        | "quarentena"
        | "recall"
        | "devolucao_fornecedor"
        | "descarte"
        | "higienizacao"
        | "manutencao"
        | "investigacao"
        | "interdicao"
      ret_dominio: "farmacia" | "administrativo" | "equipamento"
      ret_motivo:
        | "vencido"
        | "proximo_vencimento"
        | "recall"
        | "quarentena"
        | "lote_suspenso"
        | "avaria"
        | "embalagem_violada"
        | "contaminacao"
        | "armazenamento_inadequado"
        | "sobra_prescricao"
        | "alta"
        | "obito"
        | "interrupcao_atendimento"
        | "devolucao_reaproveitamento"
        | "devolucao_fornecedor"
        | "troca"
        | "manutencao"
        | "higienizacao"
        | "inventario_divergente"
        | "outro"
      ret_origem:
        | "paciente"
        | "sede"
        | "farmacia"
        | "almoxarifado"
        | "localizacao"
        | "veiculo"
        | "transito"
        | "quarentena"
        | "outro"
      ret_status:
        | "aberto"
        | "agendado"
        | "em_rota"
        | "retirado"
        | "em_transporte"
        | "recebido"
        | "em_conferencia"
        | "destino_definido"
        | "aguardando_coleta"
        | "concluido"
        | "cancelado"
      saldo_localizacao_logica:
        | "sede"
        | "separacao"
        | "transito"
        | "paciente"
        | "quarentena"
        | "recall"
        | "manutencao"
        | "calibracao"
        | "fornecedor"
        | "descarte"
        | "perda"
      scan_cadastro_status:
        | "aberto"
        | "descartado"
        | "confirmado_item"
        | "vinculado"
        | "duplicado"
        | "erro"
        | "expirado"
      sol_emerg_natureza:
        | "primeira_instalacao"
        | "reposicao"
        | "troca"
        | "manutencao"
        | "retirada"
        | "devolucao"
        | "ajuste"
        | "recolhimento"
        | "urgencia_assistencial"
      sol_emerg_prioridade: "baixa" | "media" | "alta" | "critica"
      sol_emerg_setor:
        | "coordenacao_enfermagem"
        | "farmacia"
        | "almoxarifado"
        | "controle_equipamentos"
        | "logistica"
        | "administrativo"
      sol_emerg_status:
        | "aberta"
        | "em_analise"
        | "autorizada"
        | "em_separacao"
        | "em_atendimento"
        | "atendida"
        | "parcialmente_atendida"
        | "nao_atendida"
        | "encerrada"
        | "cancelada"
        | "atrasada"
        | "triagem"
        | "aguardando_tratativa"
        | "em_andamento"
        | "aguardando_setor"
        | "aguardando_material"
        | "aguardando_compra"
        | "aguardando_transporte"
        | "aguardando_terceiro"
        | "resolvido"
        | "concluido"
      sol_emerg_tipo_item:
        | "medicamento"
        | "material"
        | "equipamento"
        | "gas_medicinal"
      sol_emerg_tratativa_status:
        | "nova"
        | "em_triagem"
        | "aguardando_documentos"
        | "aguardando_estoque"
        | "aguardando_logistica"
        | "encaminhada"
        | "concluida"
      tipo_lotacao: "sede" | "paciente" | "sede_paciente"
      user_status: "ativo" | "inativo" | "bloqueado"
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
      abastecimento_situacao: [
        "programado",
        "separado",
        "em_rota",
        "entregue",
        "parcial",
        "recusado",
        "devolvido",
        "recolhido",
        "cancelado",
      ],
      adm_administracao_status: [
        "administrado",
        "administrado_parcial",
        "atrasado",
        "recusado",
        "nao_administrado",
        "indisponivel",
        "suspenso",
        "paciente_ausente",
        "intercorrencia",
        "cancelado_correcao",
      ],
      adm_aprazamento_status: [
        "programado",
        "em_atraso",
        "realizado",
        "nao_realizado",
        "suspenso",
        "cancelado",
      ],
      adm_dispositivo: ["web", "mobile"],
      adm_frequencia_tipo: [
        "horario_fixo",
        "intervalo",
        "dias",
        "unico",
        "sos",
        "continuo",
      ],
      adm_item_status: ["ativo", "suspenso", "encerrado"],
      adm_motivo: [
        "recusa_paciente",
        "paciente_ausente",
        "medicamento_indisponivel",
        "alteracao_clinica",
        "orientacao_enfermeiro",
        "orientacao_medica",
        "problema_medicamento",
        "divergencia_lote",
        "medicamento_vencido",
        "outro",
      ],
      adm_origem_leitura: ["scan_gs1", "scan_qr", "scan_barcode", "manual"],
      adm_prescricao_status: [
        "rascunho",
        "vigente",
        "suspensa",
        "encerrada",
        "cancelada",
      ],
      adm_prescricao_tipo: ["medica", "orientacao_enfermagem"],
      adm_sync_resultado: ["ok", "conflito", "erro"],
      app_role: [
        "admin",
        "tecnico",
        "almoxarifado",
        "colaborador",
        "auditor",
        "gestor",
        "enfermagem",
        "financeiro",
        "visualizacao",
        "enfermeiro_responsavel",
        "tecnico_enfermagem",
        "prescritor",
        "auditor_assistencial",
        "farmaceutico_responsavel",
        "logistica",
        "condutor",
      ],
      auditoria_item_status: [
        "conforme",
        "nao_conforme",
        "observacao",
        "nao_aplicavel",
      ],
      auditoria_status: ["planejada", "em_andamento", "concluida", "cancelada"],
      chamado_contexto: ["domiciliar", "administrativo"],
      chamado_trat_status: [
        "pendente",
        "em_andamento",
        "aguardando_informacao",
        "aguardando_material",
        "aguardando_terceiro",
        "concluida",
        "cancelada",
      ],
      chamado_trat_tipo: [
        "reposicao_domiciliar",
        "retirada_destinacao",
        "troca_equipamento",
        "manutencao_equipamento",
        "patrimonio",
        "manutencao_patrimonio",
        "estoque_administrativo",
        "requisicao_interna",
        "compra",
        "farmacia",
        "condutor",
        "visita_tecnica",
        "documento",
        "outra",
      ],
      corp_interface: [
        "direcao",
        "homecare",
        "cursos",
        "transportes",
        "financeiro",
      ],
      corp_nivel: ["leitor", "operador", "gestor"],
      criticidade: ["baixa", "media", "alta", "critica"],
      document_type: [
        "certificado",
        "laudo",
        "nota_fiscal",
        "manual",
        "ordem_servico",
        "outro",
      ],
      documento_ged_tipo: [
        "pop",
        "manual",
        "licenca",
        "alvara",
        "certificado",
        "rdc",
        "protocolo",
        "formulario",
        "treinamento",
        "politica",
        "outro",
      ],
      equipamento_estado: [
        "estoque",
        "em_uso_paciente",
        "em_manutencao",
        "em_calibracao",
        "com_fornecedor",
        "emprestado",
        "interditado",
        "baixado",
        "descartado",
        "extraviado",
        "em_transito",
      ],
      equipamento_teste_momento: [
        "recebimento",
        "pre_entrega",
        "retorno_paciente",
        "pos_preventiva",
        "pos_corretiva",
        "pos_calibracao",
        "pre_liberacao",
        "periodico",
      ],
      equipamento_teste_resultado: [
        "pendente",
        "aprovado",
        "reprovado",
        "aprovado_ressalva",
      ],
      equipment_status: [
        "ativo",
        "manutencao",
        "vencido",
        "inutilizado",
        "baixado",
      ],
      ged_ia_confianca: ["alta", "media", "baixa"],
      ged_ia_status: [
        "processando",
        "rascunho",
        "conferindo",
        "aprovado",
        "rejeitado",
        "erro",
      ],
      inv_codigo_origem: ["manual", "scan", "catalogo_externo", "importacao"],
      inv_codigo_tipo: [
        "gtin",
        "ean",
        "datamatrix",
        "qr",
        "fabricante",
        "fornecedor",
        "interno",
        "outro",
      ],
      inv_compra_status: [
        "solicitacao",
        "cotacao",
        "pedido",
        "recebimento",
        "concluida",
        "cancelada",
      ],
      inv_conferencia_status: ["aguardando_lote", "conferido", "cancelado"],
      inv_equip_fila_status: [
        "aguardando_revisao",
        "individualizado",
        "descartado",
      ],
      inv_import_confianca: ["alta", "media", "baixa"],
      inv_import_decisao: [
        "pendente",
        "novo",
        "atualizar",
        "ignorar",
        "revisar_manual",
      ],
      inv_import_lote_status: [
        "aguardando_previa",
        "em_previa",
        "confirmado",
        "cancelado",
      ],
      inv_import_origem_class: [
        "aba_planilha",
        "coluna_categoria",
        "regra_automatica",
        "ajuste_manual",
      ],
      inv_import_tipo_destino: [
        "medicamento",
        "material",
        "equipamento",
        "revisao_manual",
      ],
      inv_import_tipo_match: ["novo", "duplicidade_gtin", "duplicidade_nome"],
      inv_inventario_status: [
        "planejado",
        "em_execucao",
        "concluido",
        "cancelado",
      ],
      inv_inventario_tipo: [
        "geral",
        "rotativo",
        "setor",
        "categoria",
        "paciente",
      ],
      inv_item_status: [
        "ativo",
        "inativo",
        "descontinuado",
        "bloqueado",
        "inativo_unificado",
      ],
      inv_lote_motivo_quarentena: [
        "analise",
        "suspeita_avaria",
        "desvio_qualidade",
        "aguardando_documento",
        "recolhimento",
        "bloqueio_vigilancia",
        "bloqueio_fabricante",
      ],
      inv_lote_status: [
        "disponivel",
        "proximo_vencimento",
        "vencido",
        "bloqueado",
        "quarentena",
        "esgotado",
        "recolhido",
        "descartado",
      ],
      inv_mov_status: [
        "rascunho",
        "confirmada",
        "concluida",
        "cancelada",
        "excecao",
      ],
      inv_mov_tipo: [
        "entrada",
        "saida",
        "consumo",
        "ajuste",
        "transferencia",
        "devolucao",
        "perda",
        "extravio",
        "baixa",
        "inventario",
        "emprestimo_interno",
        "retorno_emprestimo",
      ],
      inv_ooe_status: [
        "rascunho",
        "aprovada",
        "separada",
        "em_transito",
        "entregue",
        "cancelada",
      ],
      inv_reserva_status: [
        "ativa",
        "consumida",
        "liberada",
        "expirada",
        "cancelada",
      ],
      inv_tipo_farmacia: ["medicamento", "material_hospitalar", "outro"],
      maintenance_type: ["preventiva", "corretiva"],
      motivo_excecao: [
        "emergencia_assistencial",
        "documento_em_atualizacao",
        "fornecimento_externo_paciente",
        "transporte_urgente",
        "substituicao_temporaria",
        "auditoria_autorizada",
        "outros",
      ],
      movimentacao_status: [
        "rascunho",
        "confirmada",
        "em_transito",
        "concluida",
        "cancelada",
        "excecao",
      ],
      movimentacao_tipo: [
        "entrada",
        "saida",
        "transferencia",
        "baixa",
        "perda",
        "ajuste",
        "emprestimo",
        "devolucao",
        "entrega_paciente",
        "retirada_paciente",
        "envio_manutencao",
        "retorno_manutencao",
        "envio_calibracao",
        "retorno_calibracao",
        "envio_fornecedor",
        "retorno_fornecedor",
        "descarte",
        "extravio",
      ],
      nc_acao_status: [
        "pendente",
        "em_andamento",
        "concluida",
        "cancelada",
        "atrasada",
      ],
      nc_classificacao: [
        "processo",
        "produto",
        "servico",
        "documental",
        "regulatoria",
        "seguranca_paciente",
        "farmacovigilancia",
        "tecnovigilancia",
        "logistica",
        "outra",
      ],
      nc_gravidade: ["baixa", "media", "alta", "critica"],
      nc_origem_tipo: [
        "auditoria",
        "ocorrencia",
        "ooe",
        "estoque",
        "inventario_domiciliar",
        "equipamento",
        "farmacia",
        "recall",
        "solicitacao_emergencial",
        "documento_ged",
        "fornecedor",
        "externa",
        "outra",
      ],
      nc_status: [
        "aberta",
        "em_analise",
        "em_acao",
        "concluida",
        "cancelada",
        "em_verificacao",
        "acao_imediata",
        "plano_em_andamento",
        "aguardando_evidencia",
        "aguardando_verificacao",
        "reaberta",
      ],
      nc_verificacao_status: [
        "pendente",
        "eficaz",
        "ineficaz",
        "nao_aplicavel",
      ],
      ocorrencia_tipo: [
        "quebra",
        "falha",
        "extravio",
        "reclamacao",
        "acidente",
        "incidente",
      ],
      orientacao_status: ["pendente", "orientado", "nao_aplicavel"],
      orientacao_topico: [
        "funcionamento",
        "cuidados",
        "limpeza",
        "riscos",
        "conduta_falha",
        "contato_responsavel",
      ],
      origem_recurso: [
        "vital_family",
        "paciente_familia",
        "estado",
        "terceirizada",
        "locacao",
        "comodato",
      ],
      pad_recurso_tipo: [
        "equipamento",
        "medicamento",
        "material_hospitalar",
        "gas_medicinal",
        "artigo_processado",
        "servico",
        "dieta",
        "higiene",
        "insumo",
        "outro",
      ],
      pad_status: [
        "rascunho",
        "vigente",
        "suspenso",
        "vencido",
        "encerrado",
        "cancelado",
      ],
      pad_tipo: ["PAD", "PID"],
      pat_baixa_motivo: [
        "obsolescencia",
        "descarte",
        "perda",
        "furto",
        "doacao",
        "venda",
        "sinistro",
        "inutilizacao",
        "outro",
      ],
      pat_conservacao: ["novo", "bom", "regular", "ruim", "inservivel"],
      pat_depreciacao_metodo: ["linear", "nao_depreciavel", "suspensa"],
      pat_inv_situacao: [
        "localizado",
        "nao_localizado",
        "localizacao_divergente",
        "responsavel_divergente",
        "avariado",
        "excedente",
        "sem_etiqueta",
        "em_manutencao",
        "baixado_indevidamente",
      ],
      pat_mov_tipo: [
        "aquisicao",
        "entrada",
        "transferencia",
        "mudanca_setor",
        "mudanca_localizacao",
        "mudanca_responsavel",
        "emprestimo",
        "devolucao",
        "envio_manutencao",
        "retorno_manutencao",
        "inventario",
        "baixa",
        "alienacao",
        "venda",
        "doacao",
        "perda",
        "furto",
        "avaria",
        "descarte",
        "reavaliacao",
      ],
      pat_situacao: [
        "ativo",
        "em_uso",
        "em_manutencao",
        "emprestado",
        "em_transferencia",
        "inservivel",
        "extraviado",
        "baixado",
      ],
      recall_severidade: ["classe_i", "classe_ii", "classe_iii"],
      recall_status: [
        "rascunho",
        "em_analise",
        "aprovado",
        "ativo",
        "em_recolhimento",
        "parcialmente_recolhido",
        "concluido",
        "cancelado",
      ],
      registro_sanitario_situacao: [
        "vigente",
        "vencido",
        "suspenso",
        "cancelado",
        "em_analise",
      ],
      regra_excecao_tipo: [
        "entrega_sem_pad",
        "entrega_sem_prescricao",
        "entrega_medicamento_controlado_sem_receita",
        "entrega_com_calibracao_vencida",
        "entrega_com_manutencao_vencida",
        "entrega_sem_teste",
        "fefo_excecao",
        "baixa_com_vinculo_ativo",
        "saida_sem_dispensacao",
        "liberacao_sem_orientacao_completa",
        "liberacao_sem_instalacao",
        "ajuste_manual_saldo",
        "outros",
      ],
      req_area: [
        "farmacia",
        "estoque_administrativo",
        "equipamentos_hospitalares",
        "patrimonio_administrativo",
      ],
      req_status: [
        "rascunho",
        "aberta",
        "aprovada",
        "em_separacao",
        "separada",
        "conferida",
        "liberada",
        "em_rota",
        "entregue",
        "concluida",
        "cancelada",
      ],
      ret_destino: [
        "retorno_estoque",
        "mudanca_localizacao",
        "quarentena",
        "recall",
        "devolucao_fornecedor",
        "descarte",
        "higienizacao",
        "manutencao",
        "investigacao",
        "interdicao",
      ],
      ret_dominio: ["farmacia", "administrativo", "equipamento"],
      ret_motivo: [
        "vencido",
        "proximo_vencimento",
        "recall",
        "quarentena",
        "lote_suspenso",
        "avaria",
        "embalagem_violada",
        "contaminacao",
        "armazenamento_inadequado",
        "sobra_prescricao",
        "alta",
        "obito",
        "interrupcao_atendimento",
        "devolucao_reaproveitamento",
        "devolucao_fornecedor",
        "troca",
        "manutencao",
        "higienizacao",
        "inventario_divergente",
        "outro",
      ],
      ret_origem: [
        "paciente",
        "sede",
        "farmacia",
        "almoxarifado",
        "localizacao",
        "veiculo",
        "transito",
        "quarentena",
        "outro",
      ],
      ret_status: [
        "aberto",
        "agendado",
        "em_rota",
        "retirado",
        "em_transporte",
        "recebido",
        "em_conferencia",
        "destino_definido",
        "aguardando_coleta",
        "concluido",
        "cancelado",
      ],
      saldo_localizacao_logica: [
        "sede",
        "separacao",
        "transito",
        "paciente",
        "quarentena",
        "recall",
        "manutencao",
        "calibracao",
        "fornecedor",
        "descarte",
        "perda",
      ],
      scan_cadastro_status: [
        "aberto",
        "descartado",
        "confirmado_item",
        "vinculado",
        "duplicado",
        "erro",
        "expirado",
      ],
      sol_emerg_natureza: [
        "primeira_instalacao",
        "reposicao",
        "troca",
        "manutencao",
        "retirada",
        "devolucao",
        "ajuste",
        "recolhimento",
        "urgencia_assistencial",
      ],
      sol_emerg_prioridade: ["baixa", "media", "alta", "critica"],
      sol_emerg_setor: [
        "coordenacao_enfermagem",
        "farmacia",
        "almoxarifado",
        "controle_equipamentos",
        "logistica",
        "administrativo",
      ],
      sol_emerg_status: [
        "aberta",
        "em_analise",
        "autorizada",
        "em_separacao",
        "em_atendimento",
        "atendida",
        "parcialmente_atendida",
        "nao_atendida",
        "encerrada",
        "cancelada",
        "atrasada",
        "triagem",
        "aguardando_tratativa",
        "em_andamento",
        "aguardando_setor",
        "aguardando_material",
        "aguardando_compra",
        "aguardando_transporte",
        "aguardando_terceiro",
        "resolvido",
        "concluido",
      ],
      sol_emerg_tipo_item: [
        "medicamento",
        "material",
        "equipamento",
        "gas_medicinal",
      ],
      sol_emerg_tratativa_status: [
        "nova",
        "em_triagem",
        "aguardando_documentos",
        "aguardando_estoque",
        "aguardando_logistica",
        "encaminhada",
        "concluida",
      ],
      tipo_lotacao: ["sede", "paciente", "sede_paciente"],
      user_status: ["ativo", "inativo", "bloqueado"],
    },
  },
} as const
