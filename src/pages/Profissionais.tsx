import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search, Mail, Phone, User, Plus, Edit, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";

interface ProfissionalForm {
  nome: string;
  cargo: string;
  email: string;
  telefone: string;
  ativo: boolean;
}

const initialForm: ProfissionalForm = {
  nome: "",
  cargo: "",
  email: "",
  telefone: "",
  ativo: true,
};

export default function Profissionais() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingProfissional, setEditingProfissional] = useState<any>(null);
  const [formData, setFormData] = useState<ProfissionalForm>(initialForm);

  const { data: profissionais, isLoading } = useQuery({
    queryKey: ["profissionais"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profissionais")
        .select("*")
        .order("nome");
      
      if (error) throw error;
      return data || [];
    },
  });

  const adicionarMutation = useMutation({
    mutationFn: async (data: ProfissionalForm) => {
      const { data: newProf, error: insertError } = await supabase
        .from("profissionais")
        .insert({
          nome: data.nome,
          cargo: data.cargo,
          email: data.email,
          telefone: data.telefone,
          ativo: data.ativo,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Registrar auditoria
      const { error: auditError } = await supabase
        .from("auditoria")
        .insert({
          entidade: "profissional",
          id_entidade: newProf.id,
          acao: "criar",
          usuario: "admin",
        });

      if (auditError) throw auditError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profissionais"] });
      setIsAddDialogOpen(false);
      setFormData(initialForm);
      toast({
        title: "Profissional adicionado",
        description: "O profissional foi adicionado com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível adicionar o profissional.",
        variant: "destructive",
      });
    },
  });

  const editarMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: ProfissionalForm }) => {
      const { error: updateError } = await supabase
        .from("profissionais")
        .update({
          nome: data.nome,
          cargo: data.cargo,
          email: data.email,
          telefone: data.telefone,
          ativo: data.ativo,
        })
        .eq("id", id);

      if (updateError) throw updateError;

      // Registrar auditoria
      const { error: auditError } = await supabase
        .from("auditoria")
        .insert({
          entidade: "profissional",
          id_entidade: id,
          acao: "editar",
          usuario: "admin",
        });

      if (auditError) throw auditError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profissionais"] });
      setIsEditDialogOpen(false);
      setEditingProfissional(null);
      setFormData(initialForm);
      toast({
        title: "Profissional atualizado",
        description: "O profissional foi atualizado com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível atualizar o profissional.",
        variant: "destructive",
      });
    },
  });

  const excluirMutation = useMutation({
    mutationFn: async (id: number) => {
      // Registrar auditoria antes de excluir
      const { error: auditError } = await supabase
        .from("auditoria")
        .insert({
          entidade: "profissional",
          id_entidade: id,
          acao: "excluir",
          usuario: "admin",
        });

      if (auditError) throw auditError;

      const { error: deleteError } = await supabase
        .from("profissionais")
        .delete()
        .eq("id", id);

      if (deleteError) throw deleteError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profissionais"] });
      toast({
        title: "Profissional excluído",
        description: "O profissional foi excluído com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro",
        description: error.message || "Não foi possível excluir o profissional.",
        variant: "destructive",
      });
    },
  });

  const filteredProfissionais = profissionais?.filter((prof) =>
    prof.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    prof.cargo.toLowerCase().includes(searchTerm.toLowerCase()) ||
    prof.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAdd = () => {
    if (!formData.nome || !formData.cargo || !formData.email) {
      toast({
        title: "Campos obrigatórios",
        description: "Por favor, preencha nome, cargo e email.",
        variant: "destructive",
      });
      return;
    }

    adicionarMutation.mutate(formData);
  };

  const handleEdit = (prof: any) => {
    setEditingProfissional(prof);
    setFormData({
      nome: prof.nome,
      cargo: prof.cargo,
      email: prof.email,
      telefone: prof.telefone || "",
      ativo: prof.ativo,
    });
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = () => {
    if (!formData.nome || !formData.cargo || !formData.email) {
      toast({
        title: "Campos obrigatórios",
        description: "Por favor, preencha nome, cargo e email.",
        variant: "destructive",
      });
      return;
    }

    editarMutation.mutate({
      id: editingProfissional.id,
      data: formData,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            Profissionais
          </h1>
          <p className="text-muted-foreground mt-2">
            Gerencie os profissionais de saúde
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-primary" onClick={() => setFormData(initialForm)}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Profissional
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card z-50">
            <DialogHeader>
              <DialogTitle>Adicionar Profissional</DialogTitle>
              <DialogDescription>
                Preencha os dados do novo profissional
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome *</Label>
                <Input
                  id="nome"
                  placeholder="Nome completo"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cargo">Cargo *</Label>
                <Select
                  value={formData.cargo}
                  onValueChange={(value) => setFormData({ ...formData, cargo: value })}
                >
                  <SelectTrigger className="bg-background z-50">
                    <SelectValue placeholder="Selecione o cargo" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover z-50">
                    <SelectItem value="Médico">Médico</SelectItem>
                    <SelectItem value="Enfermeira">Enfermeira</SelectItem>
                    <SelectItem value="Técnico de Enfermagem">Técnico de Enfermagem</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="email@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="telefone">Telefone</Label>
                <Input
                  id="telefone"
                  placeholder="(11) 99999-9999"
                  value={formData.telefone}
                  onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ativo">Status</Label>
                <Select
                  value={formData.ativo ? "true" : "false"}
                  onValueChange={(value) => setFormData({ ...formData, ativo: value === "true" })}
                >
                  <SelectTrigger className="bg-background z-50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover z-50">
                    <SelectItem value="true">Ativo</SelectItem>
                    <SelectItem value="false">Inativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={handleAdd}
                disabled={adicionarMutation.isPending}
                className="bg-gradient-primary"
              >
                Adicionar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-card border-border/50 shadow-elegant">
        <CardHeader>
          <CardTitle>Buscar Profissionais</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, cargo ou email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Carregando...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredProfissionais?.map((prof) => (
            <Card
              key={prof.id}
              className="bg-gradient-card border-border/50 shadow-elegant hover:shadow-glow transition-all"
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-gradient-primary flex items-center justify-center">
                      <User className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{prof.nome}</CardTitle>
                      <p className="text-sm text-muted-foreground">{prof.cargo}</p>
                    </div>
                  </div>
                  <Badge
                    variant={prof.ativo ? "default" : "secondary"}
                    className={prof.ativo ? "bg-success" : ""}
                  >
                    {prof.ativo ? "Ativo" : "Inativo"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground truncate">{prof.email}</span>
                </div>
                {prof.telefone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">{prof.telefone}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 border-primary text-primary hover:bg-primary hover:text-white"
                    onClick={() => handleEdit(prof)}
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Editar
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="destructive" className="flex-1">
                        <Trash2 className="h-4 w-4 mr-1" />
                        Excluir
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="bg-card z-50">
                      <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
                        <AlertDialogDescription>
                          Tem certeza que deseja excluir este profissional? Esta ação não pode ser desfeita.
                          <div className="mt-4 p-3 rounded-lg bg-muted">
                            <p className="font-semibold">{prof.nome}</p>
                            <p className="text-sm text-muted-foreground">{prof.cargo}</p>
                            <p className="text-sm text-muted-foreground">{prof.email}</p>
                          </div>
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => excluirMutation.mutate(prof.id)}
                          className="bg-destructive hover:bg-destructive/90"
                        >
                          Excluir
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {filteredProfissionais?.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          Nenhum profissional encontrado
        </div>
      )}

      {/* Dialog de Edição */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="bg-card z-50">
          <DialogHeader>
            <DialogTitle>Editar Profissional</DialogTitle>
            <DialogDescription>
              Atualize os dados do profissional
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-nome">Nome *</Label>
              <Input
                id="edit-nome"
                placeholder="Nome completo"
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-cargo">Cargo *</Label>
              <Select
                value={formData.cargo}
                onValueChange={(value) => setFormData({ ...formData, cargo: value })}
              >
                <SelectTrigger className="bg-background z-50">
                  <SelectValue placeholder="Selecione o cargo" />
                </SelectTrigger>
                <SelectContent className="bg-popover z-50">
                  <SelectItem value="Médico">Médico</SelectItem>
                  <SelectItem value="Enfermeira">Enfermeira</SelectItem>
                  <SelectItem value="Técnico de Enfermagem">Técnico de Enfermagem</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-email">Email *</Label>
              <Input
                id="edit-email"
                type="email"
                placeholder="email@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-telefone">Telefone</Label>
              <Input
                id="edit-telefone"
                placeholder="(11) 99999-9999"
                value={formData.telefone}
                onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-ativo">Status</Label>
              <Select
                value={formData.ativo ? "true" : "false"}
                onValueChange={(value) => setFormData({ ...formData, ativo: value === "true" })}
              >
                <SelectTrigger className="bg-background z-50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover z-50">
                  <SelectItem value="true">Ativo</SelectItem>
                  <SelectItem value="false">Inativo</SelectItem>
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
    </div>
  );
}
