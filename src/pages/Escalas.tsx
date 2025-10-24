import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, Edit, Trash2, Check, X, Plus } from "lucide-react";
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
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";

export default function Escalas() {
  const queryClient = useQueryClient();
  const [editingEscala, setEditingEscala] = useState<any>(null);
  const [selectedProfissional, setSelectedProfissional] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");

  const { data: escalas, isLoading } = useQuery({
    queryKey: ["escalas"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("escalas")
        .select(`
          id,
          status,
          data_alocacao,
          id_profissional,
          plantoes (
            id,
            data,
            hora_inicio,
            hora_fim,
            id_funcao,
            id_local
          ),
          profissionais (
            id,
            nome,
            cargo
          )
        `)
        .order("data_alocacao", { ascending: false });
      
      if (error) throw error;
      return data || [];
    },
  });

  const { data: profissionais } = useQuery({
    queryKey: ["profissionais-ativos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profissionais")
        .select("id, nome, cargo")
        .eq("ativo", true);
      
      if (error) throw error;
      return data || [];
    },
  });

  const editarMutation = useMutation({
    mutationFn: async ({ id, profissionalId, status }: { id: number; profissionalId: number; status: string }) => {
      const { error: updateError } = await supabase
        .from("escalas")
        .update({ 
          id_profissional: profissionalId,
          status: status 
        })
        .eq("id", id);
      
      if (updateError) throw updateError;

      // Registrar auditoria
      const { error: auditError } = await supabase
        .from("auditoria")
        .insert({
          entidade: "escala",
          id_entidade: id,
          acao: "editar",
          usuario: "admin"
        });
      
      if (auditError) throw auditError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["escalas"] });
      toast({
        title: "Escala atualizada",
        description: "A escala foi atualizada com sucesso.",
      });
      setEditingEscala(null);
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Não foi possível atualizar a escala.",
        variant: "destructive",
      });
    },
  });

  const aprovarMutation = useMutation({
    mutationFn: async (id: number) => {
      const { error: updateError } = await supabase
        .from("escalas")
        .update({ status: "ativo" })
        .eq("id", id);
      
      if (updateError) throw updateError;

      // Registrar auditoria
      const { error: auditError } = await supabase
        .from("auditoria")
        .insert({
          entidade: "escala",
          id_entidade: id,
          acao: "aprovar",
          usuario: "supervisor"
        });
      
      if (auditError) throw auditError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["escalas"] });
      toast({
        title: "Escala aprovada",
        description: "A escala foi aprovada com sucesso.",
      });
    },
  });

  const cancelarMutation = useMutation({
    mutationFn: async (id: number) => {
      const { error: updateError } = await supabase
        .from("escalas")
        .update({ status: "cancelado" })
        .eq("id", id);
      
      if (updateError) throw updateError;

      // Registrar auditoria
      const { error: auditError } = await supabase
        .from("auditoria")
        .insert({
          entidade: "escala",
          id_entidade: id,
          acao: "cancelar",
          usuario: "supervisor"
        });
      
      if (auditError) throw auditError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["escalas"] });
      toast({
        title: "Escala cancelada",
        description: "A escala foi cancelada.",
      });
    },
  });

  const excluirMutation = useMutation({
    mutationFn: async (id: number) => {
      // Registrar auditoria antes de excluir
      const { error: auditError } = await supabase
        .from("auditoria")
        .insert({
          entidade: "escala",
          id_entidade: id,
          acao: "excluir",
          usuario: "admin"
        });
      
      if (auditError) throw auditError;

      const { error: deleteError } = await supabase
        .from("escalas")
        .delete()
        .eq("id", id);
      
      if (deleteError) throw deleteError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["escalas"] });
      toast({
        title: "Escala excluída",
        description: "A escala foi excluída com sucesso.",
      });
    },
    onError: () => {
      toast({
        title: "Erro",
        description: "Não foi possível excluir a escala.",
        variant: "destructive",
      });
    },
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ativo":
        return <Badge className="bg-success">Ativo</Badge>;
      case "pendente":
        return <Badge variant="outline" className="bg-warning/10 text-warning border-warning">Pendente</Badge>;
      case "cancelado":
        return <Badge variant="destructive">Cancelado</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const handleEdit = (escala: any) => {
    setEditingEscala(escala);
    setSelectedProfissional(escala.id_profissional.toString());
    setSelectedStatus(escala.status);
  };

  const handleSaveEdit = () => {
    if (!editingEscala || !selectedProfissional) return;

    editarMutation.mutate({
      id: editingEscala.id,
      profissionalId: parseInt(selectedProfissional),
      status: selectedStatus
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            Escalas
          </h1>
          <p className="text-muted-foreground mt-2">
            Gerencie as escalas de plantões
          </p>
        </div>
        <Button className="bg-gradient-primary">
          <Plus className="h-4 w-4 mr-2" />
          Nova Escala
        </Button>
      </div>

      <Card className="bg-card border-border/50 shadow-elegant">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            Todas as Escalas
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Carregando...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Profissional</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Horário</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Alocação</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {escalas && escalas.length > 0 ? (
                  escalas.map((escala) => (
                    <TableRow key={escala.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium">
                        {escala.profissionais?.nome}
                      </TableCell>
                      <TableCell>{escala.profissionais?.cargo}</TableCell>
                      <TableCell>
                        {escala.plantoes?.data
                          ? new Date(escala.plantoes.data).toLocaleDateString('pt-BR')
                          : '-'}
                      </TableCell>
                      <TableCell>
                        {escala.plantoes?.hora_inicio} - {escala.plantoes?.hora_fim}
                      </TableCell>
                      <TableCell>{getStatusBadge(escala.status)}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(escala.data_alocacao).toLocaleDateString('pt-BR')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Editar */}
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-primary text-primary hover:bg-primary hover:text-white"
                                onClick={() => handleEdit(escala)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Editar Escala</DialogTitle>
                                <DialogDescription>
                                  Altere o profissional ou status da escala
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div className="space-y-2">
                                  <Label>Profissional</Label>
                                  <Select
                                    value={selectedProfissional}
                                    onValueChange={setSelectedProfissional}
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="Selecione o profissional" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {profissionais?.map((prof) => (
                                        <SelectItem key={prof.id} value={prof.id.toString()}>
                                          {prof.nome} - {prof.cargo}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <Label>Status</Label>
                                  <Select
                                    value={selectedStatus}
                                    onValueChange={setSelectedStatus}
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="Selecione o status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="ativo">Ativo</SelectItem>
                                      <SelectItem value="pendente">Pendente</SelectItem>
                                      <SelectItem value="cancelado">Cancelado</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                              <DialogFooter>
                                <Button
                                  onClick={handleSaveEdit}
                                  disabled={editarMutation.isPending}
                                  className="bg-gradient-primary"
                                >
                                  Salvar Alterações
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>

                          {/* Aprovar/Cancelar */}
                          {escala.status === "pendente" && (
                            <Button
                              size="sm"
                              className="bg-success hover:bg-success/90"
                              onClick={() => aprovarMutation.mutate(escala.id)}
                              disabled={aprovarMutation.isPending}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          )}
                          
                          {escala.status === "ativo" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-warning text-warning hover:bg-warning hover:text-white"
                              onClick={() => cancelarMutation.mutate(escala.id)}
                              disabled={cancelarMutation.isPending}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          )}

                          {/* Excluir */}
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Tem certeza que deseja excluir esta escala? Esta ação não pode ser desfeita.
                                  <div className="mt-4 p-3 rounded-lg bg-muted">
                                    <p className="font-semibold">{escala.profissionais?.nome}</p>
                                    <p className="text-sm text-muted-foreground">
                                      {escala.plantoes?.data
                                        ? new Date(escala.plantoes.data).toLocaleDateString('pt-BR')
                                        : '-'} - {escala.plantoes?.hora_inicio} às {escala.plantoes?.hora_fim}
                                    </p>
                                  </div>
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => excluirMutation.mutate(escala.id)}
                                  className="bg-destructive hover:bg-destructive/90"
                                >
                                  Excluir
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Nenhuma escala encontrada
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
