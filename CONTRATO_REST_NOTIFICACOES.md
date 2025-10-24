# Contrato REST - Integração de Notificações

## Visão Geral

APIs mock para integração com serviços de e-mail e WhatsApp no sistema TurnoFácil. Todas as requisições exigem autenticação via Bearer token.

---

## 1. Enviar E-mail de Confirmação de Plantão

**Endpoint:** `POST /api/notificacoes/email/confirmacao`  
**Função:** `enviar-email-confirmacao`

### Headers
```
Authorization: Bearer <token>
Content-Type: application/json
```

### Request Body
```json
{
  "escalaId": 123,
  "profissionalId": 45,
  "assunto": "Confirmação de Plantão - 15/01/2025",
  "mensagem": "Seu plantão foi confirmado para o dia 15/01/2025 das 08:00 às 14:00.",
  "destinatario": "profissional@hospital.com"
}
```

### Response (Sucesso - 200)
```json
{
  "messageId": "msg_1234567890_abc123",
  "status": "enviado",
  "provider": "mockEmail",
  "timestamp": "2025-10-16T14:30:00.000Z",
  "destinatario": "profissional@hospital.com"
}
```

### Response (Falha - 500)
```json
{
  "messageId": "msg_1234567890_abc123",
  "status": "falha",
  "provider": "mockEmail",
  "error": "Falha temporária no servidor de e-mail"
}
```

### Erros Possíveis
- **400** - Campos obrigatórios faltando ou email inválido
- **401** - Token de autenticação inválido
- **500** - Erro interno do servidor

---

## 2. Notificar Substituição via WhatsApp

**Endpoint:** `POST /api/notificacoes/whatsapp/substituicao`  
**Função:** `notificar-whatsapp-substituicao`

### Headers
```
Authorization: Bearer <token>
Content-Type: application/json
```

### Request Body
```json
{
  "substituicaoId": 78,
  "destinatarioTelefone": "11999990001",
  "mensagem": "Você foi selecionado como substituto para o plantão do dia 15/01/2025. Por favor, confirme sua disponibilidade."
}
```

### Response (Sucesso - 200)
```json
{
  "messageId": "whats_1234567890_xyz789",
  "status": "enviado",
  "provider": "mockWhats",
  "timestamp": "2025-10-16T14:35:00.000Z",
  "destinatario": "11999990001"
}
```

### Response (Falha - 500)
```json
{
  "messageId": "whats_1234567890_xyz789",
  "status": "falha",
  "provider": "mockWhats",
  "error": "Falha temporária na API do WhatsApp"
}
```

### Erros Possíveis
- **400** - Campos obrigatórios faltando ou telefone inválido
- **401** - Token de autenticação inválido
- **500** - Erro interno do servidor

**Validação de Telefone:**
- Formato aceito: 10 ou 11 dígitos numéricos
- Exemplo válido: `11999990001`
- Caracteres especiais são removidos automaticamente

---

## 3. Consultar Status de Entrega

**Endpoint:** `GET /api/notificacoes/status?messageId=<id>`  
**Função:** `consultar-status-notificacao`

### Headers
```
Authorization: Bearer <token>
```

### Query Parameters
- `messageId` (obrigatório): ID da mensagem retornado ao enviar

### Response (Sucesso - 200)
```json
{
  "messageId": "msg_1234567890_abc123",
  "canal": "email",
  "status": "entregue",
  "tentativa": 1,
  "recebidoEm": "2025-10-16T14:31:00.000Z",
  "criadoEm": "2025-10-16T14:30:00.000Z",
  "consultadoEm": "2025-10-16T14:40:00.000Z"
}
```

### Status Possíveis
- `enviado` - Mensagem foi enviada
- `entregue` - Mensagem foi entregue ao destinatário
- `lido` - Mensagem foi lida (apenas WhatsApp)
- `falha` - Falha no envio

### Canais
- `email` - Notificação por e-mail
- `whatsapp` - Notificação por WhatsApp

### Erros Possíveis
- **400** - Parâmetro messageId faltando
- **401** - Token de autenticação inválido
- **404** - Mensagem não encontrada
- **500** - Erro interno do servidor

---

## Exemplos de Uso

### TypeScript/JavaScript (Fetch API)

```typescript
// 1. Enviar e-mail
const enviarEmail = async () => {
  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/enviar-email-confirmacao`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        escalaId: 123,
        profissionalId: 45,
        assunto: 'Confirmação de Plantão',
        mensagem: 'Seu plantão foi confirmado.',
        destinatario: 'email@example.com'
      })
    }
  );
  
  const data = await response.json();
  console.log('MessageId:', data.messageId);
  return data;
};

// 2. Enviar WhatsApp
const enviarWhatsApp = async () => {
  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/notificar-whatsapp-substituicao`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        substituicaoId: 78,
        destinatarioTelefone: '11999990001',
        mensagem: 'Você foi selecionado como substituto.'
      })
    }
  );
  
  return await response.json();
};

// 3. Consultar status
const consultarStatus = async (messageId: string) => {
  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/consultar-status-notificacao?messageId=${messageId}`,
    {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }
  );
  
  return await response.json();
};
```

---

## Observações Importantes

1. **Autenticação**: Todas as requisições exigem header `Authorization: Bearer <token>`

2. **Rate Limiting**: As APIs mock não implementam rate limiting, mas em produção seria recomendado

3. **Retry Logic**: Implementar retry automático para falhas temporárias (status 500)

4. **Logging**: Todas as requisições são logadas para auditoria

5. **Simulação**: 
   - Taxa de sucesso: ~90%
   - Status de entrega simulado baseado no tempo decorrido
   - messageId único gerado para cada envio

6. **Validações**:
   - E-mail: Regex padrão para validação
   - Telefone: 10-11 dígitos numéricos
   - Campos obrigatórios validados antes do processamento

---

## URLs das Edge Functions

Substituir `<PROJECT_REF>` pela referência do projeto Supabase:

```
POST   https://<PROJECT_REF>.supabase.co/functions/v1/enviar-email-confirmacao
POST   https://<PROJECT_REF>.supabase.co/functions/v1/notificar-whatsapp-substituicao
GET    https://<PROJECT_REF>.supabase.co/functions/v1/consultar-status-notificacao
```

Para o projeto TurnoFácil:
```
POST   https://tunyohsknscabgwtetoy.supabase.co/functions/v1/enviar-email-confirmacao
POST   https://tunyohsknscabgwtetoy.supabase.co/functions/v1/notificar-whatsapp-substituicao
GET    https://tunyohsknscabgwtetoy.supabase.co/functions/v1/consultar-status-notificacao
```
