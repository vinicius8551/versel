import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshCw, Check, X, Users } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";

interface SubstitutoSugerido {
  id: number;
  nome: string;
  cargo: string;
  carga_semanal: number;
  plantoes_semana: number;
}

export default function Substituicoes() {
  const queryClient = useQueryClient();
  const [selectedSubstituicao, setSelectedSubstituicao] = useState<any>(null);
  const [substitutosSugeridos, setSubstitutosSugeridos] = useState<SubstitutoSugerido[]>([]);

  const { data: substituicoes, isLoading } = useQuery({
    queryKey: ["substituicoes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("substituicoes")
        .select(`
          id,
          status,
          data_solicitacao,
          id_escala_original,
          profissionais!substituicoes_id_profissional_solicitante_fkey (
            id,
            nome,
            cargo
          ),
          escalas (
            id,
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
        .order("data_solicitacao", { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
  });

  const aprovarMutation = useMutation({
    mutationFn: async ({ id, substitutoId }: { id: number; substitutoId: number }) => {
      // Atualizar substituição
      const { error: updateError } = await supabase
        .from("substituicoes")
        .update({ 
          status: "aprovado",
          id_profissional_substituto: substitutoId 
        })
        .eq("id", id);
      
      if (updateError) throw updateError;

      // Registrar auditoria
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
      queryClient.invalidateQueries({ queryKey: ["substituicoes"] });
      toast({
        title: "Substituição aprovada",
        description: "A substituição foi aprovada com sucesso.",
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Não foi possível aprovar a substituição.",
        variant: "destructive",
      });
    },
  });

  const negarMutation = useMutation({
    mutationFn: async (id: number) => {
      // Atualizar substituição
      const { error: updateError } = await supabase
        .from("substituicoes")
        .update({ status: "negado" })
        .eq("id", id);
      
      if (updateError) throw updateError;

      // Registrar auditoria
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
      queryClient.invalidateQueries({ queryKey: ["substituicoes"] });
      toast({
        title: "Substituição negada",
        description: "A substituição foi negada.",
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Não foi possível negar a substituição.",
        variant: "destructive",
      });
    },
  });

  const buscarSubstitutos = async (substituicao: any) => {
    setSelectedSubstituicao(substituicao);
    
    const plantao = substituicao.escalas?.plantoes;
    if (!plantao) return;

    // Buscar profissionais ativos
    const { data: profissionais, error } = await supabase
      .from("profissionais")
      .select("id, nome, cargo")
      .eq("ativo", true)
      .neq("id", substituicao.profissionais.id);

    if (error || !profissionais) {
      toast({
        title: "Erro",
        description: "Não foi possível buscar substitutos.",
        variant: "destructive",
      });
      return;
    }

    // Calcular carga semanal para cada profissional
    const substitutosComCarga = await Promise.all(
      profissionais.map(async (prof) => {
        // Buscar escalas da semana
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
            const [hI, mI] = inicio.split(':').map(Number);
            const [hF, mF] = fim.split(':').map(Number);
            let horas = hF - hI;
            if (horas < 0) horas += 24; // Plantão noturno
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

    // Ordenar por carga semanal (menor primeiro), desempate por menor número de plantões
    substitutosComCarga.sort((a, b) => {
      if (a.carga_semanal !== b.carga_semanal) {
        return a.carga_semanal - b.carga_semanal;
      }
      return a.plantoes_semana - b.plantoes_semana;
    });

    setSubstitutosSugeridos(substitutosComCarga.slice(0, 3));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pendente":
        return <Badge variant="outline" className="bg-warning/10 text-warning border-warning">Pendente</Badge>;
      case "aprovado":
        return <Badge className="bg-success">Aprovado</Badge>;
      case "negado":
        return <Badge variant="destructive">Negado</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          Substituições
        </h1>
        <p className="text-muted-foreground mt-2">
          Gerencie as solicitações de substituição
        </p>
      </div>

      <Card className="bg-card border-border/50 shadow-elegant">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-primary" />
            Todas as Substituições
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Carregando...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Solicitante</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>Data do Plantão</TableHead>
                  <TableHead>Horário</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Solicitação</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {substituicoes && substituicoes.length > 0 ? (
                  substituicoes.map((sub) => (
                    <TableRow key={sub.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium">
                        {sub.profissionais?.nome}
                      </TableCell>
                      <TableCell>{sub.profissionais?.cargo}</TableCell>
                      <TableCell>
                        {sub.escalas?.plantoes?.data
                          ? new Date(sub.escalas.plantoes.data).toLocaleDateString('pt-BR')
                          : '-'}
                      </TableCell>
                      <TableCell>
                        {sub.escalas?.plantoes?.hora_inicio} - {sub.escalas?.plantoes?.hora_fim}
                      </TableCell>
                      <TableCell>{getStatusBadge(sub.status)}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(sub.data_solicitacao).toLocaleDateString('pt-BR')}
                      </TableCell>
                      <TableCell>
                        {sub.status === "pendente" && (
                          <div className="flex items-center gap-2">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="border-primary text-primary hover:bg-primary hover:text-white"
                                  onClick={() => buscarSubstitutos(sub)}
                                >
                                  <Users className="h-4 w-4 mr-1" />
                                  Substitutos
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-2xl">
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
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => negarMutation.mutate(sub.id)}
                              disabled={negarMutation.isPending}
                            >
                              <X className="h-4 w-4 mr-1" />
                              Negar
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Nenhuma substituição encontrada
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
