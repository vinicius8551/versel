-- ===================================
-- Tabelas do TurnoFácil
-- ===================================

CREATE TABLE IF NOT EXISTS profissionais (
    id SERIAL PRIMARY KEY,
    nome TEXT NOT NULL,
    cargo TEXT NOT NULL,
    email TEXT NOT NULL,
    telefone TEXT,
    ativo BOOLEAN DEFAULT true
);

CREATE TABLE IF NOT EXISTS plantoes (
    id SERIAL PRIMARY KEY,
    data DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fim TIME NOT NULL,
    id_funcao INTEGER NOT NULL,
    id_local INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS escalas (
    id SERIAL PRIMARY KEY,
    id_plantao INTEGER NOT NULL REFERENCES plantoes(id),
    id_profissional INTEGER NOT NULL REFERENCES profissionais(id),
    status TEXT DEFAULT 'ativo',
    data_alocacao TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS substituicoes (
    id SERIAL PRIMARY KEY,
    id_escala_original INTEGER NOT NULL REFERENCES escalas(id),
    id_profissional_solicitante INTEGER NOT NULL REFERENCES profissionais(id),
    id_profissional_substituto INTEGER NOT NULL REFERENCES profissionais(id),
    data_solicitacao TIMESTAMP DEFAULT now(),
    status TEXT DEFAULT 'pendente'
);

CREATE TABLE IF NOT EXISTS auditoria (
    id SERIAL PRIMARY KEY,
    entidade TEXT NOT NULL,
    id_entidade INTEGER NOT NULL,
    acao TEXT NOT NULL,
    usuario TEXT NOT NULL,
    data_hora TIMESTAMP DEFAULT now()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_escalas_plantao ON escalas(id_plantao);
CREATE INDEX IF NOT EXISTS idx_escalas_profissional ON escalas(id_profissional);
CREATE INDEX IF NOT EXISTS idx_substituicoes_status ON substituicoes(status);
CREATE INDEX IF NOT EXISTS idx_auditoria_entidade ON auditoria(entidade);

-- Habilitar RLS
ALTER TABLE profissionais ENABLE ROW LEVEL SECURITY;
ALTER TABLE plantoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE escalas ENABLE ROW LEVEL SECURITY;
ALTER TABLE substituicoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE auditoria ENABLE ROW LEVEL SECURITY;

-- Políticas RLS (acesso público para MVP)
CREATE POLICY "Enable read access for all users" ON profissionais FOR SELECT USING (true);
CREATE POLICY "Enable all access for profissionais" ON profissionais FOR ALL USING (true);

CREATE POLICY "Enable read access for all users" ON plantoes FOR SELECT USING (true);
CREATE POLICY "Enable all access for plantoes" ON plantoes FOR ALL USING (true);

CREATE POLICY "Enable read access for all users" ON escalas FOR SELECT USING (true);
CREATE POLICY "Enable all access for escalas" ON escalas FOR ALL USING (true);

CREATE POLICY "Enable read access for all users" ON substituicoes FOR SELECT USING (true);
CREATE POLICY "Enable all access for substituicoes" ON substituicoes FOR ALL USING (true);

CREATE POLICY "Enable read access for all users" ON auditoria FOR SELECT USING (true);
CREATE POLICY "Enable all access for auditoria" ON auditoria FOR ALL USING (true);

-- Dados de semente (30 profissionais)
INSERT INTO profissionais (nome, cargo, email, telefone, ativo) VALUES
('Ana Souza', 'Enfermeira', 'ana.souza@example.com', '11999990001', true),
('Carlos Lima', 'Médico', 'carlos.lima@example.com', '11999990002', true),
('Beatriz Santos', 'Técnico de Enfermagem', 'beatriz.santos@example.com', '11999990003', true),
('Daniel Oliveira', 'Médico', 'daniel.oliveira@example.com', '11999990004', true),
('Fernanda Costa', 'Enfermeira', 'fernanda.costa@example.com', '11999990005', true),
('Gustavo Nunes', 'Médico', 'gustavo.nunes@example.com', '11999990006', true),
('Helena Duarte', 'Enfermeira', 'helena.duarte@example.com', '11999990007', true),
('Igor Martins', 'Técnico de Enfermagem', 'igor.martins@example.com', '11999990008', true),
('Juliana Rocha', 'Enfermeira', 'juliana.rocha@example.com', '11999990009', true),
('Kaique Barbosa', 'Médico', 'kaique.barbosa@example.com', '11999990010', true),
('Larissa Ribeiro', 'Enfermeira', 'larissa.ribeiro@example.com', '11999990011', true),
('Marcelo Vieira', 'Médico', 'marcelo.vieira@example.com', '11999990012', true),
('Natália Almeida', 'Técnico de Enfermagem', 'natalia.almeida@example.com', '11999990013', true),
('Otávio Ferreira', 'Enfermeira', 'otavio.ferreira@example.com', '11999990014', true),
('Paula Cardoso', 'Médico', 'paula.cardoso@example.com', '11999990015', true),
('Quintino Gomes', 'Enfermeira', 'quintino.gomes@example.com', '11999990016', true),
('Rafaela Campos', 'Técnico de Enfermagem', 'rafaela.campos@example.com', '11999990017', true),
('Sérgio Azevedo', 'Médico', 'sergio.azevedo@example.com', '11999990018', true),
('Tatiana Mendes', 'Enfermeira', 'tatiana.mendes@example.com', '11999990019', true),
('Ulisses Pires', 'Médico', 'ulisses.pires@example.com', '11999990020', true),
('Vanessa Lopes', 'Técnico de Enfermagem', 'vanessa.lopes@example.com', '11999990021', true),
('Wagner Barros', 'Enfermeira', 'wagner.barros@example.com', '11999990022', true),
('Xuxa Teixeira', 'Médico', 'xuxa.teixeira@example.com', '11999990023', true),
('Yara Rezende', 'Enfermeira', 'yara.rezende@example.com', '11999990024', true),
('Zélia Correia', 'Técnico de Enfermagem', 'zelia.correia@example.com', '11999990025', true),
('André Monteiro', 'Médico', 'andre.monteiro@example.com', '11999990026', true),
('Bruna Silva', 'Enfermeira', 'bruna.silva@example.com', '11999990027', true),
('Caio Rodrigues', 'Médico', 'caio.rodrigues@example.com', '11999990028', true),
('Diana Freitas', 'Técnico de Enfermagem', 'diana.freitas@example.com', '11999990029', true),
('Eduardo Sousa', 'Médico', 'eduardo.sousa@example.com', '11999990030', true)
ON CONFLICT DO NOTHING;

-- Dados de plantões (50 registros)
INSERT INTO plantoes (data, hora_inicio, hora_fim, id_funcao, id_local) VALUES
('2025-01-15', '08:00', '14:00', 1, 1),
('2025-01-15', '14:00', '20:00', 1, 1),
('2025-01-15', '20:00', '08:00', 1, 1),
('2025-01-16', '08:00', '14:00', 2, 2),
('2025-01-16', '14:00', '20:00', 2, 2),
('2025-01-16', '20:00', '08:00', 2, 2),
('2025-01-17', '08:00', '14:00', 3, 3),
('2025-01-17', '14:00', '20:00', 3, 3),
('2025-01-17', '20:00', '08:00', 3, 3),
('2025-01-18', '08:00', '14:00', 1, 1),
('2025-01-18', '14:00', '20:00', 1, 1),
('2025-01-18', '20:00', '08:00', 1, 1),
('2025-01-19', '08:00', '14:00', 2, 2),
('2025-01-19', '14:00', '20:00', 2, 2),
('2025-01-19', '20:00', '08:00', 2, 2),
('2025-01-20', '08:00', '14:00', 3, 3),
('2025-01-20', '14:00', '20:00', 3, 3),
('2025-01-20', '20:00', '08:00', 3, 3),
('2025-01-21', '08:00', '14:00', 1, 1),
('2025-01-21', '14:00', '20:00', 1, 1),
('2025-01-21', '20:00', '08:00', 1, 1),
('2025-01-22', '08:00', '14:00', 2, 2),
('2025-01-22', '14:00', '20:00', 2, 2),
('2025-01-22', '20:00', '08:00', 2, 2),
('2025-01-23', '08:00', '14:00', 3, 3),
('2025-01-23', '14:00', '20:00', 3, 3),
('2025-01-23', '20:00', '08:00', 3, 3),
('2025-01-24', '08:00', '14:00', 1, 1),
('2025-01-24', '14:00', '20:00', 1, 1),
('2025-01-24', '20:00', '08:00', 1, 1),
('2025-01-25', '08:00', '14:00', 2, 2),
('2025-01-25', '14:00', '20:00', 2, 2),
('2025-01-25', '20:00', '08:00', 2, 2),
('2025-01-26', '08:00', '14:00', 3, 3),
('2025-01-26', '14:00', '20:00', 3, 3),
('2025-01-26', '20:00', '08:00', 3, 3),
('2025-01-27', '08:00', '14:00', 1, 1),
('2025-01-27', '14:00', '20:00', 1, 1),
('2025-01-27', '20:00', '08:00', 1, 1),
('2025-01-28', '08:00', '14:00', 2, 2),
('2025-01-28', '14:00', '20:00', 2, 2),
('2025-01-28', '20:00', '08:00', 2, 2),
('2025-01-29', '08:00', '14:00', 3, 3),
('2025-01-29', '14:00', '20:00', 3, 3),
('2025-01-29', '20:00', '08:00', 3, 3),
('2025-01-30', '08:00', '14:00', 1, 1),
('2025-01-30', '14:00', '20:00', 1, 1),
('2025-01-30', '20:00', '08:00', 1, 1),
('2025-01-31', '08:00', '14:00', 2, 2),
('2025-01-31', '14:00', '20:00', 2, 2)
ON CONFLICT DO NOTHING;

-- Dados de escalas (30 registros)
INSERT INTO escalas (id_plantao, id_profissional, status) VALUES
(1, 1, 'ativo'),
(2, 2, 'ativo'),
(3, 3, 'ativo'),
(4, 4, 'ativo'),
(5, 5, 'ativo'),
(6, 6, 'ativo'),
(7, 7, 'ativo'),
(8, 8, 'ativo'),
(9, 9, 'ativo'),
(10, 10, 'ativo'),
(11, 11, 'ativo'),
(12, 12, 'ativo'),
(13, 13, 'ativo'),
(14, 14, 'ativo'),
(15, 15, 'ativo'),
(16, 16, 'ativo'),
(17, 17, 'ativo'),
(18, 18, 'ativo'),
(19, 19, 'ativo'),
(20, 20, 'ativo'),
(21, 21, 'ativo'),
(22, 22, 'ativo'),
(23, 23, 'ativo'),
(24, 24, 'ativo'),
(25, 25, 'ativo'),
(26, 26, 'ativo'),
(27, 27, 'ativo'),
(28, 28, 'ativo'),
(29, 29, 'ativo'),
(30, 30, 'ativo')
ON CONFLICT DO NOTHING;

-- Dados de substituições (10 registros)
INSERT INTO substituicoes (id_escala_original, id_profissional_solicitante, id_profissional_substituto, status) VALUES
(1, 1, 5, 'pendente'),
(2, 2, 6, 'aprovado'),
(3, 3, 7, 'pendente'),
(4, 4, 8, 'negado'),
(5, 5, 9, 'pendente'),
(6, 6, 10, 'aprovado'),
(7, 7, 11, 'pendente'),
(8, 8, 12, 'aprovado'),
(9, 9, 13, 'pendente'),
(10, 10, 14, 'negado')
ON CONFLICT DO NOTHING;

-- Dados de auditoria (20 registros)
INSERT INTO auditoria (entidade, id_entidade, acao, usuario) VALUES
('escala', 1, 'criar', 'admin'),
('escala', 2, 'criar', 'admin'),
('escala', 3, 'criar', 'admin'),
('substituicao', 1, 'solicitar', 'profissional_1'),
('substituicao', 2, 'aprovar', 'supervisor'),
('substituicao', 3, 'solicitar', 'profissional_3'),
('substituicao', 4, 'negar', 'supervisor'),
('escala', 4, 'editar', 'admin'),
('escala', 5, 'editar', 'admin'),
('substituicao', 5, 'solicitar', 'profissional_5'),
('substituicao', 6, 'aprovar', 'supervisor'),
('escala', 6, 'cancelar', 'admin'),
('substituicao', 7, 'solicitar', 'profissional_7'),
('substituicao', 8, 'aprovar', 'supervisor'),
('escala', 7, 'criar', 'admin'),
('escala', 8, 'criar', 'admin'),
('substituicao', 9, 'solicitar', 'profissional_9'),
('substituicao', 10, 'negar', 'supervisor'),
('escala', 9, 'editar', 'admin'),
('escala', 10, 'editar', 'admin')
ON CONFLICT DO NOTHING;