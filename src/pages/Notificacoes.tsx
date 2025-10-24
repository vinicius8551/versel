import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bell, Mail, MessageSquare, Send, RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";

interface NotificacaoMock {
  id: string;
  tipo: 'email' | 'whatsapp';
  destinatario: string;
  assunto: string;
  status: 'enviado' | 'falha' | 'entregue' | 'lido';
  messageId?: string;
  data: Date;
}

export default function Notificacoes() {
  const queryClient = useQueryClient();
  const [notificacoes, setNotificacoes] = useState<NotificacaoMock[]>([
    {
      id: '1',
      tipo: 'email',
      destinatario: 'ana.souza@example.com',
      assunto: 'Confirmação de Plantão',
      status: 'entregue',
      data: new Date('2025-01-15T10:30:00'),
    },
    {
      id: '2',
      tipo: 'whatsapp',
      destinatario: '11999990002',
      assunto: 'Solicitação de Substituição',
      status: 'enviado',
      data: new Date('2025-01-15T14:20:00'),
    },
    {
      id: '3',
      tipo: 'email',
      destinatario: 'carlos.lima@example.com',
      assunto: 'Substituição Aprovada',
      status: 'falha',
      data: new Date('2025-01-15T16:45:00'),
    },
  ]);

  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const [isWhatsAppDialogOpen, setIsWhatsAppDialogOpen] = useState(false);
  const [emailForm, setEmailForm] = useState({
    destinatario: '',
    assunto: '',
    mensagem: '',
  });
  const [whatsappForm, setWhatsappForm] = useState({
    telefone: '',
    mensagem: '',
  });

  const enviarEmailMutation = useMutation({
    mutationFn: async (data: typeof emailForm) => {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/enviar-email-confirmacao`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session?.access_token || 'mock-token'}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            escalaId: 0,
            profissionalId: 0,
            assunto: data.assunto,
            mensagem: data.mensagem,
            destinatario: data.destinatario
          })
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Erro ao enviar e-mail');
      }

      return await response.json();
    },
    onSuccess: (data) => {
      const novaNotificacao: NotificacaoMock = {
        id: Date.now().toString(),
        tipo: 'email',
        destinatario: emailForm.destinatario,
        assunto: emailForm.assunto,
        status: data.status,
        messageId: data.messageId,
        data: new Date(),
      };
      setNotificacoes([novaNotificacao, ...notificacoes]);
      setIsEmailDialogOpen(false);
      setEmailForm({ destinatario: '', assunto: '', mensagem: '' });
      toast({
        title: "E-mail enviado",
        description: `MessageId: ${data.messageId}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao enviar e-mail",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const enviarWhatsAppMutation = useMutation({
    mutationFn: async (data: typeof whatsappForm) => {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/notificar-whatsapp-substituicao`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session?.access_token || 'mock-token'}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            substituicaoId: 0,
            destinatarioTelefone: data.telefone,
            mensagem: data.mensagem
          })
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Erro ao enviar WhatsApp');
      }

      return await response.json();
    },
    onSuccess: (data) => {
      const novaNotificacao: NotificacaoMock = {
        id: Date.now().toString(),
        tipo: 'whatsapp',
        destinatario: whatsappForm.telefone,
        assunto: 'Mensagem WhatsApp',
        status: data.status,
        messageId: data.messageId,
        data: new Date(),
      };
      setNotificacoes([novaNotificacao, ...notificacoes]);
      setIsWhatsAppDialogOpen(false);
      setWhatsappForm({ telefone: '', mensagem: '' });
      toast({
        title: "WhatsApp enviado",
        description: `MessageId: ${data.messageId}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao enviar WhatsApp",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const consultarStatusMutation = useMutation({
    mutationFn: async (messageId: string) => {
      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/consultar-status-notificacao?messageId=${messageId}`,
        {
          headers: {
            'Authorization': `Bearer ${session?.access_token || 'mock-token'}`
          }
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Erro ao consultar status');
      }

      return await response.json();
    },
    onSuccess: (data, messageId) => {
      setNotificacoes(notificacoes.map(n => 
        n.messageId === messageId 
          ? { ...n, status: data.status }
          : n
      ));
      toast({
        title: "Status atualizado",
        description: `Status: ${data.status}`,
      });
    },
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "enviado":
        return <Badge className="bg-primary">Enviado</Badge>;
      case "entregue":
        return <Badge className="bg-success">Entregue</Badge>;
      case "lido":
        return <Badge className="bg-success">Lido</Badge>;
      case "falha":
        return <Badge variant="destructive">Falha</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getIcon = (tipo: string) => {
    switch (tipo) {
      case "email":
        return <Mail className="h-4 w-4" />;
      case "whatsapp":
        return <MessageSquare className="h-4 w-4" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            Notificações
          </h1>
          <p className="text-muted-foreground mt-2">
            Histórico e status de notificações enviadas
          </p>
        </div>
        <div className="flex gap-2">
          <Dialog open={isEmailDialogOpen} onOpenChange={setIsEmailDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-primary">
                <Mail className="h-4 w-4 mr-2" />
                Enviar E-mail
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card z-50">
              <DialogHeader>
                <DialogTitle>Enviar E-mail de Teste</DialogTitle>
                <DialogDescription>
                  Teste a API de envio de e-mails
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Destinatário</Label>
                  <Input
                    type="email"
                    placeholder="email@example.com"
                    value={emailForm.destinatario}
                    onChange={(e) => setEmailForm({ ...emailForm, destinatario: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Assunto</Label>
                  <Input
                    placeholder="Assunto do e-mail"
                    value={emailForm.assunto}
                    onChange={(e) => setEmailForm({ ...emailForm, assunto: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Mensagem</Label>
                  <Textarea
                    placeholder="Conteúdo da mensagem"
                    value={emailForm.mensagem}
                    onChange={(e) => setEmailForm({ ...emailForm, mensagem: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={() => enviarEmailMutation.mutate(emailForm)}
                  disabled={enviarEmailMutation.isPending}
                  className="bg-gradient-primary"
                >
                  <Send className="h-4 w-4 mr-2" />
                  Enviar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={isWhatsAppDialogOpen} onOpenChange={setIsWhatsAppDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="border-secondary text-secondary hover:bg-secondary hover:text-white">
                <MessageSquare className="h-4 w-4 mr-2" />
                Enviar WhatsApp
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card z-50">
              <DialogHeader>
                <DialogTitle>Enviar WhatsApp de Teste</DialogTitle>
                <DialogDescription>
                  Teste a API de envio de WhatsApp
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Telefone</Label>
                  <Input
                    placeholder="11999990001"
                    value={whatsappForm.telefone}
                    onChange={(e) => setWhatsappForm({ ...whatsappForm, telefone: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Mensagem</Label>
                  <Textarea
                    placeholder="Conteúdo da mensagem"
                    value={whatsappForm.mensagem}
                    onChange={(e) => setWhatsappForm({ ...whatsappForm, mensagem: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={() => enviarWhatsAppMutation.mutate(whatsappForm)}
                  disabled={enviarWhatsAppMutation.isPending}
                  className="bg-secondary"
                >
                  <Send className="h-4 w-4 mr-2" />
                  Enviar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="bg-card border-border/50 shadow-elegant">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            Histórico de Notificações
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {notificacoes.map((notif) => (
              <div
                key={notif.id}
                className="flex items-start justify-between p-4 rounded-lg border border-border bg-gradient-card hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-4 flex-1">
                  <div className={`p-2 rounded-lg ${
                    notif.tipo === 'email' 
                      ? 'bg-primary/10 text-primary' 
                      : 'bg-secondary/10 text-secondary'
                  }`}>
                    {getIcon(notif.tipo)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold">{notif.assunto}</h3>
                      <Badge variant="outline" className="text-xs capitalize">
                        {notif.tipo}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Para: {notif.destinatario}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {notif.data.toLocaleString('pt-BR')}
                    </p>
                    {notif.messageId && (
                      <p className="text-xs text-muted-foreground mt-1">
                        ID: {notif.messageId}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusBadge(notif.status)}
                  {notif.messageId && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => consultarStatusMutation.mutate(notif.messageId!)}
                      disabled={consultarStatusMutation.isPending}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-gradient-card border-border/50 shadow-elegant">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Enviadas
            </CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              {notificacoes.filter(n => n.status !== 'falha').length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Notificações com sucesso
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-card border-border/50 shadow-elegant">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Falhas
            </CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {notificacoes.filter(n => n.status === 'falha').length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Requerem atenção
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-card border-border/50 shadow-elegant">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Taxa de Sucesso
            </CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">
              {Math.round((notificacoes.filter(n => n.status !== 'falha').length / notificacoes.length) * 100)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Últimas 24 horas
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
