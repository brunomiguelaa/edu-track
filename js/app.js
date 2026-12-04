// ==========================================================================
// APLICAÇÃO PRINCIPAL EDUTRACK (Gestão de Ocorrências e Acompanhamento Estudantil)
// Coordenação de Interface, Ouvintes em Tempo Real e Ações
// ==========================================================================

import { 
  initAuth, 
  loginAdmin, 
  loginDemo,
  logoutAdmin, 
  getCurrentUser,
  getUserFormattedName 
} from "./auth.js";

import { 
  addStudent, 
  updateStudent, 
  deleteStudent, 
  listenToStudents, 
  addOccurrence, 
  updateOccurrence,
  listenToOccurrences, 
  addEncaminhamento, 
  listenToEncaminhamentos, 
  getStudentFullTimeline,
  purgeOrphanedRecords,
  resetDemoState
} from "./db.js";

// Estado global em memória da aplicação
let allStudents = [];
let allOccurrences = [];
let allEncaminhamentos = [];
let unsubStudents = null;
let unsubOccurrences = null;
let unsubEncaminhamentos = null;
let currentProfileStudentId = null;

// ==========================================================================
// INICIALIZAÇÃO DO SISTEMA
// ==========================================================================

document.addEventListener("DOMContentLoaded", () => {
  setupModals();
  setupTabs();
  setupForms();
  setupFilters();

  // Inicializa o controle de autenticação
  initAuth(handleUserLoggedIn, handleUserLoggedOut);
});

/**
 * Chamado quando o usuário administrador realiza o login
 */
async function handleUserLoggedIn(user) {
  if (user?.isDemo) {
    showToast("✨ Modo Demonstração ativado com dados fictícios!", "success");
  } else {
    const userName = getUserFormattedName(user);
    showToast(`Bem-vindo(a), ${userName}!`, "success");
  }
  startRealtimeListeners();
  await purgeOrphanedRecords();
}

/**
 * Chamado quando o usuário é deslogado
 */
function handleUserLoggedOut() {
  stopRealtimeListeners();
  allStudents = [];
  allOccurrences = [];
  allEncaminhamentos = [];
}

/**
 * Inicia os ouvintes em tempo real do Firestore
 */
function startRealtimeListeners() {
  stopRealtimeListeners();

  unsubStudents = listenToStudents((students) => {
    allStudents = students;
    renderAll();
  });

  unsubOccurrences = listenToOccurrences((occurrences) => {
    allOccurrences = occurrences;
    renderOccurrencesTable();
    updateMetrics();
  });

  unsubEncaminhamentos = listenToEncaminhamentos((encaminhamentos) => {
    allEncaminhamentos = encaminhamentos;
    renderEncaminhamentosTable();
    updateMetrics();
  });
}

function stopRealtimeListeners() {
  if (typeof unsubStudents === "function") unsubStudents();
  if (typeof unsubOccurrences === "function") unsubOccurrences();
  if (typeof unsubEncaminhamentos === "function") unsubEncaminhamentos();
}

// ==========================================================================
// VERIFICAÇÃO DE ALERTA DE ENCAMINHAMENTO
// ==========================================================================

/**
 * Regra de Alerta:
 * - Se o estudante NUNCA teve encaminhamento (totalEncaminhamentos == 0): alerta em 3 ocorrências ativas
 * - Se o estudante JÁ TEVE 1 ou mais encaminhamentos: alerta a CADA nova ocorrência (4ª, 5ª, etc.)
 */
function isStudentInAlert(student) {
  const totalEnc = Number(student.totalEncaminhamentos || 0);
  const activeOcc = Number(student.activeOccurrences !== undefined ? student.activeOccurrences : (student.activeStrikes || 0));

  if (totalEnc === 0) {
    return activeOcc >= 3;
  } else {
    return activeOcc >= 1;
  }
}

// ==========================================================================
// RENDERIZAÇÃO COMPLETA
// ==========================================================================

function renderAll() {
  renderAlertSection();
  renderDashboardRanking();
  renderStudentsTable();
  renderOccurrencesTable();
  renderEncaminhamentosTable();
  populateTurmasFilter();
  populateStudentSelect();
  updateMetrics();
}

/**
 * Renderiza o Bloco de Alerta no Topo do Painel
 */
function renderAlertSection() {
  const container = document.getElementById("alert-3strikes-container");
  const grid = document.getElementById("strikes-cards-grid");
  const countTag = document.getElementById("alert-count-tag");
  const tabBadge = document.getElementById("tab-alert-badge");

  const alertStudents = allStudents.filter(isStudentInAlert);

  if (alertStudents.length === 0) {
    if (container) container.style.display = "none";
    if (tabBadge) tabBadge.style.display = "none";
    return;
  }

  if (container) container.style.display = "block";
  if (tabBadge) {
    tabBadge.style.display = "inline-block";
    tabBadge.textContent = alertStudents.length;
  }
  if (countTag) {
    countTag.textContent = `${alertStudents.length} Estudante(s) Pendente(s)`;
  }

  if (grid) {
    grid.innerHTML = alertStudents.map((st) => {
      const totalEnc = Number(st.totalEncaminhamentos || 0);
      const isReincidencia = totalEnc > 0;

      return `
        <div class="strike-card">
          <div>
            <div class="strike-card-header">
              <div class="strike-badge-top">
                <span class="strike-badge-count">
                  ${isReincidencia ? '🚨 REINCIDÊNCIA' : '🚨 ENCAMINHAMENTO NECESSÁRIO'}
                </span>
              </div>
              <div>
                <div class="strike-student-name">${escapeHtml(st.nome)}</div>
                <div class="strike-turma">Turma: <strong>${escapeHtml(st.turma)}</strong> | Coord: ${escapeHtml(st.coordenador)}</div>
              </div>
            </div>

            <div class="strike-info-row">
              ${st.possuiLaudo ? `<span class="badge badge-laudo">📋 Laudo</span>` : ""}
              ${st.possuiTutor ? `<span class="badge badge-tutor">👤 Tutor</span>` : ""}
              <span class="badge" style="background: var(--bg-subtle);">Total Ocorrências: ${st.totalOccurrences || 0}</span>
              <span class="badge" style="background: var(--primary-50); color: var(--primary-800);">Encaminhamentos Prévios: ${totalEnc}</span>
            </div>
          </div>

          <div class="strike-card-actions">
            <button class="btn btn-danger btn-sm btn-action-encaminhar" data-id="${st.id}" data-nome="${escapeHtml(st.nome)}" data-turma="${escapeHtml(st.turma)}" style="flex: 1;">
              📋 Registrar Encaminhamento
            </button>
            <button class="btn btn-outline btn-sm btn-action-view-profile" data-id="${st.id}" title="Ver Ficha Completa">
              👁️ Ficha
            </button>
          </div>
        </div>
      `;
    }).join("");

    grid.querySelectorAll(".btn-action-encaminhar").forEach((btn) => {
      btn.addEventListener("click", () => {
        openEncaminhamentoModal(btn.dataset.id, btn.dataset.nome, btn.dataset.turma);
      });
    });

    grid.querySelectorAll(".btn-action-view-profile").forEach((btn) => {
      btn.addEventListener("click", () => {
        openStudentProfile(btn.dataset.id);
      });
    });
  }
}

/**
 * Renderiza o Acompanhamento de Estudantes no Painel
 */
function renderDashboardRanking() {
  const tbody = document.getElementById("dashboard-students-tbody");
  if (!tbody) return;

  const search = (document.getElementById("dashboard-search")?.value || "").toLowerCase().trim();

  // Ordena prioritariamente por estudantes em alerta, depois por total de ocorrências (desc)
  let list = [...allStudents].sort((a, b) => {
    const alertA = isStudentInAlert(a) ? 1 : 0;
    const alertB = isStudentInAlert(b) ? 1 : 0;
    if (alertB !== alertA) return alertB - alertA;
    return (b.totalOccurrences || 0) - (a.totalOccurrences || 0);
  });

  if (search) {
    list = list.filter((s) => 
      s.nome.toLowerCase().includes(search) || 
      s.turma.toLowerCase().includes(search)
    );
  }

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted); padding: 2rem;">Nenhum estudante encontrado.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map((st) => {
    const inAlert = isStudentInAlert(st);
    const totalEnc = Number(st.totalEncaminhamentos || 0);

    return `
      <tr class="${inAlert ? 'highlight-3strikes' : ''}">
        <td><strong>${escapeHtml(st.nome)}</strong></td>
        <td>${escapeHtml(st.turma)}</td>
        <td>${escapeHtml(st.coordenador)}</td>
        <td>
          ${st.possuiLaudo ? `<span class="badge badge-laudo" style="font-size: 0.7rem;">Laudo</span> ` : ""}
          ${st.possuiTutor ? `<span class="badge badge-tutor" style="font-size: 0.7rem;">Tutor</span>` : ""}
          ${!st.possuiLaudo && !st.possuiTutor ? `<span style="color: var(--text-muted); font-size: 0.8rem;">-</span>` : ""}
        </td>
        <td>
          ${inAlert ? `
            <span class="badge badge-strikes-3">
              🚨 Pendente (${totalEnc} concluído${totalEnc === 1 ? '' : 's'})
            </span>
          ` : `
            <span class="badge" style="background: var(--bg-subtle);">
              ${totalEnc} realizado(s)
            </span>
          `}
        </td>
        <td><strong>${st.totalOccurrences || 0}</strong> ocorrência(s)</td>
        <td style="text-align: right;">
          <div style="display: inline-flex; gap: 0.35rem;">
            ${inAlert ? `
              <button class="btn btn-danger btn-sm btn-action-encaminhar" data-id="${st.id}" data-nome="${escapeHtml(st.nome)}" data-turma="${escapeHtml(st.turma)}">
                Encaminhar
              </button>
            ` : ""}
            <button class="btn btn-outline btn-sm btn-action-add-occ-student" data-id="${st.id}" title="Lançar Ocorrência">
              + Ocorrência
            </button>
            <button class="btn btn-outline btn-sm btn-action-view-profile" data-id="${st.id}" title="Ver Ficha e Timeline">
              👁️ Ficha
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join("");

  attachTableActionEvents(tbody);
}

/**
 * Renderiza a Tabela da Aba de Estudantes
 */
function renderStudentsTable() {
  const tbody = document.getElementById("alunos-table-tbody");
  if (!tbody) return;

  const search = (document.getElementById("alunos-search-input")?.value || "").toLowerCase().trim();
  const filterTurma = document.getElementById("alunos-filter-turma")?.value || "";

  let list = [...allStudents];

  if (search) {
    list = list.filter((s) => 
      s.nome.toLowerCase().includes(search) || 
      s.turma.toLowerCase().includes(search) ||
      s.coordenador.toLowerCase().includes(search)
    );
  }

  if (filterTurma) {
    list = list.filter((s) => s.turma === filterTurma);
  }

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted); padding: 2rem;">Nenhum estudante encontrado com os filtros selecionados.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map((st) => {
    const inAlert = isStudentInAlert(st);
    const totalEnc = Number(st.totalEncaminhamentos || 0);

    return `
      <tr class="${inAlert ? 'highlight-3strikes' : ''}">
        <td><strong>${escapeHtml(st.nome)}</strong></td>
        <td>${escapeHtml(st.turma)}</td>
        <td>${escapeHtml(st.coordenador)}</td>
        <td>${st.possuiLaudo ? `<span class="badge badge-laudo">Sim</span>` : `<span style="color: var(--text-muted);">Não</span>`}</td>
        <td>${st.possuiTutor ? `<span class="badge badge-tutor">Sim</span>` : `<span style="color: var(--text-muted);">Não</span>`}</td>
        <td>
          ${inAlert ? `
            <span class="badge badge-strikes-3">🚨 Pendente</span>
          ` : `
            <span class="badge" style="background: var(--success-50); color: var(--success-600); border: 1px solid var(--success-100);">
              ${totalEnc} realizado(s)
            </span>
          `}
        </td>
        <td><strong>${st.totalOccurrences || 0}</strong></td>
        <td style="text-align: right;">
          <div style="display: inline-flex; gap: 0.35rem;">
            <button class="btn btn-outline btn-sm btn-action-view-profile" data-id="${st.id}">
              👁️ Ficha
            </button>
            <button class="btn btn-outline btn-sm btn-action-edit-student" data-id="${st.id}" title="Editar Dados do Estudante">
              ✏️ Editar
            </button>
            <button class="btn btn-outline btn-sm btn-action-add-occ-student" data-id="${st.id}">
              + Ocorrência
            </button>
            <button class="btn btn-outline btn-sm btn-action-delete-student" data-id="${st.id}" data-nome="${escapeHtml(st.nome)}" style="color: var(--danger-600);" title="Excluir Estudante">
              🗑️
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join("");

  attachTableActionEvents(tbody);

  // Evento de Edição
  tbody.querySelectorAll(".btn-action-edit-student").forEach((btn) => {
    btn.addEventListener("click", () => {
      const student = allStudents.find((s) => s.id === btn.dataset.id);
      if (!student) return;
      document.getElementById("student-id").value = student.id;
      document.getElementById("student-nome").value = student.nome || "";
      document.getElementById("student-turma").value = student.turma || "";
      document.getElementById("student-coordenador").value = student.coordenador || "";
      document.getElementById("student-laudo").checked = Boolean(student.possuiLaudo);
      document.getElementById("student-tutor").checked = Boolean(student.possuiTutor);
      document.getElementById("modal-student-title").textContent = "Editar Dados do Estudante";
      openModal("modal-student");
    });
  });

  // Evento de Exclusão
  tbody.querySelectorAll(".btn-action-delete-student").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (confirm(`Tem certeza que deseja excluir o estudante "${btn.dataset.nome}" do sistema?\n\nTodas as ocorrências e encaminhamentos vinculados a este estudante também serão excluídos.`)) {
        try {
          await deleteStudent(btn.dataset.id);
          showToast("Estudante e seus registros excluídos com sucesso.", "success");
        } catch (err) {
          showToast("Erro ao excluir estudante: " + err.message, "danger");
        }
      }
    });
  });
}

/**
 * Renderiza a Tabela da Aba de Ocorrências
 */
function renderOccurrencesTable() {
  const tbody = document.getElementById("occurrences-table-tbody");
  if (!tbody) return;

  const search = (document.getElementById("occ-search-input")?.value || "").toLowerCase().trim();
  const filterTipo = document.getElementById("occ-filter-tipo")?.value || "";

  const activeStudentIds = new Set(allStudents.map((s) => s.id));
  let list = allOccurrences.filter((occ) => activeStudentIds.has(occ.studentId));

  if (search) {
    list = list.filter((occ) => 
      occ.studentNome?.toLowerCase().includes(search) || 
      occ.descricao?.toLowerCase().includes(search) ||
      occ.turma?.toLowerCase().includes(search)
    );
  }

  if (filterTipo) {
    list = list.filter((occ) => occ.tipo === filterTipo);
  }

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted); padding: 2rem;">Nenhuma ocorrência registrada.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map((occ) => {
    const formattedDate = formatDate(occ.dataHora);
    const num = occ.occurrenceNumber || occ.strikeNumber || 1;
    return `
      <tr>
        <td style="white-space: nowrap; font-size: 0.825rem;">${formattedDate}</td>
        <td><strong>${escapeHtml(occ.studentNome)}</strong></td>
        <td>${escapeHtml(occ.turma)}</td>
        <td><span class="badge badge-tipo">${escapeHtml(occ.tipo)}</span></td>
        <td style="max-width: 320px; font-size: 0.85rem;" title="${escapeHtml(occ.descricao)}">
          ${escapeHtml(truncateText(occ.descricao, 80))}
        </td>
        <td><span class="badge" style="background: var(--primary-50); color: var(--primary-800); font-weight: 700;">#${num}</span></td>
        <td style="font-size: 0.8rem; color: var(--text-secondary);">${escapeHtml(occ.criadoPor || "Admin")}</td>
        <td style="text-align: right; white-space: nowrap;">
          <button class="btn btn-outline btn-sm btn-action-edit-occ" data-id="${occ.id}" title="Editar Ocorrência">
            ✏️ Editar
          </button>
        </td>
      </tr>
    `;
  }).join("");

  tbody.querySelectorAll(".btn-action-edit-occ").forEach((btn) => {
    btn.addEventListener("click", () => {
      const occ = allOccurrences.find((o) => o.id === btn.dataset.id);
      if (occ) {
        openEditOccurrenceModal(occ);
      }
    });
  });
}

/**
 * Renderiza a Tabela da Aba de Encaminhamentos
 */
function renderEncaminhamentosTable() {
  const tbody = document.getElementById("encaminhamentos-table-tbody");
  if (!tbody) return;

  const search = (document.getElementById("enc-search-input")?.value || "").toLowerCase().trim();

  const activeStudentIds = new Set(allStudents.map((s) => s.id));
  let list = allEncaminhamentos.filter((enc) => activeStudentIds.has(enc.studentId));

  if (search) {
    list = list.filter((enc) => 
      enc.studentNome?.toLowerCase().includes(search) || 
      enc.observacoes?.toLowerCase().includes(search) ||
      enc.tipoEncaminhamento?.toLowerCase().includes(search)
    );
  }

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-muted); padding: 2rem;">Nenhum encaminhamento registrado até o momento.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map((enc) => {
    const formattedDate = formatDate(enc.dataHora);
    return `
      <tr>
        <td style="white-space: nowrap; font-size: 0.825rem;">${formattedDate}</td>
        <td><strong>${escapeHtml(enc.studentNome)}</strong></td>
        <td>${escapeHtml(enc.turma)}</td>
        <td><span class="badge" style="background: var(--success-50); color: var(--success-600); border: 1px solid var(--success-100);">${escapeHtml(enc.tipoEncaminhamento)}</span></td>
        <td style="max-width: 350px; font-size: 0.85rem;" title="${escapeHtml(enc.observacoes)}">
          ${escapeHtml(truncateText(enc.observacoes, 90))}
        </td>
        <td style="font-size: 0.8rem;">${escapeHtml(enc.responsavelAtendimento || "Equipe Pedagógica")}</td>
        <td><span class="badge" style="background: var(--info-100); color: var(--info-600);">#${enc.encaminhamentoNumero || 1}</span></td>
      </tr>
    `;
  }).join("");
}

/**
 * Atualiza os contadores de cards de métricas
 */
function updateMetrics() {
  const totalStudentsEl = document.getElementById("stat-total-students");
  const totalOccurrencesEl = document.getElementById("stat-total-occurrences");
  const alertStudentsEl = document.getElementById("stat-alert-students");
  const totalEncaminhamentosEl = document.getElementById("stat-total-encaminhamentos");

  const activeStudentIds = new Set(allStudents.map((s) => s.id));
  const validOccCount = allOccurrences.filter((occ) => activeStudentIds.has(occ.studentId)).length;
  const validEncCount = allEncaminhamentos.filter((enc) => activeStudentIds.has(enc.studentId)).length;
  const alertCount = allStudents.filter(isStudentInAlert).length;

  if (totalStudentsEl) totalStudentsEl.textContent = allStudents.length;
  if (totalOccurrencesEl) totalOccurrencesEl.textContent = validOccCount;
  if (alertStudentsEl) alertStudentsEl.textContent = alertCount;
  if (totalEncaminhamentosEl) totalEncaminhamentosEl.textContent = validEncCount;
}

/**
 * Preenche o select de turmas para filtro
 */
function populateTurmasFilter() {
  const select = document.getElementById("alunos-filter-turma");
  if (!select) return;

  const currentVal = select.value;
  const turmas = [...new Set(allStudents.map((s) => s.turma).filter(Boolean))].sort();

  select.innerHTML = `<option value="">Todas as Turmas (${turmas.length})</option>` +
    turmas.map((t) => `<option value="${escapeHtml(t)}" ${t === currentVal ? "selected" : ""}>${escapeHtml(t)}</option>`).join("");
}

/**
 * Preenche o select de estudantes no modal de lançamento de ocorrência
 */
function populateStudentSelect(selectedStudentId = "") {
  const select = document.getElementById("occ-student-select");
  if (!select) return;

  const sortedStudents = [...allStudents].sort((a, b) => a.nome.localeCompare(b.nome));

  select.innerHTML = `<option value="">Selecione um estudante cadastrado...</option>` +
    sortedStudents.map((st) => `
      <option value="${st.id}" ${st.id === selectedStudentId ? "selected" : ""}>
        ${escapeHtml(st.nome)} - ${escapeHtml(st.turma)} (${st.totalOccurrences || 0} ocorrência(s) / ${st.totalEncaminhamentos || 0} encaminhamento(s))
      </option>
    `).join("");
}

function attachTableActionEvents(container) {
  container.querySelectorAll(".btn-action-encaminhar").forEach((btn) => {
    btn.addEventListener("click", () => {
      openEncaminhamentoModal(btn.dataset.id, btn.dataset.nome, btn.dataset.turma);
    });
  });

  container.querySelectorAll(".btn-action-view-profile").forEach((btn) => {
    btn.addEventListener("click", () => {
      openStudentProfile(btn.dataset.id);
    });
  });

  container.querySelectorAll(".btn-action-add-occ-student").forEach((btn) => {
    btn.addEventListener("click", () => {
      openNewOccurrenceModal(btn.dataset.id);
    });
  });
}

// ==========================================================================
// GESTÃO DE MODAIS E FICHA INDIVIDUAL (TIMELINE)
// ==========================================================================

function openNewOccurrenceModal(preSelectedStudentId = "") {
  document.getElementById("form-occurrence")?.reset();
  document.getElementById("occ-id").value = "";
  populateStudentSelect(preSelectedStudentId);
  if (preSelectedStudentId) {
    document.getElementById("occ-student-select").value = preSelectedStudentId;
  }
  document.getElementById("occ-datetime").value = "";
  document.getElementById("modal-occurrence-title").textContent = "Registrar Ocorrência";
  document.getElementById("btn-submit-occ").textContent = "Confirmar Ocorrência";
  document.getElementById("occ-student-select").disabled = false;
  openModal("modal-occurrence");
}

function openEditOccurrenceModal(occ, studentIdContext = null) {
  if (!occ) return;
  
  if (studentIdContext) {
    currentProfileStudentId = studentIdContext;
  }

  document.getElementById("occ-id").value = occ.id;
  populateStudentSelect(occ.studentId);
  document.getElementById("occ-student-select").value = occ.studentId;
  document.getElementById("occ-tipo").value = occ.tipo || "Indisciplina";
  
  if (occ.dataHora) {
    const d = occ.dataHora.toDate ? occ.dataHora.toDate() : new Date(occ.dataHora);
    const pad = (n) => String(n).padStart(2, "0");
    const localIso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    document.getElementById("occ-datetime").value = localIso;
  } else {
    document.getElementById("occ-datetime").value = "";
  }

  document.getElementById("occ-descricao").value = occ.descricao || "";
  document.getElementById("modal-occurrence-title").textContent = "Editar Ocorrência";
  document.getElementById("btn-submit-occ").textContent = "Salvar Alterações";
  document.getElementById("occ-student-select").disabled = true;

  openModal("modal-occurrence");
}

function setupModals() {
  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeModal(btn.dataset.close);
    });
  });

  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) {
        backdrop.classList.remove("show");
      }
    });
  });

  document.getElementById("btn-quick-new-student")?.addEventListener("click", () => {
    document.getElementById("form-student")?.reset();
    document.getElementById("student-id").value = "";
    document.getElementById("modal-student-title").textContent = "Cadastrar Novo Estudante";
    openModal("modal-student");
  });

  document.getElementById("btn-modal-add-student")?.addEventListener("click", () => {
    document.getElementById("form-student")?.reset();
    document.getElementById("student-id").value = "";
    document.getElementById("modal-student-title").textContent = "Cadastrar Novo Estudante";
    openModal("modal-student");
  });

  document.getElementById("btn-quick-new-occ")?.addEventListener("click", () => {
    openNewOccurrenceModal();
  });

  document.getElementById("btn-modal-add-occ")?.addEventListener("click", () => {
    openNewOccurrenceModal();
  });

  document.getElementById("btn-print-profile")?.addEventListener("click", () => {
    window.print();
  });

  document.getElementById("btn-export-excel")?.addEventListener("click", exportStudentsReportToExcel);
  document.getElementById("btn-export-excel-dashboard")?.addEventListener("click", exportStudentsReportToExcel);
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add("show");
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove("show");
}

/**
 * Abre o Modal de Encaminhamento com o estudante pré-selecionado
 */
function openEncaminhamentoModal(studentId, studentName, turma) {
  document.getElementById("form-encaminhamento")?.reset();
  document.getElementById("enc-student-id").value = studentId;
  document.getElementById("enc-student-name-display").textContent = studentName;
  document.getElementById("enc-student-turma-display").textContent = turma;
  
  const currentUser = getCurrentUser();
  if (currentUser && document.getElementById("enc-responsavel")) {
    const formattedName = getUserFormattedName(currentUser);
    document.getElementById("enc-responsavel").value = `Coordenação (${formattedName})`;
  }

  openModal("modal-encaminhamento");
}

/**
 * Abre e renderiza a Ficha Completa do Estudante (Timeline)
 */
async function openStudentProfile(studentId) {
  currentProfileStudentId = studentId;
  const contentEl = document.getElementById("student-profile-content");
  if (!contentEl) return;

  contentEl.innerHTML = `<div style="text-align:center; padding: 2rem; color: var(--text-muted);">Carregando histórico do estudante...</div>`;
  openModal("modal-student-profile");

  try {
    const history = await getStudentFullTimeline(studentId);
    if (!history) {
      contentEl.innerHTML = `<p>Estudante não encontrado.</p>`;
      return;
    }

    const { student, events, occurrences, totalOccurrences, totalEncaminhamentos } = history;
    const inAlert = isStudentInAlert(student);

    contentEl.innerHTML = `
      <div class="student-profile-header">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
          <div>
            <h2 style="font-size: 1.5rem; color: var(--primary-900);">${escapeHtml(student.nome)}</h2>
            <p style="color: var(--text-secondary); font-size: 0.9rem;">
              Turma: <strong>${escapeHtml(student.turma)}</strong> | Coordenador: <strong>${escapeHtml(student.coordenador)}</strong>
            </p>
          </div>
          <div style="text-align: right;">
            <span class="badge ${inAlert ? 'badge-strikes-3' : 'badge-strikes-0'}" style="font-size: 0.85rem; padding: 0.4rem 0.8rem;">
              ${inAlert ? '🚨 ALERTA DE ENCAMINHAMENTO' : '✅ SITUAÇÃO REGULAR'}
            </span>
          </div>
        </div>

        <div style="display: flex; gap: 0.5rem; margin-top: 0.85rem; flex-wrap: wrap;">
          ${student.possuiLaudo ? `<span class="badge badge-laudo">📋 Possui Laudo Médico/Pedagógico</span>` : ""}
          ${student.possuiTutor ? `<span class="badge badge-tutor">👤 Possui Tutor de Apoio</span>` : ""}
          <span class="badge" style="background: white; border: 1px solid var(--border-light);">Total de Ocorrências: ${totalOccurrences}</span>
          <span class="badge" style="background: var(--success-50); color: var(--success-600); border: 1px solid var(--success-100);">Encaminhamentos Realizados: ${totalEncaminhamentos}</span>
        </div>
      </div>

      <h4 style="margin-bottom: 0.75rem; font-size: 1.1rem; color: var(--primary-800);">
        📜 Linha do Tempo e Histórico de Eventos
      </h4>

      ${events.length === 0 ? `
        <div style="padding: 1.5rem; text-align: center; color: var(--text-muted); background: var(--bg-body); border-radius: var(--radius-md);">
          Nenhuma ocorrência ou encaminhamento registrado para este estudante.
        </div>
      ` : `
        <div class="timeline">
          ${events.map((evt) => {
            const isEnc = evt.eventType === "encaminhamento";
            const dateStr = formatDate(evt.timestamp);
            return `
              <div class="timeline-item ${isEnc ? 'encaminhamento' : ''}">
                <div class="timeline-marker"></div>
                <div class="timeline-content ${isEnc ? 'encaminhamento-box' : ''}">
                  <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.5rem; margin-bottom: 0.35rem;">
                    <div>
                      <div class="timeline-date">${dateStr} • Registrado por: ${escapeHtml(evt.author || 'Admin')}</div>
                      <div style="font-weight: 700; font-size: 0.95rem; color: ${isEnc ? 'var(--success-600)' : 'var(--primary-900)'};">
                        ${isEnc ? '✅ ' : '⚠️ '}${escapeHtml(evt.title)}
                      </div>
                    </div>
                    ${!isEnc ? `
                      <button class="btn btn-outline btn-sm btn-timeline-edit-occ" data-id="${evt.id}" style="padding: 0.2rem 0.6rem; font-size: 0.775rem;" title="Editar Ocorrência">
                        ✏️ Editar
                      </button>
                    ` : ""}
                  </div>
                  <p style="font-size: 0.875rem; color: var(--text-main); white-space: pre-wrap;">${escapeHtml(evt.description)}</p>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `}
    `;

    // Eventos de edição de ocorrência diretamente pela timeline da ficha
    contentEl.querySelectorAll(".btn-timeline-edit-occ").forEach((btn) => {
      btn.addEventListener("click", () => {
        const foundEvt = events.find((e) => e.id === btn.dataset.id);
        const occ = foundEvt?.raw || allOccurrences.find((o) => o.id === btn.dataset.id);
        if (occ) {
          openEditOccurrenceModal(occ, studentId);
        }
      });
    });
  } catch (err) {
    contentEl.innerHTML = `<div style="color: var(--danger-600);">Erro ao carregar histórico: ${err.message}</div>`;
  }
}

// ==========================================================================
// FORMULÁRIOS & SUBMISSIONS
// ==========================================================================

function setupForms() {
  const loginForm = document.getElementById("login-form");
  const loginErrorBox = document.getElementById("login-error-box");
  const btnSubmitLogin = document.getElementById("btn-submit-login");

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email")?.value.trim();
    const password = document.getElementById("login-password")?.value;

    if (loginErrorBox) loginErrorBox.style.display = "none";
    if (btnSubmitLogin) {
      btnSubmitLogin.disabled = true;
      btnSubmitLogin.innerHTML = `<span>Autenticando...</span>`;
    }

    try {
      await loginAdmin(email, password);
    } catch (err) {
      if (loginErrorBox) {
        loginErrorBox.textContent = err.message;
        loginErrorBox.style.display = "block";
      }
    } finally {
      if (btnSubmitLogin) {
        btnSubmitLogin.disabled = false;
        btnSubmitLogin.innerHTML = `<span>Entrar no Sistema</span>`;
      }
    }
  });

  document.getElementById("btn-enter-demo")?.addEventListener("click", () => {
    if (loginErrorBox) loginErrorBox.style.display = "none";
    loginDemo();
  });

  document.getElementById("btn-reset-demo")?.addEventListener("click", () => {
    resetDemoState();
    showToast("Dados de demonstração restaurados para o estado inicial.", "success");
  });

  document.getElementById("btn-logout")?.addEventListener("click", async () => {
    if (confirm("Deseja realmente sair do sistema?")) {
      await logoutAdmin();
      showToast("Sessão encerrada com sucesso.", "success");
    }
  });

  // Cadastro / Edição de Estudante
  const studentForm = document.getElementById("form-student");
  studentForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const studentId = document.getElementById("student-id")?.value;
    const nome = document.getElementById("student-nome")?.value;
    const turma = document.getElementById("student-turma")?.value;
    const coordenador = document.getElementById("student-coordenador")?.value;
    const possuiLaudo = document.getElementById("student-laudo")?.checked;
    const possuiTutor = document.getElementById("student-tutor")?.checked;

    try {
      if (studentId) {
        await updateStudent(studentId, { nome, turma, coordenador, possuiLaudo, possuiTutor });
        showToast(`Dados do estudante "${nome}" atualizados com sucesso!`, "success");
      } else {
        await addStudent({ nome, turma, coordenador, possuiLaudo, possuiTutor });
        showToast(`Estudante "${nome}" cadastrado com sucesso!`, "success");
      }
      closeModal("modal-student");
      studentForm.reset();
      document.getElementById("student-id").value = "";
    } catch (err) {
      showToast("Erro ao salvar estudante: " + err.message, "danger");
    }
  });

  // Registro / Edição de Ocorrência
  const occForm = document.getElementById("form-occurrence");
  occForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const occId = document.getElementById("occ-id")?.value;
    const studentId = document.getElementById("occ-student-select")?.value;
    const tipo = document.getElementById("occ-tipo")?.value;
    const datetime = document.getElementById("occ-datetime")?.value;
    const descricao = document.getElementById("occ-descricao")?.value;
    const currentUser = getCurrentUser();
    const authorName = currentUser ? getUserFormattedName(currentUser) : "Administrador";

    if (!studentId && !occId) {
      showToast("Por favor, selecione um estudante.", "warning");
      return;
    }

    try {
      if (occId) {
        await updateOccurrence(occId, {
          tipo,
          descricao,
          dataHoraPersonalizada: datetime || null
        });
        showToast("Ocorrência atualizada com sucesso!", "success");
        if (currentProfileStudentId) {
          await openStudentProfile(currentProfileStudentId);
        }
      } else {
        const occ = await addOccurrence({
          studentId,
          tipo,
          descricao,
          dataHoraPersonalizada: datetime || null,
          criadoPor: authorName
        });

        if (occ.isAlertTriggered) {
          showToast(`⚠️ ATENÇÃO: ${occ.studentNome} atingiu limite de ocorrências e entrou em ALERTA DE ENCAMINHAMENTO!`, "danger");
        } else {
          showToast(`Ocorrência #${occ.occurrenceNumber} registrada com sucesso.`, "success");
        }
      }

      closeModal("modal-occurrence");
      occForm.reset();
      document.getElementById("occ-id").value = "";
      document.getElementById("occ-student-select").disabled = false;
    } catch (err) {
      showToast("Erro ao salvar ocorrência: " + err.message, "danger");
    }
  });

  // Registro de Encaminhamento
  const encForm = document.getElementById("form-encaminhamento");
  encForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const studentId = document.getElementById("enc-student-id")?.value;
    const tipoEncaminhamento = document.getElementById("enc-tipo")?.value;
    const responsavelAtendimento = document.getElementById("enc-responsavel")?.value;
    const observacoes = document.getElementById("enc-observacoes")?.value;

    try {
      await addEncaminhamento({
        studentId,
        tipoEncaminhamento,
        observacoes,
        responsavelAtendimento
      });

      closeModal("modal-encaminhamento");
      encForm.reset();
      showToast("✅ Encaminhamento registrado com sucesso! O estudante saiu do status de alerta.", "success");
    } catch (err) {
      showToast("Erro ao salvar encaminhamento: " + err.message, "danger");
    }
  });
}

// ==========================================================================
// CONTROLE DE ABAS E FILTROS
// ==========================================================================

function setupTabs() {
  const tabButtons = document.querySelectorAll(".tab-btn");
  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetTab = btn.dataset.tab;
      
      tabButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      document.querySelectorAll(".tab-panel").forEach((panel) => {
        panel.classList.remove("active");
      });

      const activePanel = document.getElementById(`tab-${targetTab}`);
      if (activePanel) activePanel.classList.add("active");
    });
  });
}

function setupFilters() {
  document.getElementById("dashboard-search")?.addEventListener("input", renderDashboardRanking);
  document.getElementById("alunos-search-input")?.addEventListener("input", renderStudentsTable);
  document.getElementById("alunos-filter-turma")?.addEventListener("change", renderStudentsTable);
  document.getElementById("occ-search-input")?.addEventListener("input", renderOccurrencesTable);
  document.getElementById("occ-filter-tipo")?.addEventListener("change", renderOccurrencesTable);
  document.getElementById("enc-search-input")?.addEventListener("input", renderEncaminhamentosTable);
}

// ==========================================================================
// UTILITÁRIOS E FEEDBACK
// ==========================================================================

export function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(100%)";
    toast.style.transition = "all 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function formatDate(timestamp) {
  if (!timestamp) return "---";
  try {
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch (e) {
    return "---";
  }
}

function truncateText(str, maxLength = 80) {
  if (!str) return "";
  return str.length > maxLength ? str.substring(0, maxLength) + "..." : str;
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ==========================================================================
// EXPORTAÇÃO DE RELATÓRIO PARA EXCEL (.CSV FORMATADO COM UTF-8 BOM)
// ==========================================================================

/**
 * Gera e baixa uma planilha de Excel com os dados consolidados de estudantes, ocorrências e encaminhamentos
 */
export function exportStudentsReportToExcel() {
  if (!allStudents || allStudents.length === 0) {
    showToast("Nenhum estudante cadastrado para exportar.", "warning");
    return;
  }

  const headers = [
    "Nome do Estudante",
    "Turma / Série",
    "Coordenador Responsável",
    "Possui Laudo",
    "Possui Tutor",
    "Total de Ocorrências",
    "Total de Encaminhamentos",
    "Ocorrências no Ciclo Atual",
    "Status de Alerta",
    "Data do Último Encaminhamento"
  ];

  const rows = allStudents.map((st) => {
    const inAlert = isStudentInAlert(st);
    const totalEnc = Number(st.totalEncaminhamentos || 0);
    const totalOcc = Number(st.totalOccurrences || 0);
    const activeOcc = Number(st.activeOccurrences !== undefined ? st.activeOccurrences : (st.activeStrikes || 0));
    const lastEncDate = formatDate(st.lastEncaminhamentoAt);

    return [
      `"${(st.nome || "").replace(/"/g, '""')}"`,
      `"${(st.turma || "").replace(/"/g, '""')}"`,
      `"${(st.coordenador || "").replace(/"/g, '""')}"`,
      st.possuiLaudo ? "Sim" : "Não",
      st.possuiTutor ? "Sim" : "Não",
      totalOcc,
      totalEnc,
      activeOcc,
      inAlert ? "Pendente de Encaminhamento" : "Regular",
      `"${lastEncDate}"`
    ].join(";");
  });

  // \uFEFF adiciona o Byte Order Mark (BOM) UTF-8 para o Excel reconhecer acentuação e cedilha automaticamente
  const csvContent = "\uFEFF" + [headers.join(";"), ...rows].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  
  const now = new Date();
  const dateStr = now.toISOString().split("T")[0];
  const filename = `Relatorio_EduTrack_Estudantes_${dateStr}.csv`;

  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  showToast(`📊 Planilha Excel (${filename}) exportada com sucesso!`, "success");
}
