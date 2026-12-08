/**
 * Conteúdo do Manual de Operações e da página de Dúvidas (tela Ajuda).
 *
 * Fica num arquivo só de texto para ser fácil de revisar e atualizar:
 * quando uma tela mudar, mude aqui também. Cada seção tem:
 *   id      — âncora usada no link (/ajuda#horas) e pela ajuda de cada aba
 *   titulo  — nome da seção
 *   para    — 'todos' | 'servico' | 'maquina' (só informativo, vira etiqueta)
 *   resumo  — uma ou duas frases do que a tela faz
 *   passos  — passo a passo da tarefa principal (opcional)
 *   campos  — [nome do campo, explicação] (opcional)
 *   dicas   — observações importantes (opcional)
 */

export const SECOES = [
  {
    id: 'primeiros-passos',
    titulo: 'Primeiros passos: entrar e instalar no celular',
    para: 'todos',
    resumo:
      'O Zentro funciona no navegador, mas fica melhor instalado como aplicativo: abre em tela cheia, funciona sem internet e recebe alertas.',
    passos: [
      'Abra https://ionic3-app1.vercel.app no celular.',
      'Entre com seu e-mail e senha.',
      'Android (Chrome): toque nos três pontinhos ⋮ e depois em "Instalar app" ou "Adicionar à tela inicial".',
      'iPhone (Safari): toque no botão Compartilhar (quadrado com seta) e depois em "Adicionar à Tela de Início".',
      'Abra o Zentro pelo ícone novo na tela do celular, não mais pelo navegador.',
      'Na tela inicial, toque no sino 🔔 no topo para ativar os alertas neste aparelho.'
    ],
    campos: [
      ['E-mail', 'O e-mail da sua conta no Zentro.'],
      ['Senha', 'A senha da conta. O login fica guardado no aparelho; só pede de novo se você tocar em Sair ou se a sessão expirar.']
    ],
    dicas: [
      'O sino riscado 🔕 quer dizer que os alertas estão desligados neste aparelho. Cada aparelho (celular, computador) liga o seu.',
      'No menu ⋮ da tela inicial, "Tema" alterna entre Automático (segue o celular), Claro e Escuro.'
    ]
  },
  {
    id: 'inicio',
    titulo: 'Tela inicial (lista de projetos)',
    para: 'todos',
    resumo:
      'É a primeira tela depois do login. Mostra um resumo do dia, os totais de todos os projetos e a lista de projetos.',
    campos: [
      ['Frase do dia', 'O cartão do topo avisa a coisa mais urgente: faturas atrasadas, contrato de horas estourado ou perto do limite, valores a receber — ou "Tudo em dia".'],
      ['Filtro de situação', 'Em andamento, Concluídos, Arquivados ou Todos. Por padrão mostra só os em andamento.'],
      ['Busca', 'Procura pelo nome do projeto, cliente ou local.'],
      ['Tipo', 'Todos os tipos, só Serviço ou só Construção de máquina.'],
      ['Cartão do projeto', 'Mostra cliente, local, quanto já foi Recebido e quanto falta A receber. Toque para abrir o projeto.'],
      ['Menu ⋮', 'Fornecedores e equipe, Restaurar projeto de backup, Tema e Sair.']
    ]
  },
  {
    id: 'novo-projeto',
    titulo: 'Criar um projeto novo',
    para: 'todos',
    resumo:
      'Existem dois tipos de projeto. "Serviço em campo" é cobrado por hora; "Construção de máquina" tem valor fixo e etapas de construção.',
    passos: [
      'Na tela inicial, toque em "Novo projeto" (ao lado de "Seus projetos").',
      'Escolha o tipo: Serviço em campo ou Construção de máquina.',
      'Preencha pelo menos o nome do projeto.',
      'Toque em "Criar projeto". O projeto abre direto na aba Resumo.'
    ],
    campos: [
      ['Nome do projeto *', 'Obrigatório. Como você reconhece o projeto (ex.: "Retrofit célula de solda — Linha 3").'],
      ['Cliente', 'Nome da empresa cliente. Aparece nos relatórios.'],
      ['Local', 'Cidade/planta onde o serviço acontece. Aparece nos relatórios e na ata FAT/SAT.'],
      ['Contato do cliente', 'Nome, telefone ou e-mail de quem responde pelo cliente.'],
      ['Valor da hora (R$) — serviço', 'Quanto você cobra por hora. Digite "150" para R$ 150,00 ou "150,50" para R$ 150,50.'],
      ['Total de horas vendidas — serviço', 'Horas fechadas com o cliente. Serve para acompanhar o consumo do contrato.'],
      ['Controle de horas — serviço', '"Estimativa": é só um orçamento, sem trava. "Contratado": é um teto; o app avisa quando chegar a 80% e quando passar de 100%.'],
      ['Valor fixo do projeto (R$) — máquina', 'Preço fechado da máquina. É a base do "a receber" e da margem prevista.']
    ],
    dicas: ['Tudo isso pode ser mudado depois, na aba Resumo, em "Dados do projeto".']
  },
  {
    id: 'navegacao',
    titulo: 'Dentro do projeto: abas e menu',
    para: 'todos',
    resumo:
      'No celular, as abas principais ficam na barra de baixo e as demais em "Mais". No computador, tudo fica na barra lateral esquerda.',
    campos: [
      ['Abas de Serviço', 'Resumo, Projeto, Horas, Lançamentos, Faturas, Relatórios, Anexos, Histórico.'],
      ['Abas de Máquina', 'Resumo, Construção, FAT/SAT, Horas, Lançamentos, Faturas, Relatórios, Anexos, Histórico.'],
      ['Backup do projeto', 'Baixa um arquivo .json com todos os dados do projeto (menos os arquivos da aba Anexos).'],
      ['Restaurar backup', 'Substitui os dados deste projeto pelos de um arquivo de backup. Pede confirmação.'],
      ['Excluir projeto', 'Apaga o projeto e tudo dele para sempre. Para confirmar, é preciso digitar o nome do projeto.'],
      ['Ajuda', 'Abre este manual direto na parte da aba em que você está.'],
      ['Sair da conta', 'Desconecta deste aparelho. Se houver lançamentos ainda não enviados, o app avisa antes.']
    ]
  },
  {
    id: 'resumo',
    titulo: 'Aba Resumo',
    para: 'todos',
    resumo: 'A visão geral do dinheiro e das horas do projeto, com gráficos e os dados cadastrais.',
    campos: [
      ['Cartões do topo', 'Serviço: Recebido, Gastos, Lucro e Horas (usadas / vendidas). Máquina: Valor fixo, Receita total, Gastos e Lucro projetado.'],
      ['A receber', 'Serviço: horas lançadas × valor da hora − pagamentos recebidos. Máquina: valor fixo − pagamentos recebidos.'],
      ['Contrato de horas — serviço', 'Barra de consumo das horas vendidas. Fica amarela a partir de 80% e vermelha ao passar de 100%.'],
      ['Custo previsto — máquina', 'Compara o custo da lista de peças (aba Construção) com o que já foi gasto e mostra a margem prevista.'],
      ['Gráficos', 'Gastos por categoria e evolução de receitas e gastos.'],
      ['Dados do projeto', 'Toque em qualquer campo (nome, cliente, local, contato, valores) para editar. Salva ao sair do campo.'],
      ['Situação', 'Em andamento, Concluído ou Arquivado. Concluídos e arquivados somem da lista inicial (use o filtro para vê-los) e param de gerar alertas.']
    ]
  },
  {
    id: 'jornada-rapida',
    titulo: 'Cronômetro de jornada (Jornada rápida)',
    para: 'todos',
    resumo:
      'No topo da aba Horas. Serve para marcar o início do trabalho na hora em que chega no cliente e preencher o resto só no fim do dia.',
    passos: [
      'Ao começar a trabalhar, toque em "Iniciar jornada agora".',
      'Pode fechar o app ou desligar a tela: o horário de início fica guardado.',
      'No fim do dia, toque em "Parar e preencher". O formulário abre com data, início e fim já preenchidos (e o almoço padrão, se a jornada passou de 6 horas).',
      'Escreva a descrição, confira KM/pedágio e toque em "Registrar jornada".'
    ],
    campos: [
      ['Descartar', 'Cancela o cronômetro sem registrar nada.'],
      ['Repetir última', 'Copia horários, almoço e área da última jornada com a data de hoje. NÃO copia KM, pedágio nem a descrição — de propósito, para não lançar deslocamento que não aconteceu.']
    ]
  },
  {
    id: 'horas',
    titulo: 'Aba Horas: registrar uma jornada',
    para: 'todos',
    resumo:
      'Cada jornada é um dia de trabalho: horário, almoço, o que foi feito e o deslocamento. É daqui que saem o relatório de horas e o valor a cobrar.',
    passos: [
      'Abra o projeto e toque em Horas.',
      'Confira a Data (vem com a de hoje).',
      'Preencha Início e Fim.',
      'Escolha o Almoço.',
      'Escreva a Descrição da atividade.',
      'Se teve viagem, abra "Deslocamento e pedágio" e preencha.',
      'Confira a prévia (horas trabalhadas e reembolso) e toque em "Registrar jornada".'
    ],
    campos: [
      ['Data', 'Dia da jornada.'],
      ['Almoço', 'Tempo descontado das horas: 0, 30, 45, 60, 90 ou 120 minutos. A opção marcada "(padrão)" é a do projeto; o link "Usar X como padrão" troca o padrão deste projeto.'],
      ['Início / Fim', 'Horário de chegada e saída. Se o fim for menor que o início, o app entende que a jornada virou a noite e avisa.'],
      ['Descrição da atividade', 'O que foi feito no dia. Vai para o relatório do cliente. Com internet, a IA corrige a ortografia ao salvar.'],
      ['Área — só máquina', 'Obrigatório em projetos de máquina: em qual etapa (Projeto Mecânico, Montagem Elétrica…) as horas foram gastas. Alimenta as "horas apontadas" de cada etapa.'],
      ['KM de ida / KM de volta', 'Quilômetros rodados. Saem em colunas separadas no relatório.'],
      ['Valor por KM (R$)', 'Quanto você cobra por quilômetro. Reembolso = (ida + volta) × valor por KM + pedágio.'],
      ['Pedágio do dia (R$)', 'Total de pedágios pagos no dia.'],
      ['Igual à última', 'Botão que copia KM, valor por KM e pedágio da última jornada — use quando o trajeto é o mesmo.']
    ],
    dicas: [
      'O app avisa quando a jornada passa de 14 horas (provável erro de digitação).',
      'Para corrigir: toque em Editar na jornada. A tela sobe até o formulário; mude e toque em "Salvar alterações". Para desistir, "Cancelar edição".',
      'Jornadas editadas ganham a etiqueta "editada"; toque nela para ver o que mudou.',
      'Em projeto de serviço, depois de salvar, a IA atualiza sozinha os campos do relatório final na aba Projeto.'
    ]
  },
  {
    id: 'relatorio-horas',
    titulo: 'Relatórios e exportação das horas',
    para: 'todos',
    resumo: 'Painel "Relatórios e exportação" no fim da aba Horas.',
    passos: [
      'Escolha o período em De e Até (deixe em branco para pegar todas as jornadas).',
      'Toque em "Relatório de horas (PDF)". Abre a janela de impressão: escolha "Salvar como PDF".',
      'Ou toque em "Excel" para baixar a planilha.'
    ],
    campos: [
      ['Relatório de horas (PDF)', 'Folha A4 deitada com logo da Zênite, data, horários, almoço, horas, KM ida, KM volta, pedágio e descrição de cada jornada. Se o cliente aprovou o período, sai a linha "Aprovado pelo cliente por… em…".'],
      ['Excel', 'As mesmas jornadas em planilha.'],
      ['Relatório de atividades — só serviço', 'Relatório final do serviço: escopo, período, as descrições do dia a dia e as conclusões (pendências, sugestões, dificuldades) da aba Projeto.']
    ]
  },
  {
    id: 'aprovacao',
    titulo: 'Pedir aprovação das horas ao cliente',
    para: 'todos',
    resumo:
      'Gera um link para o cliente conferir as jornadas de um período e aprovar ou pedir correção, sem precisar de login.',
    passos: [
      'Na aba Horas, em "Relatórios e exportação", escolha o período (De / Até).',
      'Em "Aprovação do cliente", toque em "Pedir aprovação" e confirme.',
      'Toque em WhatsApp para mandar o link com uma mensagem pronta (ou Copiar / Compartilhar).',
      'O cliente abre o link, confere as jornadas, digita o nome e toca em "Aprovar horas" ou "Pedir correção" (com comentário obrigatório).',
      'A resposta aparece na lista com a situação (Aprovado / Pediu correção) e chega no alerta diário.'
    ],
    campos: [
      ['Aguardando o cliente', 'Link enviado, cliente ainda não respondeu.'],
      ['Aprovado', 'Cliente aprovou. O relatório em PDF desse período passa a mostrar quem aprovou e quando.'],
      ['Pediu correção', 'Cliente pediu correção. Leia o comentário, corrija as jornadas e peça uma nova aprovação.'],
      ['Cancelado', 'Você cancelou o link; ele para de funcionar.'],
      ['Aviso de divergência', 'Se você editar ou excluir jornadas depois de enviar o link, o app avisa que o que o cliente vê não bate mais com o lançado.']
    ],
    dicas: [
      'O cliente vê a "foto" das jornadas do momento em que o link foi criado. Mudou algo? Cancele e peça de novo.',
      'Cada link só pode ser respondido uma vez.'
    ]
  },
  {
    id: 'lancamentos',
    titulo: 'Aba Lançamentos: gastos e receitas',
    para: 'todos',
    resumo: 'Tudo o que saiu (combustível, hotel, comida…) e tudo o que entrou (pagamentos, adiantamentos) do projeto.',
    passos: [
      'Toque em Gasto ou Receita.',
      'Gasto: toque em "Fotografar nota" (ou "Da galeria"). Com internet, a IA lê a nota e preenche categoria, valor, data, cidade e UF.',
      'Confira os campos e corrija o que precisar.',
      'Toque em "Adicionar gasto" ou "Adicionar receita".'
    ],
    campos: [
      ['Categoria (gasto)', 'Combustível ⛽, Alimentação 🍔, Pedágio 🛣️, Hospedagem 🏨, Impostos 📋 ou Diversos 📦.'],
      ['Tipo de receita', 'Pagamento 💰, Adiantamento ⏩, Reembolso ↩️ ou Outro 📎. Só "Pagamento" diminui o valor A receber.'],
      ['Valor (R$)', '"2250" vira R$ 2.250,00 e "22,50" vira R$ 22,50.'],
      ['Data', 'Data do gasto ou do recebimento.'],
      ['Cidade / UF (gasto)', 'Onde o gasto aconteceu. Útil para o contador.'],
      ['Descrição', 'Detalhe livre (ex.: "Hotel 2 diárias").'],
      ['Clipe 📎', 'Abre a foto da nota guardada.'],
      ['Exportar para o contador', 'Escolha De / Até e toque em "Exportar Excel" para baixar a planilha dos lançamentos.']
    ],
    dicas: ['Pedágio do deslocamento normalmente vai na jornada (aba Horas), para sair no relatório do cliente. Lance aqui só pedágio que não entra na jornada.']
  },
  {
    id: 'faturas',
    titulo: 'Aba Faturas: contas a receber',
    para: 'todos',
    resumo: 'Controle das notas fiscais emitidas e seus vencimentos.',
    passos: [
      'Preencha Descrição, Valor e Vencimento (obrigatório).',
      'Toque em "Adicionar fatura". Ela aparece como "em aberto".',
      'Quando o dinheiro cair, toque em "Marcar paga" e informe a data. O app cria sozinho um lançamento de Pagamento.'
    ],
    campos: [
      ['Descrição', 'Ex.: "1ª medição — 50% do projeto".'],
      ['Nº da NF', 'Número da nota fiscal.'],
      ['Valor', 'Valor da fatura.'],
      ['Emissão', 'Data em que a nota foi emitida.'],
      ['Vencimento', 'Data combinada para pagamento. Obrigatório.'],
      ['Observações', 'Qualquer detalhe (condição de pagamento, contato do financeiro…).'],
      ['Situação', 'Em aberto, Vence em até 7 dias, Atrasada (vermelho) ou Paga.'],
      ['Desfazer pagamento', 'Volta a fatura para em aberto e apaga o lançamento de pagamento criado por ela.']
    ],
    dicas: ['Faturas atrasadas aparecem no alerta diário e na frase do dia da tela inicial.']
  },
  {
    id: 'projeto-servico',
    titulo: 'Aba Projeto (só serviço)',
    para: 'servico',
    resumo:
      'O ciclo do serviço, do escopo até o relatório final. A "Fase atual" no topo é calculada sozinha pelo que já foi preenchido.',
    campos: [
      ['1. Descoberta & Escopo — Escopo solicitado', 'O que o cliente pediu, com as palavras dele.'],
      ['2. Pedido — Data do pedido', 'Quando o cliente fechou (pedido de compra).'],
      ['3. Cronograma — Início agendado / Término previsto', 'Datas combinadas. Se o término passar sem finalizar, entra no alerta diário.'],
      ['4. Finalização — Data de finalização', 'Dia em que o serviço terminou.'],
      ['Pendências', 'O que ficou para trás (com o cliente ou com você).'],
      ['Sugestões', 'Melhorias recomendadas ao cliente.'],
      ['Dificuldades encontradas', 'Problemas que atrapalharam o serviço.'],
      ['Houve atraso / Motivo do atraso', 'Marque se atrasou e explique por quê.'],
      ['🤖 Analisar agora com IA', 'Lê as descrições de todas as jornadas e preenche Pendências, Sugestões, Dificuldades e atraso. Leva uns 15 a 20 segundos. Se já houver texto, pergunta se deve manter o seu e preencher só o vazio, ou substituir tudo.']
    ],
    dicas: [
      'Os campos salvam sozinhos enquanto você digita ("salvando…"). Se aparecer "erro ao salvar", confira a internet.',
      'Fases: Descoberta & Escopo → Pedido → Cronograma → Execução (quando há horas lançadas) → Finalização.'
    ]
  },
  {
    id: 'construcao',
    titulo: 'Aba Construção (só máquina)',
    para: 'maquina',
    resumo:
      'Toda máquina nova já vem com 12 etapas fixas: Levantamento & Escopo, Projeto Mecânico, Projeto Elétrico/Automação, Compras & Usinagem Externa, Montagem Mecânica, Montagem Elétrica, Programação, Testes Internos/FAT, Expedição & Instalação, Comissionamento/SAT, Treinamento & Documentação e Encerramento.',
    passos: [
      'Na primeira etapa, preencha o "Início previsto (âncora do cronograma)".',
      'Em cada etapa, preencha a "Duração estimada (dias)". As datas previstas das próximas etapas se calculam sozinhas.',
      'Preencha as "Horas orçadas para esta área" e escolha os Responsáveis.',
      'Conforme o trabalho anda, mude o Status e preencha Início real e Fim real.'
    ],
    campos: [
      ['Status (PDCA)', 'Não iniciada, Plan — Planejar, Do — Executar, Check — Verificar, Act — Ajustar, Concluída ou Bloqueada.'],
      ['Início previsto / Fim previsto', 'Calculados a partir da âncora e das durações. Se um fim real atrasar, as etapas seguintes deslocam.'],
      ['Duração estimada (dias)', 'Quantos dias a etapa deve levar.'],
      ['Início real / Fim real', 'Datas em que a etapa realmente começou e terminou.'],
      ['Horas orçadas para esta área', 'Horas previstas. A barra mostra as horas apontadas (jornadas com essa Área) e fica vermelha se estourar.'],
      ['Responsáveis', 'Pessoas da equipe (cadastradas em Fornecedores e equipe).'],
      ['Cronograma', 'Gráfico de barras com as etapas no tempo. Aparece quando as datas previstas estão preenchidas.'],
      ['⚠️ Atenção', 'Lista etapas que passaram do fim previsto sem concluir e encomendas atrasadas.']
    ]
  },
  {
    id: 'pecas',
    titulo: 'Lista de peças (BOM)',
    para: 'maquina',
    resumo: 'Na aba Construção. Tudo o que a máquina precisa, com preço — vira o "custo previsto" da aba Resumo.',
    campos: [
      ['Item', 'Nome da peça ou material.'],
      ['Quantidade / Unidade', 'Ex.: 4 un, 2,5 m, 12 kg.'],
      ['Status', 'A comprar (vermelho), Em estoque ou Comprado.'],
      ['Encomenda vinculada', 'Liga a peça a uma encomenda (abaixo), para saber em qual pedido ela vem.'],
      ['Preço unitário (R$)', 'Preço de uma unidade. Total = quantidade × preço.'],
      ['Fornecedor', 'De quem comprar.'],
      ['Observações', 'Código, especificação, alternativa…'],
      ['Totais', 'Custo previsto (BOM), Comprado / em estoque e Falta comprar.']
    ]
  },
  {
    id: 'encomendas',
    titulo: 'Encomendas (compras e usinagem externa)',
    para: 'maquina',
    resumo: 'Na aba Construção. Pedidos feitos a fornecedores e o prazo combinado de cada um.',
    campos: [
      ['Descrição', 'O que foi encomendado.'],
      ['Fornecedor', 'Escolha da lista. Não está lá? Use "Fornecedor não está na lista?" para cadastrar na hora.'],
      ['Tipo', 'Peça comprada, Usinagem externa, Projeto terceirizado ou Outro.'],
      ['Data do pedido', 'Quando foi pedido.'],
      ['Prazo combinado', 'Data prometida pelo fornecedor.'],
      ['Data de entrega (quando chegar)', 'Preencha quando chegar.'],
      ['Situação', 'No prazo, Atrasado, Entregue, Entregue com atraso ou Sem prazo definido. Atrasadas entram no alerta diário.']
    ]
  },
  {
    id: 'fat-sat',
    titulo: 'Aba FAT/SAT: checklist de testes (só máquina)',
    para: 'maquina',
    resumo:
      'FAT é o teste de aceitação na fábrica (antes de enviar); SAT é no cliente (depois de instalar). Cada um tem seu checklist e sua ata.',
    passos: [
      'Escolha FAT (fábrica) ou SAT (cliente) no topo.',
      'Na primeira vez, toque em "Criar a partir do modelo padrão" (documentação, segurança NR-12, mecânica, elétrica, automação e desempenho).',
      'Remova o que não se aplica e inclua itens próprios em "Grupo" + "Item a verificar" → "+ Incluir".',
      'Durante o teste, marque cada item como OK, Não OK ou N/A. No "Não OK" a observação é obrigatória.',
      'Preencha os dados da ata e toque em "🖨️ Gerar ata (imprimir / PDF)".'
    ],
    campos: [
      ['Data do teste', 'Dia do teste.'],
      ['Local', 'Onde o teste foi feito (sugere o local do projeto).'],
      ['Parecer', 'Em andamento, Aprovado, Aprovado com ressalvas ou Reprovado.'],
      ['Participantes do cliente / da Zênite', 'Nomes de quem acompanhou.'],
      ['Observações / ressalvas', 'Condições combinadas, pendências aceitas pelo cliente.']
    ],
    dicas: ['Itens ainda não marcados saem como "Pendente" na ata.']
  },
  {
    id: 'relatorios',
    titulo: 'Aba Relatórios',
    para: 'todos',
    resumo: 'Totais do projeto e ranking de gastos num período.',
    campos: [
      ['Data inicial / Data final', 'Filtra gastos e horas do período. "Limpar período" volta a mostrar tudo.'],
      ['Gastos por categoria', 'Onde o dinheiro está indo, do maior para o menor.'],
      ['Quadro do contrato', 'Valor da hora, horas vendidas e consumidas, valor do contrato, recebido, pagamentos e a receber (serviço) ou valor fixo, recebido e a receber (máquina).']
    ]
  },
  {
    id: 'anexos',
    titulo: 'Aba Anexos',
    para: 'todos',
    resumo: 'Arquivos do projeto: desenhos, diagramas, fotos de campo, propostas, atas, manuais. Até 50 MB cada, guardados de forma privada.',
    passos: [
      'Escolha o Tipo e, se quiser, uma Descrição.',
      'Toque em "📎 Escolher arquivos" (pode escolher vários) ou "📷 Tirar foto".',
      'Use os filtros por tipo para achar depois. Toque para abrir ou baixar.'
    ],
    campos: [
      ['Tipo', 'Desenho mecânico, Diagrama elétrico, Foto de campo, Proposta/contrato, Ata FAT/SAT, Manual/datasheet ou Outro.'],
      ['Descrição (opcional)', 'Ex.: "Layout geral rev. B".']
    ],
    dicas: ['Os anexos NÃO vão no arquivo de backup do projeto. Baixe os importantes antes de excluir um projeto.', 'Anexos precisam de internet para enviar e abrir.']
  },
  {
    id: 'historico',
    titulo: 'Aba Histórico',
    para: 'todos',
    resumo:
      'Registro automático de toda criação, alteração e exclusão de jornadas, lançamentos e faturas — com o valor de antes e o de depois. Ninguém edita o histórico.',
    campos: [
      ['Filtros', 'Tudo, Jornadas, Lançamentos ou Faturas.'],
      ['Só edições e exclusões', 'Esconde as criações e mostra só o que foi mudado ou apagado.'],
      ['Etiqueta "editada"', 'Aparece nas jornadas, lançamentos e faturas que foram alterados. Toque para ver o que mudou.']
    ]
  },
  {
    id: 'cadastros',
    titulo: 'Fornecedores e equipe',
    para: 'maquina',
    resumo: 'Menu ⋮ da tela inicial → "Fornecedores e equipe". Cadastro único, usado em todos os projetos de máquina.',
    campos: [
      ['Nome *', 'Obrigatório.'],
      ['Especialidade (fornecedor)', 'Ex.: Usinagem CNC, Componentes elétricos.'],
      ['Especialidade / função (pessoa)', 'Ex.: Programador CLP, Projetista mecânico.'],
      ['Contato', 'Telefone, e-mail.'],
      ['Observações', 'Prazo médio, condições, avaliação.']
    ]
  },
  {
    id: 'sem-internet',
    titulo: 'Trabalhar sem internet',
    para: 'todos',
    resumo:
      'No campo, sem sinal, dá para registrar jornadas e lançamentos. Eles ficam guardados no aparelho e sobem sozinhos quando a internet volta.',
    passos: [
      'Registre normalmente. O item aparece com a etiqueta "aguardando envio".',
      'Quando o sinal voltar, o app envia sozinho e a etiqueta some.',
      'Se algo ficar mais de 24 horas sem subir, aparece uma faixa vermelha de aviso no topo.'
    ],
    dicas: [
      'Sem internet NÃO dá para: editar ou excluir o que já foi enviado, ler nota pela foto (IA), corrigir ortografia, faturas, anexos e aprovação do cliente.',
      'Não toque em Sair nem limpe os dados do navegador com itens pendentes: eles se perdem. O app pergunta antes de sair.',
      'Se aparecer "🔒 Seu login expirou", entre de novo — os pendentes sobem logo depois.',
      '"Descartar" num item pendente apaga ele do aparelho sem enviar.'
    ]
  },
  {
    id: 'alertas',
    titulo: 'Alertas diários no celular',
    para: 'todos',
    resumo:
      'Todo dia às 7h (horário de Brasília) chega uma notificação com o resumo do que precisa de atenção. Se não houver nada, não chega nada.',
    campos: [
      ['Etapas de máquina atrasadas', 'Passaram do fim previsto sem concluir.'],
      ['Serviços atrasados', 'Passaram do término previsto sem data de finalização.'],
      ['Encomendas atrasadas', 'Passaram do prazo combinado sem entrega.'],
      ['Faturas vencidas', 'Venceram e não foram marcadas como pagas.'],
      ['Projetos parados', 'Em andamento e sem horas lançadas há 5 dias ou mais.'],
      ['Contrato de horas', 'Serviço que chegou a 80% ou passou de 100% das horas vendidas.'],
      ['Respostas do cliente', 'Aprovações e pedidos de correção das últimas 24 horas (correção vem no topo, com ❗).']
    ],
    dicas: ['Para receber, ative o sino 🔔 na tela inicial de cada aparelho. No iPhone, o app precisa estar instalado na Tela de Início.']
  },
  {
    id: 'backup',
    titulo: 'Backup, restauração e exclusão',
    para: 'todos',
    resumo: 'Cópia de segurança dos dados de um projeto num arquivo que fica com você.',
    passos: [
      'Para fazer backup: abra o projeto → Mais (ou barra lateral) → "Backup do projeto". Baixa um arquivo backup-nome-data.json.',
      'Para recuperar como projeto NOVO: tela inicial → ⋮ → "Restaurar projeto de backup" → escolha o arquivo.',
      'Para voltar um projeto existente a um backup: abra o projeto → Mais → "Restaurar backup". Os dados atuais são substituídos (anexos não mudam).',
      'Para excluir: Mais → "Excluir projeto" → digite o nome do projeto para confirmar.'
    ],
    dicas: ['Excluir não tem volta. Faça backup antes e baixe os anexos que precisar.', 'Para tirar um projeto da lista sem apagar, prefira mudar a Situação para Arquivado (aba Resumo).']
  }
];

export const DUVIDAS = [
  {
    grupo: 'Horas e jornadas',
    perguntas: [
      {
        p: 'Esqueci de iniciar o cronômetro. E agora?',
        r: 'Sem problema: na aba Horas preencha o formulário direto com o horário de início e fim. O cronômetro é só um atalho.'
      },
      {
        p: 'Lancei uma jornada errada. Como corrijo?',
        r: 'Na lista de jornadas da aba Horas toque em Editar. A tela sobe até o formulário; corrija e toque em "Salvar alterações". A mudança fica registrada no Histórico.'
      },
      {
        p: 'Por que "Repetir última" não trouxe o KM e o pedágio?',
        r: 'De propósito: nem todo dia tem o mesmo deslocamento, e copiar sem querer geraria cobrança indevida. Se o trajeto foi igual, abra "Deslocamento e pedágio" e toque em "Igual à última".'
      },
      {
        p: 'Trabalhei depois da meia-noite. Como lanço?',
        r: 'Coloque a data em que a jornada começou, o início e o fim normalmente (ex.: 20:00 às 02:00). O app entende que virou a noite e avisa na prévia.'
      },
      {
        p: 'Como mudo o tempo de almoço padrão?',
        r: 'No campo Almoço escolha o tempo desejado e toque no link "Usar X como padrão". Vale só para aquele projeto.'
      },
      {
        p: 'A IA mudou o texto da minha descrição. Posso desfazer?',
        r: 'A IA só corrige ortografia. Se não gostou, edite a jornada e reescreva; o Histórico guarda as duas versões.'
      },
      {
        p: 'O campo Área é obrigatório. O que coloco?',
        r: 'Só existe em projetos de máquina. Escolha a etapa em que você trabalhou (ex.: Montagem Elétrica). É isso que mostra quantas horas cada etapa consumiu.'
      }
    ]
  },
  {
    grupo: 'Dinheiro: recebido, a receber, faturas',
    perguntas: [
      {
        p: 'Recebi um adiantamento, mas o "A receber" não baixou. Por quê?',
        r: 'Só receitas do tipo "Pagamento" abatem o valor a receber. Se o adiantamento deve abater, edite o lançamento e mude o tipo para Pagamento.'
      },
      {
        p: 'Como o "A receber" é calculado?',
        r: 'Serviço: horas lançadas × valor da hora − pagamentos. Máquina: valor fixo − pagamentos. O reembolso de KM e pedágio não entra nessa conta.'
      },
      {
        p: 'Marquei uma fatura como paga por engano.',
        r: 'Toque em "Desfazer pagamento" na fatura. Ela volta a ficar em aberto e o lançamento de pagamento criado por ela é apagado.'
      },
      {
        p: 'Digitei 2250 e virou R$ 2.250,00. Como lanço R$ 22,50?',
        r: 'Use vírgula: "22,50". Sem vírgula o app entende reais inteiros.'
      },
      {
        p: 'A foto da nota não preencheu nada.',
        r: 'A leitura precisa de internet e de uma foto nítida, com a nota inteira e bem iluminada. Se falhar, preencha à mão — a foto fica guardada mesmo assim.'
      },
      {
        p: 'Como mando os gastos para o contador?',
        r: 'Aba Lançamentos → "Exportar para o contador" → escolha o período → "Exportar Excel".'
      }
    ]
  },
  {
    grupo: 'Aprovação do cliente e relatórios',
    perguntas: [
      {
        p: 'O cliente precisa ter login para aprovar?',
        r: 'Não. Ele só abre o link, confere, digita o nome e aprova ou pede correção. O link é longo e impossível de adivinhar.'
      },
      {
        p: 'Corrigi as jornadas depois de mandar o link. O cliente vê a correção?',
        r: 'Não. O link mostra as jornadas como estavam quando foi criado, e o app avisa que há divergência. Cancele o link antigo e peça uma nova aprovação.'
      },
      {
        p: 'O cliente pediu correção. O que faço?',
        r: 'Leia o comentário na lista de aprovações, corrija as jornadas e gere um novo pedido de aprovação para o mesmo período.'
      },
      {
        p: 'Por que o relatório sai com o logo da Zênite e não do Zentro?',
        r: 'Porque quem emite o relatório para o cliente é a empresa (Zênite). O Zentro é só a ferramenta.'
      },
      {
        p: 'Como salvo o relatório em PDF?',
        r: 'Ao tocar em "Relatório de horas (PDF)" abre a janela de impressão. Em impressora, escolha "Salvar como PDF".'
      }
    ]
  },
  {
    grupo: 'Sem internet',
    perguntas: [
      {
        p: 'Lancei sem sinal. Como sei se subiu?',
        r: 'Enquanto não sobe, o item mostra "aguardando envio". Quando a etiqueta some, está salvo no servidor.'
      },
      {
        p: 'Apareceu uma faixa vermelha dizendo que há lançamentos só neste aparelho.',
        r: 'Algo está há mais de 24 horas sem subir. Conecte numa internet boa e abra o app. Se pedir login, entre de novo. Não desinstale o app nem limpe os dados antes disso.'
      },
      {
        p: 'Posso trocar de celular com lançamentos pendentes?',
        r: 'Não. Os pendentes estão só no aparelho antigo. Abra o app nele com internet até tudo subir; depois troque.'
      }
    ]
  },
  {
    grupo: 'Construção de máquinas',
    perguntas: [
      {
        p: 'As datas previstas das etapas não aparecem.',
        r: 'Preencha o "Início previsto (âncora do cronograma)" na primeira etapa e a duração em dias de cada etapa. As datas são calculadas a partir disso.'
      },
      {
        p: 'Uma etapa atrasou. Preciso refazer o cronograma?',
        r: 'Não. Preencha o Fim real da etapa; as previsões das etapas seguintes deslocam sozinhas.'
      },
      {
        p: 'O custo previsto está zerado na aba Resumo.',
        r: 'Ele vem da lista de peças. Coloque preço unitário nas peças da aba Construção.'
      },
      {
        p: 'Como incluo um item no checklist FAT/SAT que não está no modelo?',
        r: 'No fim do checklist, preencha Grupo (escolha um existente ou digite um novo) e "Item a verificar", e toque em "+ Incluir".'
      }
    ]
  },
  {
    grupo: 'Conta, aparelho e segurança',
    perguntas: [
      {
        p: 'Não estou recebendo os alertas.',
        r: 'Confira se o sino no topo da tela inicial está ativo (🔔, não 🔕) neste aparelho e se as notificações do Zentro estão permitidas nas configurações do celular. No iPhone, o app precisa estar instalado na Tela de Início. Lembre que o alerta só chega quando há algo a avisar.'
      },
      {
        p: 'Apaguei algo sem querer. Dá para recuperar?',
        r: 'A aba Histórico mostra exatamente o que foi apagado, com todos os valores, para você lançar de novo. Se você tiver um backup do projeto, também pode restaurá-lo.'
      },
      {
        p: 'Quero tirar um projeto antigo da lista sem apagar.',
        r: 'Na aba Resumo, em "Dados do projeto", mude a Situação para Arquivado (ou Concluído). Ele some da lista e para de gerar alertas; use o filtro "Arquivados" para vê-lo.'
      },
      {
        p: 'O app está com aparência estranha ou desatualizado.',
        r: 'Feche o app por completo e abra de novo; a versão nova é baixada sozinha. Se persistir, no navegador, recarregue a página.'
      },
      {
        p: 'Como troco entre tema claro e escuro?',
        r: 'Menu ⋮ da tela inicial (ou Mais, dentro do projeto) → Tema. Cada toque alterna entre Automático, Claro e Escuro.'
      }
    ]
  }
];

/** Seção do manual que explica cada aba do projeto (para o botão Ajuda abrir no lugar certo). */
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

/** Minúsculas e sem acento, para a busca achar "agua" em "Água". */
export function normalizar(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

function textoDaSecao(s) {
  return [s.titulo, s.resumo, ...(s.passos || []), ...(s.campos || []).flat(), ...(s.dicas || [])].join(' ');
}

/** Filtra seções e dúvidas pela busca. Todas as palavras precisam aparecer. */
export function buscarAjuda(busca, secoes = SECOES, duvidas = DUVIDAS) {
  const palavras = normalizar(busca).split(/\s+/).filter(Boolean);
  const casa = (texto) => {
    const t = normalizar(texto);
    return palavras.every((p) => t.includes(p));
  };
  if (palavras.length === 0) return { secoes, duvidas };
  return {
    secoes: secoes.filter((s) => casa(textoDaSecao(s))),
    duvidas: duvidas
      .map((g) => ({ ...g, perguntas: g.perguntas.filter((q) => casa(`${g.grupo} ${q.p} ${q.r}`)) }))
      .filter((g) => g.perguntas.length > 0)
  };
}
