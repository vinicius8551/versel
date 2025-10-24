import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart3, AlertTriangle, Clock, RefreshCw, Download } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Relatorios() {
  // Relatório 1: Profissionais que atingiram/ultrapassaram carga semanal
  const { data: profissionaisCargaExcedida } = useQuery({
    queryKey: ["relatorio-carga-excedida"],
    queryFn: async () => {
      const limiteHoras = 40;
      const hoje = new Date();
      const inicioDaSemana = new Date(hoje);
      inicioDaSemana.setDate(hoje.getDate() - hoje.getDay());

      const { data: profissionais } = await supabase
        .from("profissionais")
        .select("id, nome, cargo, email")
        .eq("ativo", true);

      if (!profissionais) return [];

      const resultado = await Promise.all(
        profissionais.map(async (prof) => {
          const { data: escalas } = await supabase
            .from("escalas")
            .select(`
              plantoes (
                data,
                hora_inicio,
                hora_fim
              )
            `)
            .eq("id_profissional", prof.id)
            .gte("plantoes.data", inicioDaSemana.toISOString().split('T')[0]);

          let cargaTotal = 0;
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
            ...prof,
            carga_semanal: cargaTotal,
            limite: limiteHoras,
            excedente: cargaTotal - limiteHoras,
          };
        })
      );

      return resultado.filter((p) => p.carga_semanal >= limiteHoras);
    },
  });

  // Relatório 2: Plantões sem alocação nas próximas 48h
  const { data: plantoesSemAlocacao } = useQuery({
    queryKey: ["relatorio-plantoes-sem-alocacao"],
    queryFn: async () => {
      const agora = new Date();
      const em48h = new Date(agora.getTime() + 48 * 60 * 60 * 1000);

      const { data, error } = await supabase
        .from("plantoes")
        .select(`
          id,
          data,
          hora_inicio,
          hora_fim,
          id_funcao,
          id_local,
          escalas (id)
        `)
        .gte("data", agora.toISOString().split('T')[0])
        .lte("data", em48h.toISOString().split('T')[0]);

      if (error) throw error;
      
      return data?.filter(p => !p.escalas || p.escalas.length === 0).map(p => ({
        id: p.id,
        data: p.data,
        hora_inicio: p.hora_inicio,
        hora_fim: p.hora_fim,
        funcao: `Função ${p.id_funcao}`,
        local: `Local ${p.id_local}`,
      })) || [];
    },
  });

  // Relatório 3: Substituições pendentes de aprovação
  const { data: substituicoesPendentes } = useQuery({
    queryKey: ["relatorio-substituicoes-pendentes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("substituicoes")
        .select(`
          id,
          data_solicitacao,
          profissionais!substituicoes_id_profissional_solicitante_fkey (
            nome,
            cargo,
            email
          ),
          escalas (
            plantoes (
              data,
              hora_inicio,
              hora_fim
            )
          )
        `)
        .eq("status", "pendente")
        .order("data_solicitacao", { ascending: true });

      if (error) throw error;
      return data || [];
    },
  });

  const exportarCSV = (data: any[], filename: string, headers: string[]) => {
    const csvContent = [
      headers.join(","),
      ...data.map(row => headers.map(h => row[h] || "").join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          Relatórios
        </h1>
        <p className="text-muted-foreground mt-2">
          Análises e consultas do sistema
        </p>
      </div>

      <Tabs defaultValue="carga" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="carga">Carga Excedida</TabsTrigger>
          <TabsTrigger value="plantoes">Plantões Sem Alocação</TabsTrigger>
          <TabsTrigger value="substituicoes">Substituições Pendentes</TabsTrigger>
        </TabsList>

        <TabsContent value="carga">
          <Card className="bg-card border-border/50 shadow-elegant">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                Profissionais que Atingiram/Ultrapassaram Carga Semanal
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportarCSV(
                  profissionaisCargaExcedida || [],
                  "carga-semanal-excedida",
                  ["nome", "cargo", "carga_semanal", "limite", "excedente"]
                )}
              >
                <Download className="h-4 w-4 mr-2" />
                Exportar CSV
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Profissional</TableHead>
                    <TableHead>Cargo</TableHead>
                    <TableHead>Carga Semanal</TableHead>
                    <TableHead>Limite</TableHead>
                    <TableHead>Excedente</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {profissionaisCargaExcedida && profissionaisCargaExcedida.length > 0 ? (
                    profissionaisCargaExcedida.map((prof) => (
                      <TableRow key={prof.id}>
                        <TableCell className="font-medium">{prof.nome}</TableCell>
                        <TableCell>{prof.cargo}</TableCell>
                        <TableCell className="font-bold text-warning">
                          {prof.carga_semanal}h
                        </TableCell>
                        <TableCell>{prof.limite}h</TableCell>
                        <TableCell className="font-bold text-destructive">
                          +{prof.excedente}h
                        </TableCell>
                        <TableCell>
                          <Badge variant="destructive">Acima do Limite</Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        Nenhum profissional excedeu a carga semanal
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="plantoes">
          <Card className="bg-card border-border/50 shadow-elegant">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-warning" />
                Plantões sem Alocação nas Próximas 48h
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportarCSV(
                  plantoesSemAlocacao || [],
                  "plantoes-sem-alocacao",
                  ["data", "hora_inicio", "hora_fim", "funcao", "local"]
                )}
              >
                <Download className="h-4 w-4 mr-2" />
                Exportar CSV
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Horário</TableHead>
                    <TableHead>Função</TableHead>
                    <TableHead>Local</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plantoesSemAlocacao && plantoesSemAlocacao.length > 0 ? (
                    plantoesSemAlocacao.map((plantao) => (
                      <TableRow key={plantao.id}>
                        <TableCell className="font-medium">
                          {new Date(plantao.data).toLocaleDateString('pt-BR')}
                        </TableCell>
                        <TableCell>
                          {plantao.hora_inicio} - {plantao.hora_fim}
                        </TableCell>
                        <TableCell>{plantao.funcao}</TableCell>
                        <TableCell>{plantao.local}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-warning/10 text-warning border-warning">
                            Sem Alocação
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        Todos os plantões estão alocados
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="substituicoes">
          <Card className="bg-card border-border/50 shadow-elegant">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="h-5 w-5 text-primary" />
                Substituições Pendentes de Aprovação
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportarCSV(
                  substituicoesPendentes?.map(s => ({
                    solicitante: s.profissionais?.nome,
                    cargo: s.profissionais?.cargo,
                    data_plantao: s.escalas?.plantoes?.data,
                    horario: `${s.escalas?.plantoes?.hora_inicio} - ${s.escalas?.plantoes?.hora_fim}`,
                    data_solicitacao: new Date(s.data_solicitacao).toLocaleDateString('pt-BR')
                  })) || [],
                  "substituicoes-pendentes",
                  ["solicitante", "cargo", "data_plantao", "horario", "data_solicitacao"]
                )}
              >
                <Download className="h-4 w-4 mr-2" />
                Exportar CSV
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Solicitante</TableHead>
                    <TableHead>Cargo</TableHead>
                    <TableHead>Data do Plantão</TableHead>
                    <TableHead>Horário</TableHead>
                    <TableHead>Data Solicitação</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {substituicoesPendentes && substituicoesPendentes.length > 0 ? (
                    substituicoesPendentes.map((sub) => (
                      <TableRow key={sub.id}>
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
                        <TableCell>
                          {new Date(sub.data_solicitacao).toLocaleDateString('pt-BR')}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-warning/10 text-warning border-warning">
                            Pendente
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        Nenhuma substituição pendente
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
