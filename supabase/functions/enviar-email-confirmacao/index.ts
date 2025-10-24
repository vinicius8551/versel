import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface EmailConfirmacaoRequest {
  escalaId: number;
  profissionalId: number;
  assunto: string;
  mensagem: string;
  destinatario: string;
}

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

    const body: EmailConfirmacaoRequest = await req.json();

    // Validar campos obrigatórios
    if (!body.escalaId || !body.profissionalId || !body.assunto || !body.mensagem || !body.destinatario) {
      return new Response(
        JSON.stringify({ 
          error: 'Validation Error', 
          message: 'Campos obrigatórios: escalaId, profissionalId, assunto, mensagem, destinatario' 
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(body.destinatario)) {
      return new Response(
        JSON.stringify({ error: 'Validation Error', message: 'Email inválido' }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Simular envio de e-mail
    console.log('📧 Enviando e-mail de confirmação:', {
      para: body.destinatario,
      assunto: body.assunto,
      mensagem: body.mensagem,
      escalaId: body.escalaId,
      profissionalId: body.profissionalId
    });

    // Simular sucesso/falha aleatória (90% sucesso)
    const sucesso = Math.random() > 0.1;
    const messageId = `msg_${Date.now()}_${Math.random().toString(36).substring(7)}`;

    if (!sucesso) {
      return new Response(
        JSON.stringify({ 
          messageId,
          status: 'falha',
          provider: 'mockEmail',
          error: 'Falha temporária no servidor de e-mail'
        }),
        { 
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    return new Response(
      JSON.stringify({
        messageId,
        status: 'enviado',
        provider: 'mockEmail',
        timestamp: new Date().toISOString(),
        destinatario: body.destinatario
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error: any) {
    console.error('Erro ao processar requisição:', error);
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
