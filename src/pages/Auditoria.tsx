import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function Auditoria() {
  const { data: auditorias, isLoading } = useQuery({
    queryKey: ["auditoria"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("auditoria")
        .select("*")
        .order("data_hora", { ascending: false })
        .limit(100);
      
      if (error) throw error;
      return data || [];
    },
  });

  const getAcaoBadge = (acao: string) => {
    switch (acao.toLowerCase()) {
      case "criar":
        return <Badge className="bg-success">Criar</Badge>;
      case "editar":
        return <Badge variant="outline" className="bg-primary/10 text-primary border-primary">Editar</Badge>;
      case "cancelar":
      case "negar":
        return <Badge variant="destructive">
          {acao.charAt(0).toUpperCase() + acao.slice(1)}
        </Badge>;
      case "aprovar":
        return <Badge className="bg-success">Aprovar</Badge>;
      case "solicitar":
        return <Badge variant="outline" className="bg-warning/10 text-warning border-warning">Solicitar</Badge>;
      default:
        return <Badge variant="secondary">{acao}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
          Auditoria
        </h1>
        <p className="text-muted-foreground mt-2">
          Histórico completo de alterações do sistema
        </p>
      </div>

      <Card className="bg-card border-border/50 shadow-elegant">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Registros de Auditoria
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Carregando...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Entidade</TableHead>
                  <TableHead>ID</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Data/Hora</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditorias && auditorias.length > 0 ? (
                  auditorias.map((audit) => (
                    <TableRow key={audit.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium capitalize">
                        {audit.entidade}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        #{audit.id_entidade}
                      </TableCell>
                      <TableCell>{getAcaoBadge(audit.acao)}</TableCell>
                      <TableCell>{audit.usuario}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(audit.data_hora).toLocaleString('pt-BR')}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      Nenhum registro de auditoria encontrado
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
