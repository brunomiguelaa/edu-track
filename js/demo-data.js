// ==========================================================================
// DADOS FICTÍCIOS E ESTADO EM MEMÓRIA PARA O MODO DEMONSTRAÇÃO (PORTFÓLIO)
// Permite testar 100% da aplicação sem configurar o Firebase
// ==========================================================================

function daysAgo(days, hours = 10, minutes = 30) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hours, minutes, 0, 0);
  return {
    seconds: Math.floor(d.getTime() / 1000),
    toDate: () => new Date(d.getTime())
  };
}

export function createInitialDemoState() {
  const students = [
    {
      id: "demo-st-1",
      nome: "Lucas Ferreira Martins",
      turma: "8º Ano B",
      coordenador: "Mariana Costa",
      possuiLaudo: false,
      possuiTutor: false,
      activeOccurrences: 3,
      totalOccurrences: 3,
      totalEncaminhamentos: 0,
      status: "alerta_encaminhamento",
      lastEncaminhamentoAt: null,
      createdAt: daysAgo(45),
      updatedAt: daysAgo(1)
    },
    {
      id: "demo-st-2",
      nome: "Pedro Henrique Lima",
      turma: "9º Ano A",
      coordenador: "Rafael Mendes",
      possuiLaudo: true,
      possuiTutor: true,
      activeOccurrences: 1,
      totalOccurrences: 4,
      totalEncaminhamentos: 1,
      status: "alerta_encaminhamento",
      lastEncaminhamentoAt: daysAgo(10),
      createdAt: daysAgo(60),
      updatedAt: daysAgo(0, 9, 15)
    },
    {
      id: "demo-st-3",
      nome: "Ana Clara Souza",
      turma: "1ª Série EM",
      coordenador: "Camila Nogueira",
      possuiLaudo: false,
      possuiTutor: false,
      activeOccurrences: 2,
      totalOccurrences: 2,
      totalEncaminhamentos: 0,
      status: "normal",
      lastEncaminhamentoAt: null,
      createdAt: daysAgo(50),
      updatedAt: daysAgo(3)
    },
    {
      id: "demo-st-4",
      nome: "Sofia Rodrigues Alves",
      turma: "8º Ano A",
      coordenador: "Mariana Costa",
      possuiLaudo: true,
      possuiTutor: false,
      activeOccurrences: 0,
      totalOccurrences: 3,
      totalEncaminhamentos: 1,
      status: "normal",
      lastEncaminhamentoAt: daysAgo(6),
      createdAt: daysAgo(55),
      updatedAt: daysAgo(6)
    },
    {
      id: "demo-st-5",
      nome: "Matheus Almeida Silva",
      turma: "2ª Série EM",
      coordenador: "Camila Nogueira",
      possuiLaudo: false,
      possuiTutor: false,
      activeOccurrences: 1,
      totalOccurrences: 1,
      totalEncaminhamentos: 0,
      status: "normal",
      lastEncaminhamentoAt: null,
      createdAt: daysAgo(40),
      updatedAt: daysAgo(4)
    },
    {
      id: "demo-st-6",
      nome: "Beatriz Nogueira Dias",
      turma: "9º Ano A",
      coordenador: "Rafael Mendes",
      possuiLaudo: false,
      possuiTutor: true,
      activeOccurrences: 0,
      totalOccurrences: 0,
      totalEncaminhamentos: 0,
      status: "normal",
      lastEncaminhamentoAt: null,
      createdAt: daysAgo(35),
      updatedAt: daysAgo(35)
    }
  ];

  const occurrences = [
    {
      id: "demo-occ-1",
      studentId: "demo-st-2",
      studentNome: "Pedro Henrique Lima",
      turma: "9º Ano A",
      tipo: "Uso Inadequado de Celular",
      descricao: "Utilizou o aparelho celular durante a explicação de Matemática após duas orientações verbais do docente.",
      dataHora: daysAgo(0, 9, 15),
      criadoPor: "Coord. Demo",
      occurrenceNumber: 4,
      activeOccNumber: 1,
      createdAt: daysAgo(0, 9, 15)
    },
    {
      id: "demo-occ-2",
      studentId: "demo-st-1",
      studentNome: "Lucas Ferreira Martins",
      turma: "8º Ano B",
      tipo: "Conflito com Colega",
      descricao: "Desentendimento verbal acalorado durante atividade em grupo no laboratório de ciências, exigindo mediação imediata.",
      dataHora: daysAgo(1, 11, 20),
      criadoPor: "Coord. Demo",
      occurrenceNumber: 3,
      activeOccNumber: 3,
      createdAt: daysAgo(1, 11, 20)
    },
    {
      id: "demo-occ-3",
      studentId: "demo-st-3",
      studentNome: "Ana Clara Souza",
      turma: "1ª Série EM",
      tipo: "Atraso Reiterado",
      descricao: "Terceiro atraso consecutivo no primeiro horário sem justificativa prévia dos responsáveis.",
      dataHora: daysAgo(3, 7, 45),
      criadoPor: "Coord. Demo",
      occurrenceNumber: 2,
      activeOccNumber: 2,
      createdAt: daysAgo(3, 7, 45)
    },
    {
      id: "demo-occ-4",
      studentId: "demo-st-5",
      studentNome: "Matheus Almeida Silva",
      turma: "2ª Série EM",
      tipo: "Descumprimento de Regras",
      descricao: "Ausentou-se da sala de aula sem autorização durante a troca de períodos.",
      dataHora: daysAgo(4, 10, 5),
      criadoPor: "Coord. Demo",
      occurrenceNumber: 1,
      activeOccNumber: 1,
      createdAt: daysAgo(4, 10, 5)
    },
    {
      id: "demo-occ-5",
      studentId: "demo-st-1",
      studentNome: "Lucas Ferreira Martins",
      turma: "8º Ano B",
      tipo: "Indisciplina",
      descricao: "Conversas paralelas constantes interrompendo o andamento da aula de História após advertência verbal.",
      dataHora: daysAgo(5, 8, 50),
      criadoPor: "Coord. Demo",
      occurrenceNumber: 2,
      activeOccNumber: 2,
      createdAt: daysAgo(5, 8, 50)
    },
    {
      id: "demo-occ-6",
      studentId: "demo-st-4",
      studentNome: "Sofia Rodrigues Alves",
      turma: "8º Ano A",
      tipo: "Uso Inadequado de Celular",
      descricao: "Manuseio de fones de ouvido e smartphone durante avaliação diagnóstica.",
      dataHora: daysAgo(8, 9, 40),
      criadoPor: "Coord. Demo",
      occurrenceNumber: 3,
      activeOccNumber: 3,
      createdAt: daysAgo(8, 9, 40)
    },
    {
      id: "demo-occ-7",
      studentId: "demo-st-1",
      studentNome: "Lucas Ferreira Martins",
      turma: "8º Ano B",
      tipo: "Desrespeito ao Educador",
      descricao: "Respondeu de forma ríspida ao ser solicitado que guardasse material alheio à disciplina.",
      dataHora: daysAgo(12, 10, 15),
      criadoPor: "Coord. Demo",
      occurrenceNumber: 1,
      activeOccNumber: 1,
      createdAt: daysAgo(12, 10, 15)
    },
    {
      id: "demo-occ-8",
      studentId: "demo-st-2",
      studentNome: "Pedro Henrique Lima",
      turma: "9º Ano A",
      tipo: "Indisciplina",
      descricao: "Recusou-se a realizar a atividade proposta em sala e dispersou colegas próximos.",
      dataHora: daysAgo(14, 11, 10),
      criadoPor: "Coord. Demo",
      occurrenceNumber: 3,
      activeOccNumber: 3,
      createdAt: daysAgo(14, 11, 10)
    },
    {
      id: "demo-occ-9",
      studentId: "demo-st-2",
      studentNome: "Pedro Henrique Lima",
      turma: "9º Ano A",
      tipo: "Atraso Reiterado",
      descricao: "Chegada com 25 minutos de atraso após o intervalo sem justificativa.",
      dataHora: daysAgo(19, 10, 25),
      criadoPor: "Coord. Demo",
      occurrenceNumber: 2,
      activeOccNumber: 2,
      createdAt: daysAgo(19, 10, 25)
    },
    {
      id: "demo-occ-10",
      studentId: "demo-st-2",
      studentNome: "Pedro Henrique Lima",
      turma: "9º Ano A",
      tipo: "Conflito com Colega",
      descricao: "Discussão durante atividade esportiva na quadra; realizado diálogo inicial com ambos.",
      dataHora: daysAgo(25, 9, 0),
      criadoPor: "Coord. Demo",
      occurrenceNumber: 1,
      activeOccNumber: 1,
      createdAt: daysAgo(25, 9, 0)
    },
    {
      id: "demo-occ-11",
      studentId: "demo-st-3",
      studentNome: "Ana Clara Souza",
      turma: "1ª Série EM",
      tipo: "Uso Inadequado de Celular",
      descricao: "Uso de redes sociais durante aula expositiva de Biologia.",
      dataHora: daysAgo(16, 8, 30),
      criadoPor: "Coord. Demo",
      occurrenceNumber: 1,
      activeOccNumber: 1,
      createdAt: daysAgo(16, 8, 30)
    },
    {
      id: "demo-occ-12",
      studentId: "demo-st-4",
      studentNome: "Sofia Rodrigues Alves",
      turma: "8º Ano A",
      tipo: "Indisciplina",
      descricao: "Dificuldade em manter foco durante trabalho em dupla, interrompendo apresentações.",
      dataHora: daysAgo(15, 10, 0),
      criadoPor: "Coord. Demo",
      occurrenceNumber: 2,
      activeOccNumber: 2,
      createdAt: daysAgo(15, 10, 0)
    },
    {
      id: "demo-occ-13",
      studentId: "demo-st-4",
      studentNome: "Sofia Rodrigues Alves",
      turma: "8º Ano A",
      tipo: "Atraso Reiterado",
      descricao: "Atraso recorrente na entrada da manhã durante a semana.",
      dataHora: daysAgo(22, 7, 40),
      criadoPor: "Coord. Demo",
      occurrenceNumber: 1,
      activeOccNumber: 1,
      createdAt: daysAgo(22, 7, 40)
    }
  ];

  const encaminhamentos = [
    {
      id: "demo-enc-1",
      studentId: "demo-st-4",
      studentNome: "Sofia Rodrigues Alves",
      turma: "8º Ano A",
      tipoEncaminhamento: "Orientação Pedagógica Individual",
      observacoes: "Realizada escuta ativa com a estudante e alinhamento com a família sobre rotina de estudos e acompanhamento especializado. Definido plano semanal de acompanhamento.",
      responsavelAtendimento: "Coord. Mariana Costa",
      encaminhamentoNumero: 1,
      occurrencesAtendidas: 3,
      dataHora: daysAgo(6, 14, 30),
      createdAt: daysAgo(6, 14, 30)
    },
    {
      id: "demo-enc-2",
      studentId: "demo-st-2",
      studentNome: "Pedro Henrique Lima",
      turma: "9º Ano A",
      tipoEncaminhamento: "Reunião com os Responsáveis",
      observacoes: "Reunião presencial com a família e tutor de apoio. Estabelecido combinado de entrega do celular na entrada da aula e retorno de acompanhamento em 15 dias.",
      responsavelAtendimento: "Coord. Rafael Mendes",
      encaminhamentoNumero: 1,
      occurrencesAtendidas: 3,
      dataHora: daysAgo(10, 15, 0),
      createdAt: daysAgo(10, 15, 0)
    }
  ];

  return { students, occurrences, encaminhamentos };
}
