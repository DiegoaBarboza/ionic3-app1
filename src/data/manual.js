/**
 * Conteúdo do Manual de Operações do Zentro Projects.
 *
 * Fonte única: a tela Ajuda do app (/ajuda) e o manual em PDF
 * (manual/gerar.js) leem daqui. Mudou uma tela ou campo? Atualize aqui no
 * mesmo commit e rode `npm run manual` para refazer prints e PDF.
 *
 * A ordem de SECOES é a ordem cronológica de uso: instalar → cadastrar →
 * criar o projeto → planejar → trabalhar no dia a dia → testar → cobrar →
 * acompanhar → encerrar.
 *
 * Cada seção:
 *   id      — âncora (/ajuda#horas) e referência do botão "Ajuda desta tela"
 *   parte   — id da parte em PARTES
 *   titulo  — nome do capítulo
 *   para    — 'todos' | 'servico' | 'maquina'
 *   resumo  — o que a tela faz e quando usar
 *   passos  — passo a passo da tarefa principal (opcional)
 *   campos  — [nome do campo, explicação] (opcional)
 *   dicas   — observações importantes (opcional)
 *   prints  — [{ img, legenda }] prints de manual/prints/<img>.jpg (só no PDF)
 */

export const PRODUTO = {
  nome: 'Zentro Projects',
  documento: 'Manual de Operações',
  subtitulo: 'Gestão de projetos de automação e robótica — do orçamento ao recebimento',
  versao: '1.0',
  data: 'Dezembro de 2026',
  endereco: 'ionic3-app1.vercel.app'
};

export const PARTES = [
  { id: 'comecando', titulo: 'Começando', descricao: 'O que é o Zentro, como acessar, instalar no celular e se orientar na tela inicial.' },
  { id: 'cadastros', titulo: 'Cadastros iniciais', descricao: 'O que cadastrar antes do primeiro lançamento: fornecedores, equipe e o projeto.' },
  { id: 'planejamento', titulo: 'Planejamento do projeto', descricao: 'Escopo, pedido e cronograma do serviço; etapas, peças e encomendas da máquina.' },
  { id: 'dia-a-dia', titulo: 'Dia a dia em campo', descricao: 'Registrar horas, deslocamento, gastos, recebimentos e arquivos — com ou sem internet.' },
  { id: 'testes', titulo: 'Testes de aceitação', descricao: 'Checklists FAT e SAT e geração da ata para construção de máquinas.' },
  { id: 'cobranca', titulo: 'Aprovação e cobrança', descricao: 'Aprovação das horas pelo cliente, relatórios para envio e controle de faturas.' },
  { id: 'acompanhamento', titulo: 'Acompanhamento e controle', descricao: 'Indicadores do projeto, relatórios gerenciais, alertas diários e histórico de alterações.' },
  { id: 'encerramento', titulo: 'Encerramento', descricao: 'Relatório final, conclusão do projeto e cópias de segurança.' }
];

export const SECOES = [
  // ───────────── Parte 1 — Começando ─────────────
  {
    id: 'visao-geral',
    parte: 'comecando',
    titulo: 'Conhecendo o Zentro',
    para: 'todos',
    resumo:
      'O Zentro Projects reúne num só lugar tudo o que acontece num projeto de automação: horas trabalhadas, deslocamento, gastos, recebimentos, faturas, cronograma, compras e testes de aceitação. Funciona no celular, em campo, e no computador, no escritório.',
    campos: [
      ['Serviço em campo', 'Projeto cobrado por hora (integração, start-up, assistência, retrofit). O valor a receber vem das horas lançadas × valor da hora.'],
      ['Construção de máquina', 'Projeto com preço fechado (máquina, célula robotizada, dispositivo). Tem 12 etapas de construção, lista de peças, encomendas e checklists FAT/SAT.'],
      ['Celular', 'Feito para o campo: cronômetro de jornada, foto da nota fiscal, funciona sem internet.'],
      ['Computador', 'Visão completa: cronograma, lista de peças, relatórios e exportações.']
    ],
    passos: [
      'Instale o app no celular e ative os alertas (capítulo 2).',
      'Cadastre fornecedores e equipe, se for construir máquinas (capítulo 4).',
      'Crie o projeto com os valores combinados com o cliente (capítulo 5).',
      'Planeje: escopo e datas do serviço, ou etapas, peças e encomendas da máquina (Parte 3).',
      'No dia a dia, registre jornadas, gastos e recebimentos (Parte 4).',
      'Peça a aprovação das horas ao cliente, emita o relatório e controle as faturas (Parte 6).',
      'Acompanhe os indicadores e os alertas (Parte 7) e encerre o projeto (Parte 8).'
    ],
    dicas: ['Dentro do app, o menu ⋮ da tela inicial → "Ajuda e manual" abre este conteúdo com busca, mesmo sem internet.']
  },
  {
    id: 'primeiros-passos',
    parte: 'comecando',
    titulo: 'Acesso e instalação no celular',
    para: 'todos',
    resumo:
      'O Zentro abre no navegador, mas fica melhor instalado como aplicativo: abre em tela cheia, funciona sem internet e recebe alertas.',
    passos: [
      'Abra o endereço do Zentro no celular e entre com seu e-mail e senha.',
      'Android (Chrome): toque nos três pontinhos ⋮ e depois em "Instalar app" ou "Adicionar à tela inicial".',
      'iPhone (Safari): toque no botão Compartilhar (quadrado com seta) e depois em "Adicionar à Tela de Início".',
      'A partir de agora, abra o Zentro pelo ícone na tela do celular, não mais pelo navegador.',
      'Na tela inicial, toque no sino 🔔 no topo para ativar os alertas neste aparelho.'
    ],
    campos: [
      ['E-mail', 'O e-mail da sua conta no Zentro.'],
      ['Senha', 'A senha da conta. O acesso fica guardado no aparelho; só pede de novo se você tocar em Sair ou se a sessão expirar.'],
      ['Manual e dúvidas', 'Link abaixo do botão Entrar. Abre a ajuda mesmo sem estar logado.']
    ],
    dicas: [
      'O sino riscado 🔕 significa alertas desligados neste aparelho. Cada aparelho (celular, computador) liga o seu.',
      'Tema: o padrão é o Escuro, com cores fixas. Menu ⋮ → "Tema" alterna entre Automático (segue o celular), Claro e Escuro.'
    ],
    prints: [{ img: 'login', legenda: 'Tela de acesso.' }]
  },
  {
    id: 'inicio',
    parte: 'comecando',
    titulo: 'Tela inicial',
    para: 'todos',
    resumo:
      'É a primeira tela depois do acesso. Mostra o que precisa de atenção hoje, os totais de todos os projetos e a lista de projetos.',
    campos: [
      ['Frase do dia', 'O cartão do topo avisa o mais urgente: faturas atrasadas, contrato de horas estourado ou perto do limite, valores a receber — ou "Tudo em dia".'],
      ['Indicadores', 'A receber, faturas atrasadas, recebido no mês e horas no mês, somando todos os projetos em andamento.'],
      ['Filtro de situação', 'Em andamento, Concluídos, Arquivados ou Todos. Por padrão mostra os em andamento.'],
      ['Busca', 'Procura pelo nome do projeto, cliente ou local.'],
      ['Tipo', 'Todos os tipos, só Serviço ou só Construção de máquina.'],
      ['Cartão do projeto', 'Cliente, local, consumo de horas, recebido e a receber. Toque para abrir o projeto.'],
      ['Menu ⋮', 'Fornecedores e equipe, Restaurar projeto de backup, Ajuda e manual, Tema e Sair.']
    ],
    prints: [
      { img: 'inicio', legenda: 'Resumo do dia e indicadores.' },
      { img: 'inicio-lista', legenda: 'Lista de projetos com filtros.' },
      { img: 'inicio-menu', legenda: 'Menu ⋮.' }
    ]
  },

  // ───────────── Parte 2 — Cadastros iniciais ─────────────
  {
    id: 'cadastros',
    parte: 'cadastros',
    titulo: 'Fornecedores e equipe',
    para: 'maquina',
    resumo:
      'Faça este cadastro uma única vez, antes do primeiro projeto de máquina: ele é reaproveitado em todos os projetos. Fornecedores aparecem nas peças e encomendas; as pessoas da equipe, como responsáveis pelas etapas.',
    passos: [
      'Na tela inicial, toque no menu ⋮ → "Fornecedores e equipe".',
      'Em "Novo fornecedor", preencha o nome e os demais campos e toque em "Adicionar".',
      'Repita em "Nova pessoa da equipe" para cada pessoa.',
      'Para corrigir, toque em Editar no item da lista; para remover, Excluir.'
    ],
    campos: [
      ['Nome *', 'Obrigatório. Razão social ou nome fantasia do fornecedor; nome da pessoa.'],
      ['Especialidade (fornecedor)', 'Ex.: Usinagem CNC, Componentes elétricos, Robôs e controladores.'],
      ['Especialidade / função (pessoa)', 'Ex.: Programador CLP, Projetista mecânico, Montador.'],
      ['Contato', 'Telefone, e-mail ou WhatsApp.'],
      ['Observações', 'Prazo médio, condições comerciais, avaliação.']
    ],
    dicas: ['Esqueceu de cadastrar um fornecedor? Dá para incluir na hora, direto na tela de encomendas ("Fornecedor não está na lista?").'],
    prints: [{ img: 'cadastros', legenda: 'Cadastro de fornecedores e equipe.', largo: true }]
  },
  {
    id: 'novo-projeto',
    parte: 'cadastros',
    titulo: 'Criar um projeto',
    para: 'todos',
    resumo:
      'Crie o projeto assim que o cliente fechar (ou ainda no orçamento). Os valores informados aqui são a base de todos os cálculos de "a receber" e de consumo de horas.',
    passos: [
      'Na tela inicial, toque em "Novo projeto" (ao lado de "Seus projetos").',
      'Escolha o tipo: Serviço em campo ou Construção de máquina.',
      'Preencha o nome do projeto (obrigatório) e os dados do cliente.',
      'Preencha os valores: valor da hora e horas vendidas (serviço) ou valor fixo (máquina).',
      'Toque em "Criar projeto". O projeto abre direto na aba Resumo.'
    ],
    campos: [
      ['Nome do projeto *', 'Como você reconhece o projeto (ex.: "Célula de solda MIG – Linha 3").'],
      ['Cliente', 'Empresa cliente. Aparece nos relatórios.'],
      ['Local', 'Cidade/planta onde o trabalho acontece. Aparece nos relatórios e na ata FAT/SAT.'],
      ['Contato do cliente', 'Nome e telefone ou e-mail de quem responde pelo cliente.'],
      ['Valor da hora (R$) — serviço', 'Quanto é cobrado por hora. Digite "150" para R$ 150,00 ou "150,50" para R$ 150,50.'],
      ['Total de horas vendidas — serviço', 'Horas fechadas com o cliente. Serve para acompanhar o consumo do contrato.'],
      ['Controle de horas — serviço', '"Estimativa": orçamento, sem trava. "Contratado": teto; o app avisa ao chegar a 80% e ao passar de 100%.'],
      ['Valor fixo do projeto (R$) — máquina', 'Preço fechado da máquina. Base do "a receber" e da margem prevista.']
    ],
    dicas: ['Tudo pode ser alterado depois na aba Resumo, em "Dados do projeto".'],
    prints: [
      { img: 'novo-servico', legenda: 'Novo projeto de serviço.' },
      { img: 'novo-maquina', legenda: 'Novo projeto de máquina.' }
    ]
  },
  {
    id: 'navegacao',
    parte: 'cadastros',
    titulo: 'Dentro do projeto: abas e menu',
    para: 'todos',
    resumo:
      'Cada projeto tem suas abas. No celular, as principais ficam na barra inferior e as demais em "Mais". No computador, tudo fica na barra lateral esquerda.',
    campos: [
      ['Abas de serviço', 'Resumo, Projeto, Horas, Lançamentos, Faturas, Relatórios, Anexos e Histórico.'],
      ['Abas de máquina', 'Resumo, Construção, FAT/SAT, Horas, Lançamentos, Faturas, Relatórios, Anexos e Histórico.'],
      ['Backup do projeto', 'Baixa um arquivo com todos os dados do projeto (capítulo 26).'],
      ['Restaurar backup', 'Substitui os dados do projeto pelos de um arquivo de backup.'],
      ['Excluir projeto', 'Apaga o projeto e tudo dele, para sempre. Pede para digitar o nome do projeto.'],
      ['Ajuda desta tela', 'Abre o manual direto na explicação da aba em que você está.'],
      ['Sair da conta', 'Desconecta deste aparelho. Se houver lançamentos ainda não enviados, o app avisa antes.']
    ],
    prints: [
      { img: 'mais-sheet', legenda: 'Menu "Mais" no celular.' },
      { img: 'resumo-servico', legenda: 'No computador, as abas ficam na barra lateral.', largo: true }
    ]
  },

  // ───────────── Parte 3 — Planejamento ─────────────
  {
    id: 'projeto-servico',
    parte: 'planejamento',
    titulo: 'Escopo, pedido e cronograma do serviço',
    para: 'servico',
    resumo:
      'Na aba Projeto fica o ciclo de vida do serviço. A "Fase atual", no topo, é calculada sozinha pelo que já foi preenchido: Descoberta & Escopo → Pedido → Cronograma → Execução → Finalização.',
    passos: [
      'Abra o projeto e toque na aba Projeto.',
      'Em "1. Descoberta & Escopo", registre o que o cliente pediu.',
      'Quando o cliente fechar, preencha a "Data do pedido".',
      'Combine as datas e preencha "Início agendado" e "Término previsto".',
      'Os campos salvam sozinhos enquanto você digita.'
    ],
    campos: [
      ['Escopo solicitado pelo cliente', 'O que o cliente pediu, com as palavras dele. Vai para o relatório de atividades.'],
      ['Data do pedido', 'Quando o cliente fechou (pedido de compra).'],
      ['Início agendado / Término previsto', 'Datas combinadas. Se o término passar sem finalização, o serviço entra no alerta diário.']
    ],
    dicas: ['"salvando…" indica gravação em andamento. Se aparecer "erro ao salvar", confira a internet e digite de novo.'],
    prints: [{ img: 'projeto-servico', legenda: 'Aba Projeto: fases do serviço.' }]
  },
  {
    id: 'construcao',
    parte: 'planejamento',
    titulo: 'Etapas e cronograma da máquina',
    para: 'maquina',
    resumo:
      'Todo projeto de máquina nasce com 12 etapas: Levantamento & Escopo, Projeto Mecânico, Projeto Elétrico/Automação, Compras & Usinagem Externa, Montagem Mecânica, Montagem Elétrica, Programação, Testes Internos/FAT, Expedição & Instalação, Comissionamento/SAT, Treinamento & Documentação e Encerramento.',
    passos: [
      'Abra a aba Construção.',
      'Na primeira etapa, preencha o "Início previsto (âncora do cronograma)".',
      'Em cada etapa, informe a "Duração estimada (dias)". As datas previstas das demais etapas se calculam sozinhas.',
      'Informe as "Horas orçadas para esta área" e escolha os responsáveis.',
      'Conforme o trabalho anda, atualize o Status e preencha Início real e Fim real.'
    ],
    campos: [
      ['Status (PDCA)', 'Não iniciada, Plan — Planejar, Do — Executar, Check — Verificar, Act — Ajustar, Concluída ou Bloqueada.'],
      ['Início previsto / Fim previsto', 'Calculados a partir da âncora e das durações. Se um fim real atrasar, as etapas seguintes deslocam.'],
      ['Duração estimada (dias)', 'Quantos dias corridos a etapa deve levar.'],
      ['Início real / Fim real', 'Quando a etapa realmente começou e terminou.'],
      ['Horas orçadas para esta área', 'Horas previstas. A barra mostra as horas apontadas (jornadas lançadas com esta Área) e fica vermelha se estourar.'],
      ['Responsáveis', 'Pessoas da equipe (cadastradas em Fornecedores e equipe).'],
      ['Cronograma visual', 'Barras com o previsto e o realizado de cada etapa; a linha vermelha é hoje.'],
      ['⚠️ Atenção', 'Lista etapas que passaram do fim previsto sem concluir e encomendas atrasadas.']
    ],
    prints: [
      { img: 'construcao', legenda: 'Indicadores, avisos e cronograma visual.', largo: true },
      { img: 'etapa', legenda: 'Cartão de uma etapa.' }
    ]
  },
  {
    id: 'pecas',
    parte: 'planejamento',
    titulo: 'Lista de peças (BOM)',
    para: 'maquina',
    resumo:
      'Na aba Construção, logo abaixo das etapas. Liste tudo o que a máquina precisa, com preço: a soma vira o "custo previsto" e a margem prevista na aba Resumo.',
    passos: [
      'Preencha Item, Quantidade, Unidade e Preço unitário.',
      'Escolha o Status (A comprar, Em estoque ou Comprado) e o Fornecedor.',
      'Se a peça já foi pedida, vincule a encomenda.',
      'Toque em "Adicionar peça". Para alterar, use Editar na tabela.'
    ],
    campos: [
      ['Item', 'Nome da peça ou material.'],
      ['Quantidade / Unidade', 'Ex.: 4 un, 2,5 m, 12 kg.'],
      ['Status', 'A comprar (vermelho), Em estoque ou Comprado.'],
      ['Encomenda vinculada', 'Em qual encomenda a peça vem.'],
      ['Preço unitário (R$)', 'Preço de uma unidade. Total = quantidade × preço.'],
      ['Fornecedor', 'De quem comprar.'],
      ['Observações', 'Código, especificação, alternativa.'],
      ['Totais', 'Custo previsto (BOM), Comprado / em estoque e Falta comprar.']
    ],
    prints: [{ img: 'pecas', legenda: 'Totais e tabela da lista de peças.', largo: true }]
  },
  {
    id: 'encomendas',
    parte: 'planejamento',
    titulo: 'Encomendas: compras e usinagem externa',
    para: 'maquina',
    resumo: 'Na aba Construção. Registre cada pedido feito a fornecedor e o prazo prometido; o Zentro avisa quando atrasar.',
    passos: [
      'Preencha Descrição, Fornecedor, Tipo, Data do pedido e Prazo combinado.',
      'Toque em "Registrar encomenda".',
      'Quando o material chegar, edite e preencha a "Data de entrega".'
    ],
    campos: [
      ['Descrição', 'O que foi encomendado.'],
      ['Fornecedor', 'Escolha da lista. Não está lá? Use "Fornecedor não está na lista?" e "+ Cadastrar".'],
      ['Tipo', 'Peça comprada, Usinagem externa, Projeto terceirizado ou Outro.'],
      ['Data do pedido / Prazo combinado', 'Quando foi pedido e a data prometida.'],
      ['Data de entrega (quando chegar)', 'Preencha no recebimento.'],
      ['Situação', 'No prazo, Atrasado, Entregue, Entregue com atraso ou Sem prazo definido. Atrasadas entram no alerta diário.']
    ],
    prints: [{ img: 'encomendas', legenda: 'Registro e acompanhamento das encomendas.', largo: true }]
  },

  // ───────────── Parte 4 — Dia a dia ─────────────
  {
    id: 'jornada-rapida',
    parte: 'dia-a-dia',
    titulo: 'Cronômetro de jornada',
    para: 'todos',
    resumo:
      'No topo da aba Horas. Marque o início do trabalho na hora em que chegar ao cliente e preencha o resto só no fim do dia.',
    passos: [
      'Ao começar, toque em "Iniciar jornada agora".',
      'Pode fechar o app ou desligar a tela: o horário de início fica guardado.',
      'No fim do dia, toque em "Parar e preencher". Data, início e fim vêm preenchidos (e o almoço padrão, se passou de 6 horas).',
      'Escreva a descrição, confira o deslocamento e toque em "Registrar jornada".'
    ],
    campos: [
      ['Descartar', 'Cancela o cronômetro sem registrar nada.'],
      ['Repetir última', 'Copia horários, almoço e área da última jornada, com a data de hoje. Não copia KM, pedágio nem descrição — de propósito, para não lançar deslocamento que não aconteceu.']
    ],
    prints: [{ img: 'jornada-rapida', legenda: 'Jornada em andamento.' }]
  },
  {
    id: 'horas',
    parte: 'dia-a-dia',
    titulo: 'Registrar uma jornada',
    para: 'todos',
    resumo:
      'Cada jornada é um dia de trabalho: horário, almoço, o que foi feito e o deslocamento. É dela que saem o relatório de horas, o reembolso de deslocamento e o valor a cobrar.',
    passos: [
      'Abra o projeto e toque em Horas.',
      'Confira a Data (vem com a de hoje), preencha Início e Fim e escolha o Almoço.',
      'Escreva a Descrição da atividade.',
      'Em projeto de máquina, escolha a Área (etapa).',
      'Se houve viagem, abra "Deslocamento e pedágio" e preencha.',
      'Confira a prévia (horas trabalhadas e reembolso) e toque em "Registrar jornada".'
    ],
    campos: [
      ['Data', 'Dia da jornada.'],
      ['Almoço', 'Tempo descontado: 0, 30, 45, 60, 90 ou 120 minutos. "(padrão)" é o do projeto; o link "Usar X como padrão" troca o padrão.'],
      ['Início / Fim', 'Horário de chegada e saída. Fim menor que início = jornada que virou a noite (o app avisa).'],
      ['Descrição da atividade', 'O que foi feito no dia. Vai para o relatório do cliente. Com internet, a IA corrige a ortografia ao salvar.'],
      ['Área — só máquina', 'Obrigatório: em qual etapa as horas foram gastas. Alimenta as horas apontadas de cada etapa.'],
      ['KM de ida / KM de volta', 'Quilômetros rodados. Saem em colunas separadas no relatório.'],
      ['Valor por KM (R$)', 'Reembolso = (ida + volta) × valor por KM + pedágio.'],
      ['Pedágio do dia (R$)', 'Total de pedágios pagos no dia.'],
      ['Igual à última', 'Copia KM, valor por KM e pedágio da última jornada.']
    ],
    dicas: [
      'Jornadas acima de 14 horas geram aviso (provável erro de digitação).',
      'Para corrigir: toque em Editar na jornada. A tela sobe até o formulário; altere e toque em "Salvar alterações".',
      'Jornadas alteradas ganham a etiqueta "editada"; toque nela para ver o que mudou.'
    ],
    prints: [
      { img: 'horas-form', legenda: 'Formulário da jornada.' },
      { img: 'horas-deslocamento', legenda: 'Deslocamento e pedágio.' },
      { img: 'horas-lista', legenda: 'Jornadas lançadas.' }
    ]
  },
  {
    id: 'lancamentos',
    parte: 'dia-a-dia',
    titulo: 'Gastos e recebimentos',
    para: 'todos',
    resumo: 'Na aba Lançamentos ficam tudo o que saiu (combustível, hotel, refeição) e tudo o que entrou (pagamentos, adiantamentos) no projeto.',
    passos: [
      'Escolha Gasto ou Receita.',
      'Gasto: toque em "Fotografar nota" (ou "Da galeria"). Com internet, a IA lê a nota e preenche categoria, valor, data, cidade e UF.',
      'Confira e corrija os campos.',
      'Toque em "Adicionar gasto" ou "Adicionar receita".'
    ],
    campos: [
      ['Categoria (gasto)', 'Combustível ⛽, Alimentação 🍔, Pedágio 🛣️, Hospedagem 🏨, Impostos 📋 ou Diversos 📦.'],
      ['Tipo de receita', 'Pagamento 💰, Adiantamento ⏩, Reembolso ↩️ ou Outro 📎. Só "Pagamento" reduz o valor a receber.'],
      ['Valor (R$)', '"2250" vira R$ 2.250,00; "22,50" vira R$ 22,50.'],
      ['Data', 'Data do gasto ou do recebimento.'],
      ['Cidade / UF (gasto)', 'Onde o gasto aconteceu. Útil para a contabilidade.'],
      ['Descrição', 'Detalhe livre (ex.: "Hotel 2 diárias").'],
      ['Exportar para o contador', 'No fim da tela: escolha o período e toque em "Exportar Excel".']
    ],
    dicas: ['Pedágio de deslocamento ao cliente vai na jornada (aba Horas), para sair no relatório. Aqui, só o que não entra na jornada.'],
    prints: [
      { img: 'lancamentos', legenda: 'Novo gasto com leitura da nota.' },
      { img: 'lancamentos-lista', legenda: 'Lançamentos do projeto.' }
    ]
  },
  {
    id: 'sem-internet',
    parte: 'dia-a-dia',
    titulo: 'Trabalhar sem internet',
    para: 'todos',
    resumo:
      'Sem sinal na planta? O app abre normalmente com a cópia dos seus projetos guardada no aparelho. Registre jornadas e lançamentos: eles ficam guardados e sobem sozinhos quando a internet voltar.',
    passos: [
      'Abra o app uma vez com internet: ele guarda no aparelho todos os projetos em andamento (não só os que você abriu).',
      'Olhe o ícone no topo: verde "Online" = conectado à nuvem; cinza "Offline" = trabalhando com a cópia do aparelho; "Offline · 2" ou "2 a enviar" = lançamentos esperando subir.',
      'Registre normalmente. O item aparece com a etiqueta "aguardando envio".',
      'Quando o sinal voltar, o app envia sozinho e a etiqueta some. Para não esperar, toque no ícone → "Enviar e atualizar agora".',
      'Se algo ficar mais de 24 horas sem subir, aparece uma faixa vermelha de aviso.'
    ],
    dicas: [
      'Sem internet não é possível: editar ou excluir o que já foi enviado, ler nota pela foto, corrigir ortografia, faturas, anexos e aprovação do cliente.',
      'Não toque em Sair nem limpe os dados do navegador com itens pendentes: eles se perdem. O app pergunta antes de sair.',
      'Se aparecer "🔒 Seu login expirou", entre de novo — os pendentes sobem logo depois.',
      'Celular "conectado" mas sem nada carregando (Wi-Fi da fábrica sem internet, sinal fraco)? O app percebe sozinho, passa para "Offline" e usa a cópia do aparelho.',
      'Tocando no ícone você vê quantos lançamentos esperam envio e de quando é a cópia guardada no aparelho.'
    ],
    prints: [{ img: 'sem-internet', legenda: 'Jornada aguardando envio e faixa de aviso.' }]
  },
  {
    id: 'anexos',
    parte: 'dia-a-dia',
    titulo: 'Anexos: desenhos, fotos e documentos',
    para: 'todos',
    resumo: 'Guarde os arquivos do projeto: desenhos, diagramas, fotos de campo, propostas, atas e manuais. Até 50 MB por arquivo, com acesso privado.',
    passos: [
      'Abra a aba Anexos e escolha o Tipo; se quiser, escreva uma Descrição.',
      'Toque em "📎 Escolher arquivos" (vários de uma vez) ou "📷 Tirar foto".',
      'Use os filtros por tipo para achar depois. Toque em Abrir ou Baixar.'
    ],
    campos: [
      ['Tipo', 'Desenho mecânico, Diagrama elétrico, Foto de campo, Proposta/contrato, Ata FAT/SAT, Manual/datasheet ou Outro.'],
      ['Descrição (opcional)', 'Ex.: "Layout geral rev. B".']
    ],
    dicas: ['Os anexos não vão no arquivo de backup do projeto. Baixe os importantes antes de excluir um projeto.'],
    prints: [{ img: 'anexos', legenda: 'Arquivos do projeto.' }]
  },

  // ───────────── Parte 5 — Testes ─────────────
  {
    id: 'fat-sat',
    parte: 'testes',
    titulo: 'Checklists FAT e SAT',
    para: 'maquina',
    resumo:
      'FAT é o teste de aceitação na fábrica, antes de enviar a máquina; SAT é no cliente, depois de instalar. Cada um tem seu checklist e sua ata.',
    passos: [
      'Abra a aba FAT/SAT e escolha FAT (fábrica) ou SAT (cliente).',
      'Na primeira vez, toque em "Criar a partir do modelo padrão" (documentação, segurança NR-12, mecânica, elétrica, automação e desempenho).',
      'Remova o que não se aplica e inclua itens próprios em "Grupo" + "Item a verificar" → "+ Incluir".',
      'Durante o teste, marque cada item como OK, Não OK ou N/A. No "Não OK", a observação é obrigatória.',
      'Preencha os dados da ata e toque em "🖨️ Gerar ata (imprimir / PDF)".'
    ],
    campos: [
      ['Data do teste', 'Dia do teste.'],
      ['Local', 'Onde o teste foi feito.'],
      ['Parecer', 'Em andamento, Aprovado, Aprovado com ressalvas ou Reprovado.'],
      ['Participantes do cliente / da Zênite', 'Quem acompanhou o teste.'],
      ['Observações / ressalvas', 'Condições combinadas e pendências aceitas pelo cliente.']
    ],
    dicas: ['Itens não marcados saem como "Pendente" na ata.'],
    prints: [
      { img: 'fat-sat', legenda: 'Indicadores e dados da ata.', largo: true },
      { img: 'fat-sat-itens', legenda: 'Itens do checklist.' }
    ]
  },

  // ───────────── Parte 6 — Cobrança ─────────────
  {
    id: 'aprovacao',
    parte: 'cobranca',
    titulo: 'Aprovação das horas pelo cliente',
    para: 'todos',
    resumo:
      'Antes de faturar, envie ao cliente um link para conferir as jornadas do período e aprovar ou pedir correção — sem login. A aprovação passa a constar no relatório de horas.',
    passos: [
      'Na aba Horas, em "Relatórios e exportação", escolha o período (De / Até).',
      'Em "Aprovação do cliente", toque em "Pedir aprovação" e confirme.',
      'Toque em WhatsApp para enviar o link com mensagem pronta (ou Copiar / Compartilhar).',
      'O cliente abre o link, confere, digita o nome e toca em "Aprovar horas" ou "Pedir correção" (com comentário).',
      'A resposta aparece na lista e chega no alerta diário.'
    ],
    campos: [
      ['Aguardando o cliente', 'Link enviado, ainda sem resposta.'],
      ['Aprovado', 'O relatório em PDF do período passa a mostrar quem aprovou e quando.'],
      ['Pediu correção', 'Leia o comentário, corrija as jornadas e peça nova aprovação.'],
      ['Cancelado', 'O link deixa de funcionar.'],
      ['Aviso de divergência', 'Se você alterar jornadas depois de enviar, o app avisa que o que o cliente vê não bate mais.']
    ],
    dicas: ['O cliente vê as jornadas como estavam quando o link foi criado. Mudou algo? Cancele e peça de novo. Cada link só pode ser respondido uma vez.'],
    prints: [
      { img: 'aprovacao', legenda: 'Pedidos de aprovação no app.' },
      { img: 'aprovar-cliente', legenda: 'O que o cliente vê ao abrir o link.' }
    ]
  },
  {
    id: 'relatorio-horas',
    parte: 'cobranca',
    titulo: 'Relatórios para o cliente e exportações',
    para: 'todos',
    resumo: 'No painel "Relatórios e exportação", no fim da aba Horas, saem os documentos que vão para o cliente e para a contabilidade.',
    passos: [
      'Escolha o período em De e Até (em branco = todas as jornadas).',
      'Toque em "Relatório de horas (PDF)". O app gera o arquivo pronto, em A4 deitado: no celular abre o "Compartilhar" (WhatsApp, Drive, e-mail ou salvar em Arquivos); no computador, o PDF é baixado.',
      'Ou toque em "Excel" para baixar a planilha.'
    ],
    campos: [
      ['Relatório de horas (PDF)', 'A4 deitado, com logo da empresa, data, horários, almoço, horas, KM ida, KM volta, pedágio e descrição, e "Página x de y" no rodapé. Sai igual no celular e no computador, e funciona sem internet. Com aprovação válida, inclui "Aprovado pelo cliente por… em…".'],
      ['Excel', 'As mesmas jornadas em planilha.'],
      ['Relatório de atividades — serviço', 'Relatório final: escopo, período, descrições do dia a dia e conclusões (pendências, sugestões, dificuldades).']
    ],
    prints: [
      { img: 'relatorios-horas', legenda: 'Painel de relatórios na aba Horas.' },
      { img: 'relatorio-pdf', legenda: 'Relatório de horas gerado (A4 paisagem).', largo: true }
    ]
  },
  {
    id: 'faturas',
    parte: 'cobranca',
    titulo: 'Faturas e recebimentos',
    para: 'todos',
    resumo: 'Controle das notas fiscais emitidas, dos vencimentos e dos pagamentos recebidos.',
    passos: [
      'Na aba Faturas, preencha Descrição, Valor e Vencimento (obrigatório).',
      'Toque em "Adicionar fatura". Ela aparece como "em aberto".',
      'Quando o dinheiro entrar, toque em "Marcar paga" e informe a data. O app cria sozinho o lançamento de Pagamento.'
    ],
    campos: [
      ['Descrição', 'Ex.: "1ª medição — 50% do projeto".'],
      ['Nº da NF', 'Número da nota fiscal.'],
      ['Valor / Emissão / Vencimento', 'Valor da fatura, data de emissão e data combinada de pagamento.'],
      ['Observações', 'Condição de pagamento, contato do financeiro.'],
      ['Situação', 'Em aberto, Vence em até 7 dias, Atrasada (vermelho) ou Paga.'],
      ['Desfazer pagamento', 'Volta a fatura para em aberto e apaga o lançamento de pagamento criado por ela.']
    ],
    dicas: ['Faturas atrasadas aparecem no alerta diário e na frase do dia da tela inicial.'],
    prints: [
      { img: 'faturas', legenda: 'Indicadores e nova fatura.' },
      { img: 'faturas-lista', legenda: 'Situação de cada fatura.' }
    ]
  },

  // ───────────── Parte 7 — Acompanhamento ─────────────
  {
    id: 'resumo',
    parte: 'acompanhamento',
    titulo: 'Resumo do projeto',
    para: 'todos',
    resumo: 'A aba Resumo é o painel do projeto: dinheiro, horas, gráficos e os dados cadastrais.',
    campos: [
      ['Indicadores', 'Serviço: Receita total, Gastos, Lucro e Horas (usadas / vendidas). Máquina: Valor fixo, Gastos, Lucro projetado e Recebido.'],
      ['A receber', 'Serviço: horas lançadas × valor da hora − pagamentos. Máquina: valor fixo − pagamentos.'],
      ['Contrato de horas — serviço', 'Consumo das horas vendidas; amarelo a partir de 80%, vermelho acima de 100%.'],
      ['Custo previsto × realizado — máquina', 'Custo da lista de peças comparado ao gasto até agora e à margem prevista.'],
      ['Gráficos', 'Gastos por categoria e receita × gasto por mês.'],
      ['Dados do projeto', 'Toque em um campo para editar; salva ao sair do campo.'],
      ['Situação', 'Em andamento, Concluído ou Arquivado (capítulo 25).']
    ],
    prints: [
      { img: 'resumo-maquina', legenda: 'Resumo de um projeto de máquina.', largo: true },
      { img: 'resumo-dados', legenda: 'Dados do projeto, editáveis.' }
    ]
  },
  {
    id: 'relatorios',
    parte: 'acompanhamento',
    titulo: 'Relatórios gerenciais',
    para: 'todos',
    resumo: 'A aba Relatórios mostra o resultado de um período e o quadro do contrato.',
    campos: [
      ['Data inicial / Data final', 'Filtra o período. "Limpar período" volta a mostrar tudo.'],
      ['Indicadores do período', 'Receita, gasto, lucro e horas no período.'],
      ['Onde estou gastando mais', 'Gastos por categoria, do maior para o menor.'],
      ['Resumo do contrato', 'Valor da hora, horas vendidas e consumidas, valor do contrato, recebido e a receber.']
    ],
    prints: [{ img: 'relatorios', legenda: 'Relatórios do período.', largo: true }]
  },
  {
    id: 'alertas',
    parte: 'acompanhamento',
    titulo: 'Alertas diários no celular',
    para: 'todos',
    resumo:
      'Todo dia às 7h (horário de Brasília) chega uma notificação com o que precisa de atenção. Se não houver nada, nada chega. Projetos concluídos ou arquivados não geram alertas.',
    campos: [
      ['Respostas do cliente', 'Aprovações e pedidos de correção das últimas 24 horas (correção vem no topo, com ❗).'],
      ['Faturas vencidas', 'Venceram e não foram marcadas como pagas.'],
      ['Contrato de horas', 'Serviço que chegou a 80% ou passou de 100% das horas vendidas.'],
      ['Etapas de máquina atrasadas', 'Passaram do fim previsto sem concluir.'],
      ['Serviços atrasados', 'Passaram do término previsto sem data de finalização.'],
      ['Encomendas atrasadas', 'Passaram do prazo combinado sem entrega.'],
      ['Projetos parados', 'Em andamento e sem horas lançadas há 5 dias ou mais.']
    ],
    dicas: ['Para receber, ative o sino 🔔 na tela inicial de cada aparelho. No iPhone, o app precisa estar instalado na Tela de Início.']
  },
  {
    id: 'historico',
    parte: 'acompanhamento',
    titulo: 'Histórico de alterações',
    para: 'todos',
    resumo:
      'Toda criação, alteração e exclusão de jornadas, lançamentos e faturas fica registrada automaticamente, com o valor de antes e o de depois. Ninguém consegue editar ou apagar o histórico.',
    campos: [
      ['Filtros', 'Tudo, Jornadas, Lançamentos ou Faturas.'],
      ['Só edições e exclusões', 'Esconde as criações e mostra só o que foi mudado ou apagado.'],
      ['Etiqueta "editada"', 'Aparece nos itens alterados, em cada aba. Toque para ver o que mudou.']
    ],
    dicas: ['Apagou algo por engano? O histórico mostra todos os valores do item excluído, para lançar de novo.'],
    prints: [{ img: 'historico', legenda: 'Histórico com antes → depois.' }]
  },

  // ───────────── Parte 8 — Encerramento ─────────────
  {
    id: 'encerramento-servico',
    parte: 'encerramento',
    titulo: 'Relatório final do serviço',
    para: 'servico',
    resumo:
      'Ao terminar um serviço, preencha a seção "4. Finalização" da aba Projeto. Ela compõe o relatório de atividades entregue ao cliente.',
    passos: [
      'Na aba Projeto, preencha a "Data de finalização".',
      'Toque em "🤖 Analisar agora com IA": em 15 a 20 segundos, a IA lê as descrições de todas as jornadas e preenche pendências, sugestões, dificuldades e atraso.',
      'Revise e ajuste o texto à vontade.',
      'Na aba Horas, gere o "Relatório de atividades".'
    ],
    campos: [
      ['Pendências', 'O que ficou para trás, do cliente ou seu.'],
      ['Sugestões', 'Melhorias recomendadas ao cliente.'],
      ['Dificuldades encontradas', 'O que atrapalhou o serviço.'],
      ['Houve atraso / Motivo do atraso', 'Marque se atrasou e explique por quê.']
    ],
    dicas: ['Se os campos já tiverem texto, a IA pergunta se deve preencher só o que está vazio ou substituir tudo.'],
    prints: [{ img: 'encerramento', legenda: 'Finalização com os campos preenchidos.' }]
  },
  {
    id: 'concluir',
    parte: 'encerramento',
    titulo: 'Concluir ou arquivar o projeto',
    para: 'todos',
    resumo:
      'Projeto entregue e recebido? Mude a Situação. Ele sai da lista principal e deixa de gerar alertas, mas continua guardado com todos os dados.',
    passos: [
      'Abra a aba Resumo e vá até "Dados do projeto".',
      'Em Situação, escolha Concluído (entregue) ou Arquivado (cancelado ou sem movimento).',
      'Para ver de novo, use o filtro "Concluídos" ou "Arquivados" na tela inicial.'
    ]
  },
  {
    id: 'backup',
    parte: 'encerramento',
    titulo: 'Backup, restauração e exclusão',
    para: 'todos',
    resumo: 'Cópia de segurança dos dados de um projeto num arquivo que fica com você.',
    passos: [
      'Fazer backup: no projeto, Mais (ou barra lateral) → "Backup do projeto". Baixa o arquivo backup-nome-data.json.',
      'Recuperar como projeto novo: tela inicial → ⋮ → "Restaurar projeto de backup" → escolha o arquivo.',
      'Voltar um projeto a um backup: no projeto, Mais → "Restaurar backup". Os dados atuais são substituídos (anexos não mudam).',
      'Excluir: Mais → "Excluir projeto" → digite o nome do projeto para confirmar.'
    ],
    dicas: ['Excluir não tem volta. Faça backup antes e baixe os anexos. Para só tirar da lista, prefira Arquivar.']
  }
];

export const ROTINA = [
  {
    quando: 'Todo dia de trabalho',
    itens: [
      'Ao chegar ao cliente: "Iniciar jornada agora".',
      'Fotografe cada nota de despesa na hora em que pagar.',
      'Ao sair: "Parar e preencher", descreva o dia e confira KM e pedágio.',
      'Sem sinal? Confira depois se nada ficou "aguardando envio".'
    ]
  },
  {
    quando: 'Toda semana',
    itens: [
      'Peça a aprovação das horas da semana ao cliente.',
      'Atualize o status e as datas reais das etapas (máquina).',
      'Cobre encomendas perto do prazo.',
      'Confira o consumo do contrato de horas no Resumo.'
    ]
  },
  {
    quando: 'Todo mês',
    itens: [
      'Emita o relatório de horas aprovado e a fatura da medição.',
      'Marque como pagas as faturas recebidas.',
      'Exporte os lançamentos para o contador.',
      'Faça o backup dos projetos em andamento.'
    ]
  },
  {
    quando: 'No fim do projeto',
    itens: [
      'Gere a ata SAT (máquina) ou o relatório de atividades (serviço).',
      'Confira se todas as faturas foram pagas.',
      'Faça o backup final e baixe os anexos importantes.',
      'Mude a Situação para Concluído.'
    ]
  }
];

export const GLOSSARIO = [
  ['A receber', 'Quanto o cliente ainda deve. Serviço: horas × valor da hora − pagamentos. Máquina: valor fixo − pagamentos.'],
  ['Adiantamento', 'Receita recebida antes do serviço (ex.: para despesas). Não reduz o "a receber".'],
  ['Anexo', 'Arquivo guardado no projeto: desenho, diagrama, foto, proposta, ata ou manual.'],
  ['Aprovação do cliente', 'Confirmação, pelo cliente, das jornadas de um período, feita por link e sem login.'],
  ['Área', 'Etapa da máquina em que as horas de uma jornada foram gastas.'],
  ['Ata', 'Documento que registra o resultado do teste FAT ou SAT, com parecer e participantes.'],
  ['Backup', 'Arquivo com a cópia dos dados de um projeto, para guardar ou restaurar.'],
  ['BOM', 'Do inglês "Bill of Materials": a lista de peças e materiais da máquina, com preços.'],
  ['Contratado (controle de horas)', 'As horas vendidas são um teto; o app avisa a 80% e acima de 100%.'],
  ['Cronograma', 'Datas previstas e reais das etapas da máquina, calculadas a partir da âncora e das durações.'],
  ['Divergência', 'Diferença entre as jornadas enviadas para aprovação e as jornadas atuais, depois de uma edição.'],
  ['Encomenda', 'Pedido feito a um fornecedor, com prazo combinado e data de entrega.'],
  ['Estimativa (controle de horas)', 'As horas vendidas são só referência de orçamento, sem aviso de estouro.'],
  ['Etapa', 'Uma das 12 fases da construção de uma máquina.'],
  ['FAT', 'Factory Acceptance Test — teste de aceitação da máquina na fábrica, antes do envio.'],
  ['Fatura', 'Cobrança emitida ao cliente (nota fiscal), com valor e vencimento.'],
  ['Fila sem internet', 'Lançamentos guardados no aparelho, "aguardando envio", até a internet voltar.'],
  ['Histórico', 'Registro automático e inalterável de criações, alterações e exclusões.'],
  ['Ícone de conexão', 'Selo no topo da tela: "Online" (verde), "Offline" (cinza) ou quantos lançamentos esperam envio. Tocando, envia e atualiza.'],
  ['Jornada', 'Registro de um dia de trabalho: data, horários, almoço, descrição e deslocamento.'],
  ['Lançamento', 'Movimento financeiro do projeto: um gasto ou uma receita.'],
  ['Margem prevista', 'Valor fixo da máquina menos o custo previsto da lista de peças.'],
  ['NR-12', 'Norma regulamentadora brasileira de segurança em máquinas e equipamentos.'],
  ['Pagamento', 'Tipo de receita que quita o que o cliente deve; é o único que reduz o "a receber".'],
  ['Parecer', 'Conclusão do teste: Aprovado, Aprovado com ressalvas ou Reprovado.'],
  ['PDCA', 'Ciclo Planejar (Plan), Executar (Do), Verificar (Check), Ajustar (Act), usado no status das etapas.'],
  ['Reembolso de deslocamento', '(KM de ida + KM de volta) × valor por KM + pedágio do dia.'],
  ['SAT', 'Site Acceptance Test — teste de aceitação no cliente, depois da instalação.'],
  ['Situação do projeto', 'Em andamento, Concluído ou Arquivado.'],
  ['Valor fixo', 'Preço fechado de um projeto de máquina.']
];

export const DUVIDAS = [
  {
    grupo: 'Horas e jornadas',
    perguntas: [
      { p: 'Esqueci de iniciar o cronômetro. E agora?', r: 'Sem problema: na aba Horas preencha o formulário direto com início e fim. O cronômetro é só um atalho.' },
      { p: 'Lancei uma jornada errada. Como corrijo?', r: 'Na lista de jornadas, toque em Editar. A tela sobe até o formulário; corrija e toque em "Salvar alterações". A mudança fica no Histórico.' },
      { p: 'Por que "Repetir última" não trouxe o KM e o pedágio?', r: 'De propósito: nem todo dia tem o mesmo deslocamento, e copiar sem querer geraria cobrança indevida. Se o trajeto foi igual, abra "Deslocamento e pedágio" e toque em "Igual à última".' },
      { p: 'Trabalhei depois da meia-noite. Como lanço?', r: 'Use a data em que a jornada começou e preencha início e fim normalmente (ex.: 20:00 às 02:00). O app entende que virou a noite.' },
      { p: 'Como mudo o tempo de almoço padrão?', r: 'No campo Almoço, escolha o tempo e toque em "Usar X como padrão". Vale para aquele projeto.' },
      { p: 'A IA mudou o texto da minha descrição. Posso desfazer?', r: 'A IA só corrige ortografia. Se não gostou, edite a jornada e reescreva; o Histórico guarda as duas versões.' },
      { p: 'O campo Área é obrigatório. O que coloco?', r: 'Só existe em projetos de máquina: escolha a etapa em que trabalhou. É isso que mostra quantas horas cada etapa consumiu.' }
    ]
  },
  {
    grupo: 'Dinheiro: recebido, a receber, faturas',
    perguntas: [
      { p: 'Recebi um adiantamento, mas o "A receber" não baixou. Por quê?', r: 'Só receitas do tipo "Pagamento" abatem o valor a receber. Se o adiantamento deve abater, edite o lançamento e mude o tipo para Pagamento.' },
      { p: 'Como o "A receber" é calculado?', r: 'Serviço: horas lançadas × valor da hora − pagamentos. Máquina: valor fixo − pagamentos. O reembolso de KM e pedágio não entra nessa conta.' },
      { p: 'Marquei uma fatura como paga por engano.', r: 'Toque em "Desfazer pagamento" na fatura. Ela volta a ficar em aberto e o lançamento de pagamento criado por ela é apagado.' },
      { p: 'Digitei 2250 e virou R$ 2.250,00. Como lanço R$ 22,50?', r: 'Use vírgula: "22,50". Sem vírgula o app entende reais inteiros.' },
      { p: 'A foto da nota não preencheu nada.', r: 'A leitura precisa de internet e de uma foto nítida, com a nota inteira e bem iluminada. Se falhar, preencha à mão — a foto fica guardada mesmo assim.' },
      { p: 'Como mando os gastos para o contador?', r: 'Aba Lançamentos → "Exportar para o contador" → escolha o período → "Exportar Excel".' }
    ]
  },
  {
    grupo: 'Aprovação do cliente e relatórios',
    perguntas: [
      { p: 'O cliente precisa ter login para aprovar?', r: 'Não. Ele abre o link, confere, digita o nome e aprova ou pede correção. O link é longo e impossível de adivinhar.' },
      { p: 'Corrigi as jornadas depois de mandar o link. O cliente vê a correção?', r: 'Não. O link mostra as jornadas como estavam quando foi criado, e o app avisa que há divergência. Cancele o link antigo e peça uma nova aprovação.' },
      { p: 'O cliente pediu correção. O que faço?', r: 'Leia o comentário na lista de aprovações, corrija as jornadas e gere um novo pedido para o mesmo período.' },
      { p: 'Como salvo o relatório em PDF?', r: 'Toque em "Relatório de horas (PDF)": o arquivo já sai pronto. No celular, escolha onde mandar ou salvar (WhatsApp, Drive, Arquivos); no computador ele vai para a pasta de downloads. Para imprimir, abra o PDF e imprima.' }
    ]
  },
  {
    grupo: 'Sem internet',
    perguntas: [
      { p: 'Lancei sem sinal. Como sei se subiu?', r: 'Enquanto não sobe, o item mostra "aguardando envio" e o ícone do topo mostra quantos faltam. Quando o ícone volta a "Online" verde e a etiqueta some, está salvo na nuvem.' },
      { p: 'Estou sem internet e o projeto não abre.', r: 'O app só tem no aparelho o que já baixou com sinal. Ele guarda sozinho os projetos em andamento sempre que você abre o Início com internet. Projetos concluídos ou arquivados só ficam guardados se você os abrir com sinal.' },
      { p: 'Apareceu uma faixa vermelha dizendo que há lançamentos só neste aparelho.', r: 'Algo está há mais de 24 horas sem subir. Conecte numa internet boa e abra o app; se pedir login, entre de novo. Não desinstale o app nem limpe os dados antes disso.' },
      { p: 'Posso trocar de celular com lançamentos pendentes?', r: 'Não. Os pendentes estão só no aparelho antigo. Abra o app nele com internet até tudo subir; depois troque.' }
    ]
  },
  {
    grupo: 'Construção de máquinas',
    perguntas: [
      { p: 'As datas previstas das etapas não aparecem.', r: 'Preencha o "Início previsto (âncora do cronograma)" na primeira etapa e a duração de cada etapa. As datas são calculadas a partir disso.' },
      { p: 'Uma etapa atrasou. Preciso refazer o cronograma?', r: 'Não. Preencha o Fim real da etapa; as previsões das etapas seguintes deslocam sozinhas.' },
      { p: 'O custo previsto está zerado na aba Resumo.', r: 'Ele vem da lista de peças. Coloque preço unitário nas peças da aba Construção.' },
      { p: 'Como incluo um item no checklist FAT/SAT que não está no modelo?', r: 'No fim do checklist, preencha Grupo (existente ou novo) e "Item a verificar", e toque em "+ Incluir".' }
    ]
  },
  {
    grupo: 'Conta, aparelho e segurança',
    perguntas: [
      { p: 'Não estou recebendo os alertas.', r: 'Confira se o sino da tela inicial está ativo (🔔, não 🔕) neste aparelho e se as notificações do Zentro estão permitidas nas configurações do celular. No iPhone, o app precisa estar instalado na Tela de Início. O alerta só chega quando há algo a avisar.' },
      { p: 'Apaguei algo sem querer. Dá para recuperar?', r: 'A aba Histórico mostra o que foi apagado, com todos os valores, para lançar de novo. Com um backup do projeto, também é possível restaurar.' },
      { p: 'Quero tirar um projeto antigo da lista sem apagar.', r: 'Na aba Resumo, em "Dados do projeto", mude a Situação para Concluído ou Arquivado.' },
      { p: 'O app está com aparência estranha ou desatualizado.', r: 'Feche o app por completo e abra de novo; a versão nova é baixada sozinha.' }
    ]
  }
];

/** Seção do manual que explica cada aba do projeto (botão "Ajuda desta tela"). */
export const AJUDA_DA_ABA = {
  dashboard: 'resumo',
  projeto: 'projeto-servico',
  construcao: 'construcao',
  'fat-sat': 'fat-sat',
  horas: 'horas',
  lancamentos: 'lancamentos',
  faturas: 'faturas',
  relatorios: 'relatorios',
  anexos: 'anexos',
  historico: 'historico'
};

/** Número do capítulo (1, 2, 3…) na ordem do manual. */
export function numeroCapitulo(id) {
  return SECOES.findIndex((s) => s.id === id) + 1;
}

/** Minúsculas e sem acento, para a busca achar "pedagio" em "pedágio". */
export function normalizar(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

function textoDaSecao(s) {
  return [s.titulo, s.resumo, ...(s.passos || []), ...(s.campos || []).flat(), ...(s.dicas || [])].join(' ');
}

/** Filtra seções, dúvidas e glossário pela busca. Todas as palavras precisam aparecer. */
export function buscarAjuda(busca, secoes = SECOES, duvidas = DUVIDAS, glossario = GLOSSARIO) {
  const palavras = normalizar(busca).split(/\s+/).filter(Boolean);
  const casa = (texto) => {
    const t = normalizar(texto);
    return palavras.every((p) => t.includes(p));
  };
  if (palavras.length === 0) return { secoes, duvidas, glossario };
  return {
    secoes: secoes.filter((s) => casa(textoDaSecao(s))),
    duvidas: duvidas
      .map((g) => ({ ...g, perguntas: g.perguntas.filter((q) => casa(`${g.grupo} ${q.p} ${q.r}`)) }))
      .filter((g) => g.perguntas.length > 0),
    glossario: glossario.filter(([t, d]) => casa(`${t} ${d}`))
  };
}
