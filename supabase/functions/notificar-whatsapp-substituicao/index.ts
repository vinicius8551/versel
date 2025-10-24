import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WhatsAppSubstituicaoRequest {
  substituicaoId: number;
  destinatarioTelefone: string;
  mensagem: string;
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

    const body: WhatsAppSubstituicaoRequest = await req.json();

    // Validar campos obrigatórios
    if (!body.substituicaoId || !body.destinatarioTelefone || !body.mensagem) {
      return new Response(
        JSON.stringify({ 
          error: 'Validation Error', 
          message: 'Campos obrigatórios: substituicaoId, destinatarioTelefone, mensagem' 
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Validar formato de telefone (brasileiro)
    const telefoneRegex = /^[0-9]{10,11}$/;
    const telefoneLimpo = body.destinatarioTelefone.replace(/\D/g, '');
    if (!telefoneRegex.test(telefoneLimpo)) {
      return new Response(
        JSON.stringify({ 
          error: 'Validation Error', 
          message: 'Telefone inválido. Use formato: 11999999999' 
        }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Simular envio de WhatsApp
    console.log('💬 Enviando mensagem WhatsApp:', {
      para: body.destinatarioTelefone,
      mensagem: body.mensagem,
      substituicaoId: body.substituicaoId
    });

    // Simular sucesso/falha aleatória (90% sucesso)
    const sucesso = Math.random() > 0.1;
    const messageId = `whats_${Date.now()}_${Math.random().toString(36).substring(7)}`;

    if (!sucesso) {
      return new Response(
        JSON.stringify({ 
          messageId,
          status: 'falha',
          provider: 'mockWhats',
          error: 'Falha temporária na API do WhatsApp'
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
        provider: 'mockWhats',
        timestamp: new Date().toISOString(),
        destinatario: body.destinatarioTelefone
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
