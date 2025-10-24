import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Clock, Users, RefreshCw, Check, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface SubstitutoSugerido {
  id: number;
  nome: string;
  cargo: string;
  carga_semanal: number;
  plantoes_semana: number;
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const [selectedSubstituicao, setSelectedSubstituicao] = useState<any>(null);
  const [substitutosSugeridos, setSubstitutosSugeridos] = useState<SubstitutoSugerido[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: plantoesSemAlocacao } = useQuery({
    queryKey: ["plantoesSemAlocacao48h"],
    queryFn: async () => {
      const dataLimite = new Date();
      dataLimite.setHours(dataLimite.getHours() + 48);
      
      const { data, error } = await supabase
        .from("plantoes")
        .select(`
          id,
          data,
          hora_inicio,
          hora_fim,
          escalas (id)
        `)
        .gte("data", new Date().toISOString().split('T')[0])
        .lte("data", dataLimite.toISOString().split('T')[0]);
      
      if (error) throw error;
      return data?.filter(p => !p.escalas || p.escalas.length === 0) || [];
    },
  });

  const { data: substituicoesPendentes } = useQuery({
    queryKey: ["substituicoesPendentes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("substituicoes")
        .select(`
          id,
          data_solicitacao,
          id_escala_original,
          profissionais!substituicoes_id_profissional_solicitante_fkey (
            id,
            nome,
            cargo
          ),
          escalas (
            plantoes (
              id,
              data,
              hora_inicio,
              hora_fim,
              id_funcao,
              id_local
            )
          )
        `)
        .eq("status", "pendente")
        .order("data_solicitacao", { ascending: true });
      
      if (error) throw error;
      return data || [];
    },
  });

  const { data: profissionaisAtivos } = useQuery({
    queryKey: ["profissionaisAtivos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profissionais")
        .select("id, nome, cargo")
        .eq("ativo", true);
      
      if (error) throw error;
      return data || [];
    },
  });

  const { data: proximosPlantoes } = useQuery({
    queryKey: ["proximosPlantoes"],
    queryFn: async () => {
      const hoje = new Date().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from("plantoes")
        .select(`
          id,
          data,
          hora_inicio,
          hora_fim,
          escalas!inner (
            id,
            status,
            profissionais (nome, cargo)
          )
        `)
        .gte("data", hoje)
        .order("data", { ascending: true })
        .order("hora_inicio", { ascending: true })
        .limit(5);
      
      if (error) throw error;
      return data || [];
    },
  });

  const aprovarMutation = useMutation({
    mutationFn: async ({ id, substitutoId }: { id: number; substitutoId: number }) => {
      const { error: updateError } = await supabase
        .from("substituicoes")
        .update({ 
          status: "aprovado",
          id_profissional_substituto: substitutoId 
        })
        .eq("id", id);
      
      if (updateError) throw updateError;

      const { error: auditError } = await supabase
        .from("auditoria")
        .insert({
          entidade: "substituicao",
          id_entidade: id,
          acao: "aprovar",
          usuario: "supervisor"
        });
      
      if (auditError) throw auditError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["substituicoesPendentes"] });
      toast({
        title: "Substituição aprovada",
        description: "A substituição foi aprovada com sucesso.",
      });
      setIsDialogOpen(false);
    },
  });

  const negarMutation = useMutation({
    mutationFn: async (id: number) => {
      const { error: updateError } = await supabase
        .from("substituicoes")
        .update({ status: "negado" })
        .eq("id", id);
      
      if (updateError) throw updateError;

      const { error: auditError } = await supabase
        .from("auditoria")
        .insert({
          entidade: "substituicao",
          id_entidade: id,
          acao: "negar",
          usuario: "supervisor"
        });
      
      if (auditError) throw auditError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["substituicoesPendentes"] });
      toast({
        title: "Substituição negada",
        description: "A substituição foi negada.",
      });
    },
  });

  const buscarSubstitutos = async (substituicao: any) => {
    setSelectedSubstituicao(substituicao);
    
    const plantao = substituicao.escalas?.plantoes;
    if (!plantao) return;

    const { data: profissionais } = await supabase
      .from("profissionais")
      .select("id, nome, cargo")
      .eq("ativo", true)
      .neq("id", substituicao.profissionais.id);

    if (!profissionais) return;

    const substitutosComCarga = await Promise.all(
      profissionais.map(async (prof) => {
        const dataPlantao = new Date(plantao.data);
        const inicioDaSemana = new Date(dataPlantao);
        inicioDaSemana.setDate(dataPlantao.getDate() - dataPlantao.getDay());
        
        const { data: escalas } = await supabase
          .from("escalas")
          .select(`
            plantoes (
              hora_inicio,
              hora_fim
            )
          `)
          .eq("id_profissional", prof.id)
          .gte("plantoes.data", inicioDaSemana.toISOString().split('T')[0]);

        let cargaTotal = 0;
        let plantoesSemana = escalas?.length || 0;

        escalas?.forEach((escala: any) => {
          const inicio = escala.plantoes?.hora_inicio;
          const fim = escala.plantoes?.hora_fim;
          if (inicio && fim) {
            const [hI] = inicio.split(':').map(Number);
            const [hF] = fim.split(':').map(Number);
            let horas = hF - hI;
            if (horas < 0) horas += 24;
            cargaTotal += horas;
          }
        });

        return {
          id: prof.id,
          nome: prof.nome,
          cargo: prof.cargo,
          carga_semanal: cargaTotal,
          plantoes_semana: plantoesSemana,
        };
      })
    );

    substitutosComCarga.sort((a, b) => {
      if (a.carga_semanal !== b.carga_semanal) {
        return a.carga_semanal - b.carga_semanal;
      }
      return a.plantoes_semana - b.plantoes_semana;
    });

    setSubstitutosSugeridos(substitutosComCarga.slice(0, 3));
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          Dashboard
        </h1>
        <p className="text-muted-foreground mt-2">
          Visão geral do sistema de gestão de escalas
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-gradient-card border-border/50 shadow-elegant hover:shadow-glow transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Plantões sem Alocação (48h)
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-warning">
              {plantoesSemAlocacao?.length || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Requerem atenção urgente
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-card border-border/50 shadow-elegant hover:shadow-glow transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Substituições Pendentes
            </CardTitle>
            <RefreshCw className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              {substituicoesPendentes?.length || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Aguardando aprovação
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-card border-border/50 shadow-elegant hover:shadow-glow transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Profissionais Ativos
            </CardTitle>
            <Users className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">
              {profissionaisAtivos?.length || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Disponíveis para escala
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-card border-border/50 shadow-elegant hover:shadow-glow transition-all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Próximos Plantões
            </CardTitle>
            <Clock className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-secondary">
              {proximosPlantoes?.length || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Nos próximos 7 dias
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="bg-card border-border/50 shadow-elegant">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Plantões sem Alocação
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {plantoesSemAlocacao && plantoesSemAlocacao.length > 0 ? (
                plantoesSemAlocacao.slice(0, 5).map((plantao) => (
                  <div
                    key={plantao.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-warning/5 border border-warning/20"
                  >
                    <div>
                      <p className="font-medium">{new Date(plantao.data).toLocaleDateString('pt-BR')}</p>
                      <p className="text-sm text-muted-foreground">
                        {plantao.hora_inicio} - {plantao.hora_fim}
                      </p>
                    </div>
                    <Badge variant="outline" className="bg-warning/10 text-warning border-warning">
                      Urgente
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-4">
                  Nenhum plantão sem alocação
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border/50 shadow-elegant">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-primary" />
              Substituições Pendentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {substituicoesPendentes && substituicoesPendentes.length > 0 ? (
                substituicoesPendentes.slice(0, 5).map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-primary-soft border border-primary/20"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{sub.profissionais?.nome}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(sub.data_solicitacao).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-primary text-primary hover:bg-primary hover:text-white"
                        onClick={() => buscarSubstitutos(sub)}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-destructive text-destructive hover:bg-destructive hover:text-white"
                        onClick={() => negarMutation.mutate(sub.id)}
                        disabled={negarMutation.isPending}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-4">
                  Nenhuma substituição pendente
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dialog de Substitutos Sugeridos */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl bg-card z-50">
          <DialogHeader>
            <DialogTitle>Substitutos Sugeridos</DialogTitle>
            <DialogDescription>
              Os 3 profissionais com menor carga horária semanal
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {substitutosSugeridos.map((subst, index) => (
              <div
                key={subst.id}
                className="flex items-center justify-between p-4 rounded-lg border border-border bg-gradient-card"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="bg-primary/10 text-primary">
                      #{index + 1}
                    </Badge>
                    <span className="font-semibold">{subst.nome}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {subst.cargo}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Carga semanal: {subst.carga_semanal}h | {subst.plantoes_semana} plantões
                  </p>
                </div>
                <Button
                  onClick={() => {
                    aprovarMutation.mutate({
                      id: selectedSubstituicao.id,
                      substitutoId: subst.id
                    });
                  }}
                  disabled={aprovarMutation.isPending}
                  className="bg-gradient-primary"
                >
                  <Check className="h-4 w-4 mr-1" />
                  Aprovar
                </Button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
