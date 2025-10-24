import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Mock database de mensagens
const mockDatabase = new Map<string, {
  messageId: string;
  canal: 'email' | 'whatsapp';
  status: 'enviado' | 'falha' | 'entregue' | 'lido';
  tentativa: number;
  recebidoEm?: string;
  criadoEm: string;
}>();

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validar autenticação (mock)
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized', message: 'Token de autenticação inválido' }),
        { 
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const url = new URL(req.url);
    const messageId = url.searchParams.get('messageId');

    if (!messageId) {
      return new Response(
        JSON.stringify({ 
          error: 'Validation Error', 
          message: 'Parâmetro obrigatório: messageId' 
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Buscar no mock database ou criar entrada fictícia
    let mensagem = mockDatabase.get(messageId);
    
    if (!mensagem) {
      // Criar entrada fictícia baseada no messageId
      const isEmail = messageId.startsWith('msg_');
      const isWhatsApp = messageId.startsWith('whats_');
      
      if (!isEmail && !isWhatsApp) {
        return new Response(
          JSON.stringify({ 
            error: 'Not Found', 
            message: 'Mensagem não encontrada' 
          }),
          { 
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );
      }

      // Simular status baseado em timestamp
      const timestamp = parseInt(messageId.split('_')[1] || '0');
      const idade = Date.now() - timestamp;
      
      let status: 'enviado' | 'falha' | 'entregue' | 'lido' = 'enviado';
      let recebidoEm: string | undefined;
      
      if (idade > 300000) { // Mais de 5 minutos
        status = Math.random() > 0.1 ? 'entregue' : 'falha';
        if (status === 'entregue' && Math.random() > 0.5) {
          status = 'lido';
        }
        recebidoEm = new Date(timestamp + 60000).toISOString();
      } else if (idade > 60000) { // Mais de 1 minuto
        status = Math.random() > 0.2 ? 'entregue' : 'enviado';
        if (status === 'entregue') {
          recebidoEm = new Date(timestamp + 30000).toISOString();
        }
      }

      mensagem = {
        messageId,
        canal: isEmail ? 'email' : 'whatsapp',
        status,
        tentativa: 1,
        recebidoEm,
        criadoEm: new Date(timestamp).toISOString()
      };

      mockDatabase.set(messageId, mensagem);
    }

    return new Response(
      JSON.stringify({
        messageId: mensagem.messageId,
        canal: mensagem.canal,
        status: mensagem.status,
        tentativa: mensagem.tentativa,
        recebidoEm: mensagem.recebidoEm,
        criadoEm: mensagem.criadoEm,
        consultadoEm: new Date().toISOString()
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error: any) {
    console.error('Erro ao consultar status:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal Server Error',
        message: error.message || 'Erro interno do servidor'
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
