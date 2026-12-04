// ==========================================================================
// MÓDULO DE BANCO DE DADOS FIRESTORE + SUPORTE AO MODO DEMONSTRAÇÃO
// Gerenciamento de Estudantes, Ocorrências e Encaminhamentos Pedagógicos
// ==========================================================================

import {
  db,
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp
} from "./firebase-config.js";
import { isDemoMode } from "./auth.js";
import { createInitialDemoState } from "./demo-data.js";

// ==========================================================================
// STORE REATIVO EM MEMÓRIA PARA MODO DEMONSTRAÇÃO
// ==========================================================================

let demoState = null;
const demoListeners = {
  students: new Set(),
  occurrences: new Set(),
  encaminhamentos: new Set()
};

function makeDemoTimestamp(dateInput = null) {
  const d = dateInput ? new Date(dateInput) : new Date();
  return {
    seconds: Math.floor(d.getTime() / 1000),
    toDate: () => new Date(d.getTime())
  };
}

function ensureDemoState() {
  if (!demoState) {
    demoState = createInitialDemoState();
  }
  return demoState;
}

export function resetDemoState() {
  demoState = createInitialDemoState();
  notifyDemoListeners();
}

function notifyDemoListeners() {
  if (!demoState) return;
  const sortedStudents = [...demoState.students].sort((a, b) => a.nome.localeCompare(b.nome));
  const sortedOccurrences = [...demoState.occurrences].sort(
    (a, b) => (b.dataHora?.seconds || 0) - (a.dataHora?.seconds || 0)
  );
  const sortedEncaminhamentos = [...demoState.encaminhamentos].sort(
    (a, b) => (b.dataHora?.seconds || 0) - (a.dataHora?.seconds || 0)
  );

  demoListeners.students.forEach((cb) => cb(sortedStudents));
  demoListeners.occurrences.forEach((cb) => cb(sortedOccurrences));
  demoListeners.encaminhamentos.forEach((cb) => cb(sortedEncaminhamentos));
}

// ==========================================================================
// OPERAÇÕES COM ESTUDANTES
// ==========================================================================

/**
 * Cadastra um novo estudante
 */
export async function addStudent({ nome, turma, coordenador, possuiLaudo, possuiTutor }) {
  if (isDemoMode()) {
    const state = ensureDemoState();
    const now = makeDemoTimestamp();
    const student = {
      id: `demo-st-${Date.now()}`,
      nome: nome.trim(),
      turma: turma.trim(),
      coordenador: coordenador.trim(),
      possuiLaudo: Boolean(possuiLaudo),
      possuiTutor: Boolean(possuiTutor),
      activeOccurrences: 0,
      totalOccurrences: 0,
      totalEncaminhamentos: 0,
      status: "normal",
      lastEncaminhamentoAt: null,
      createdAt: now,
      updatedAt: now
    };
    state.students.push(student);
    notifyDemoListeners();
    return student;
  }

  if (!db) throw new Error("Firestore não inicializado.");

  const studentData = {
    nome: nome.trim(),
    turma: turma.trim(),
    coordenador: coordenador.trim(),
    possuiLaudo: Boolean(possuiLaudo),
    possuiTutor: Boolean(possuiTutor),
    activeOccurrences: 0,
    totalOccurrences: 0,
    totalEncaminhamentos: 0,
    status: "normal", // "normal" | "alerta_encaminhamento"
    lastEncaminhamentoAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  const docRef = await addDoc(collection(db, "students"), studentData);
  return { id: docRef.id, ...studentData };
}

/**
 * Atualiza os dados de um estudante
 */
export async function updateStudent(studentId, data) {
  if (isDemoMode()) {
    const state = ensureDemoState();
    const idx = state.students.findIndex((s) => s.id === studentId);
    if (idx === -1) throw new Error("Estudante não encontrado.");
    state.students[idx] = {
      ...state.students[idx],
      ...data,
      nome: data.nome ? data.nome.trim() : state.students[idx].nome,
      turma: data.turma ? data.turma.trim() : state.students[idx].turma,
      coordenador: data.coordenador ? data.coordenador.trim() : state.students[idx].coordenador,
      updatedAt: makeDemoTimestamp()
    };
    notifyDemoListeners();
    return;
  }

  if (!db) throw new Error("Firestore não inicializado.");
  const docRef = doc(db, "students", studentId);
  const updateData = {
    ...data,
    updatedAt: serverTimestamp()
  };
  await updateDoc(docRef, updateData);
}

/**
 * Exclui um estudante do sistema e remove em cascata todas as suas ocorrências e encaminhamentos
 */
export async function deleteStudent(studentId) {
  if (isDemoMode()) {
    const state = ensureDemoState();
    state.students = state.students.filter((s) => s.id !== studentId);
    state.occurrences = state.occurrences.filter((o) => o.studentId !== studentId);
    state.encaminhamentos = state.encaminhamentos.filter((e) => e.studentId !== studentId);
    notifyDemoListeners();
    return;
  }

  if (!db) throw new Error("Firestore não inicializado.");

  // 1. Exclui o documento do estudante
  const docRef = doc(db, "students", studentId);
  await deleteDoc(docRef);

  // 2. Busca e exclui todas as ocorrências vinculadas a este estudante
  try {
    const qOcc = query(collection(db, "occurrences"), where("studentId", "==", studentId));
    const occSnapshot = await getDocs(qOcc);
    const deleteOccPromises = [];
    occSnapshot.forEach((docSnap) => {
      deleteOccPromises.push(deleteDoc(doc(db, "occurrences", docSnap.id)));
    });
    await Promise.all(deleteOccPromises);
  } catch (err) {
    console.error("Erro ao excluir ocorrências vinculadas:", err);
  }

  // 3. Busca e exclui todos os encaminhamentos vinculados a este estudante
  try {
    const qEnc = query(collection(db, "encaminhamentos"), where("studentId", "==", studentId));
    const encSnapshot = await getDocs(qEnc);
    const deleteEncPromises = [];
    encSnapshot.forEach((docSnap) => {
      deleteEncPromises.push(deleteDoc(doc(db, "encaminhamentos", docSnap.id)));
    });
    await Promise.all(deleteEncPromises);
  } catch (err) {
    console.error("Erro ao excluir encaminhamentos vinculados:", err);
  }
}

/**
 * Limpa registros órfãos de ocorrências e encaminhamentos cujos estudantes já foram excluídos
 */
export async function purgeOrphanedRecords() {
  if (isDemoMode() || !db) return;

  try {
    const studentsSnap = await getDocs(collection(db, "students"));
    const activeStudentIds = new Set();
    studentsSnap.forEach((d) => activeStudentIds.add(d.id));

    const occSnap = await getDocs(collection(db, "occurrences"));
    const deleteOccPromises = [];
    occSnap.forEach((d) => {
      const data = d.data();
      if (!data.studentId || !activeStudentIds.has(data.studentId)) {
        deleteOccPromises.push(deleteDoc(doc(db, "occurrences", d.id)));
      }
    });
    if (deleteOccPromises.length > 0) {
      await Promise.all(deleteOccPromises);
      console.log(`🧹 ${deleteOccPromises.length} ocorrência(s) órfã(s) removida(s).`);
    }

    const encSnap = await getDocs(collection(db, "encaminhamentos"));
    const deleteEncPromises = [];
    encSnap.forEach((d) => {
      const data = d.data();
      if (!data.studentId || !activeStudentIds.has(data.studentId)) {
        deleteEncPromises.push(deleteDoc(doc(db, "encaminhamentos", d.id)));
      }
    });
    if (deleteEncPromises.length > 0) {
      await Promise.all(deleteEncPromises);
      console.log(`🧹 ${deleteEncPromises.length} encaminhamento(s) órfão(s) removido(s).`);
    }
  } catch (err) {
    console.error("Erro ao purgar registros órfãos:", err);
  }
}

/**
 * Obtém um estudante específico pelo ID
 */
export async function getStudentById(studentId) {
  if (isDemoMode()) {
    const state = ensureDemoState();
    return state.students.find((s) => s.id === studentId) || null;
  }

  if (!db) throw new Error("Firestore não inicializado.");
  const docRef = doc(db, "students", studentId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return { id: docSnap.id, ...docSnap.data() };
  }
  return null;
}

/**
 * Ouvinte em tempo real da lista de estudantes
 */
export function listenToStudents(callback) {
  if (isDemoMode()) {
    ensureDemoState();
    demoListeners.students.add(callback);
    notifyDemoListeners();
    return () => demoListeners.students.delete(callback);
  }

  if (!db) return () => {};

  const q = query(collection(db, "students"), orderBy("nome", "asc"));
  return onSnapshot(q, (snapshot) => {
    const students = [];
    snapshot.forEach((doc) => {
      students.push({ id: doc.id, ...doc.data() });
    });
    callback(students);
  }, (error) => {
    console.error("Erro ao escutar estudantes:", error);
  });
}

// ==========================================================================
// OPERAÇÕES COM OCORRÊNCIAS
// ==========================================================================

/**
 * Registra uma nova ocorrência para o estudante e atualiza o estado de alerta
 */
export async function addOccurrence({
  studentId,
  tipo,
  descricao,
  dataHoraPersonalizada = null,
  criadoPor = "Administrador"
}) {
  if (isDemoMode()) {
    const state = ensureDemoState();
    const student = state.students.find((s) => s.id === studentId);
    if (!student) throw new Error("Estudante não encontrado.");

    const totalEnc = Number(student.totalEncaminhamentos || 0);
    const currentActive = Number(student.activeOccurrences || 0);
    const newActiveOccurrences = currentActive + 1;
    const newTotalOccurrences = Number(student.totalOccurrences || 0) + 1;
    const isAlertTriggered = totalEnc === 0 ? newActiveOccurrences >= 3 : newActiveOccurrences >= 1;

    const occurrenceData = {
      id: `demo-occ-${Date.now()}`,
      studentId,
      studentNome: student.nome,
      turma: student.turma,
      tipo: tipo || "Indisciplina",
      descricao: descricao.trim(),
      dataHora: makeDemoTimestamp(dataHoraPersonalizada),
      criadoPor,
      occurrenceNumber: newTotalOccurrences,
      activeOccNumber: newActiveOccurrences,
      createdAt: makeDemoTimestamp()
    };

    state.occurrences.unshift(occurrenceData);
    student.activeOccurrences = newActiveOccurrences;
    student.totalOccurrences = newTotalOccurrences;
    student.status = isAlertTriggered ? "alerta_encaminhamento" : "normal";
    student.updatedAt = makeDemoTimestamp();

    notifyDemoListeners();
    return { isAlertTriggered, ...occurrenceData };
  }

  if (!db) throw new Error("Firestore não inicializado.");

  const student = await getStudentById(studentId);
  if (!student) throw new Error("Estudante não encontrado.");

  const totalEnc = Number(student.totalEncaminhamentos || 0);
  const currentActiveOccurrences = Number(student.activeOccurrences !== undefined ? student.activeOccurrences : (student.activeStrikes || 0));
  const newActiveOccurrences = currentActiveOccurrences + 1;
  const newTotalOccurrences = Number(student.totalOccurrences || 0) + 1;

  // REGRA DE ALERTA:
  // - 1º Ciclo (0 encaminhamentos prévios): entra em alerta ao atingir 3 ocorrências ativas
  // - Ciclos posteriores (>= 1 encaminhamento já realizado): entra em alerta a CADA nova ocorrência (4ª, 5ª, etc.)
  const isAlertTriggered = totalEnc === 0 ? (newActiveOccurrences >= 3) : (newActiveOccurrences >= 1);

  const dataHora = dataHoraPersonalizada
    ? Timestamp.fromDate(new Date(dataHoraPersonalizada))
    : Timestamp.now();

  const occurrenceData = {
    studentId,
    studentNome: student.nome,
    turma: student.turma,
    tipo: tipo || "Indisciplina",
    descricao: descricao.trim(),
    dataHora,
    criadoPor,
    occurrenceNumber: newTotalOccurrences,
    activeOccNumber: newActiveOccurrences,
    createdAt: serverTimestamp()
  };

  const occRef = await addDoc(collection(db, "occurrences"), occurrenceData);

  const studentRef = doc(db, "students", studentId);
  await updateDoc(studentRef, {
    activeOccurrences: newActiveOccurrences,
    totalOccurrences: newTotalOccurrences,
    status: isAlertTriggered ? "alerta_encaminhamento" : "normal",
    updatedAt: serverTimestamp()
  });

  return { id: occRef.id, isAlertTriggered, ...occurrenceData };
}

/**
 * Ouvinte em tempo real da lista geral de ocorrências
 */
export function listenToOccurrences(callback) {
  if (isDemoMode()) {
    ensureDemoState();
    demoListeners.occurrences.add(callback);
    notifyDemoListeners();
    return () => demoListeners.occurrences.delete(callback);
  }

  if (!db) return () => {};

  const q = query(collection(db, "occurrences"), orderBy("dataHora", "desc"), limit(100));
  return onSnapshot(q, (snapshot) => {
    const occurrences = [];
    snapshot.forEach((doc) => {
      occurrences.push({ id: doc.id, ...doc.data() });
    });
    callback(occurrences);
  }, (error) => {
    console.error("Erro ao escutar ocorrências:", error);
  });
}

/**
 * Atualiza os dados de uma ocorrência existente
 */
export async function updateOccurrence(occurrenceId, { tipo, descricao, dataHoraPersonalizada = null }) {
  if (isDemoMode()) {
    const state = ensureDemoState();
    const idx = state.occurrences.findIndex((o) => o.id === occurrenceId);
    if (idx === -1) throw new Error("Ocorrência não encontrada.");
    state.occurrences[idx] = {
      ...state.occurrences[idx],
      tipo: tipo || "Indisciplina",
      descricao: descricao.trim(),
      ...(dataHoraPersonalizada ? { dataHora: makeDemoTimestamp(dataHoraPersonalizada) } : {}),
      updatedAt: makeDemoTimestamp()
    };
    notifyDemoListeners();
    return state.occurrences[idx];
  }

  if (!db) throw new Error("Firestore não inicializado.");

  const occRef = doc(db, "occurrences", occurrenceId);
  const updateData = {
    tipo: tipo || "Indisciplina",
    descricao: descricao.trim(),
    updatedAt: serverTimestamp()
  };

  if (dataHoraPersonalizada) {
    updateData.dataHora = Timestamp.fromDate(new Date(dataHoraPersonalizada));
  }

  await updateDoc(occRef, updateData);
  return { id: occurrenceId, ...updateData };
}

/**
 * Busca ocorrências de um estudante específico
 */
export async function getOccurrencesByStudent(studentId) {
  if (isDemoMode()) {
    const state = ensureDemoState();
    return state.occurrences
      .filter((o) => o.studentId === studentId)
      .sort((a, b) => (b.dataHora?.seconds || 0) - (a.dataHora?.seconds || 0));
  }

  if (!db) throw new Error("Firestore não inicializado.");

  const q = query(
    collection(db, "occurrences"),
    where("studentId", "==", studentId)
  );

  const snapshot = await getDocs(q);
  const list = [];
  snapshot.forEach((doc) => {
    list.push({ id: doc.id, ...doc.data() });
  });

  return list.sort((a, b) => (b.dataHora?.seconds || 0) - (a.dataHora?.seconds || 0));
}

// ==========================================================================
// OPERAÇÕES COM ENCAMINHAMENTOS PEDAGÓGICOS
// ==========================================================================

/**
 * Registra um encaminhamento pedagógico e ZERA as ocorrências ativas pendentes
 */
export async function addEncaminhamento({
  studentId,
  tipoEncaminhamento,
  observacoes,
  responsavelAtendimento
}) {
  if (isDemoMode()) {
    const state = ensureDemoState();
    const student = state.students.find((s) => s.id === studentId);
    if (!student) throw new Error("Estudante não encontrado.");

    const newTotalEncaminhamentos = Number(student.totalEncaminhamentos || 0) + 1;
    const occurrencesAtivas = Number(student.activeOccurrences || 0);
    const now = makeDemoTimestamp();

    const encaminhamentoData = {
      id: `demo-enc-${Date.now()}`,
      studentId,
      studentNome: student.nome,
      turma: student.turma,
      tipoEncaminhamento: tipoEncaminhamento || "Orientação Pedagógica",
      observacoes: observacoes.trim(),
      responsavelAtendimento: responsavelAtendimento || "Equipe Pedagógica",
      encaminhamentoNumero: newTotalEncaminhamentos,
      occurrencesAtendidas: occurrencesAtivas,
      dataHora: now,
      createdAt: now
    };

    state.encaminhamentos.unshift(encaminhamentoData);
    student.activeOccurrences = 0;
    student.totalEncaminhamentos = newTotalEncaminhamentos;
    student.status = "normal";
    student.lastEncaminhamentoAt = now;
    student.updatedAt = now;

    notifyDemoListeners();
    return encaminhamentoData;
  }

  if (!db) throw new Error("Firestore não inicializado.");

  const student = await getStudentById(studentId);
  if (!student) throw new Error("Estudante não encontrado.");

  const newTotalEncaminhamentos = Number(student.totalEncaminhamentos || 0) + 1;
  const occurrencesAtivas = Number(student.activeOccurrences !== undefined ? student.activeOccurrences : (student.activeStrikes || 0));

  const encaminhamentoData = {
    studentId,
    studentNome: student.nome,
    turma: student.turma,
    tipoEncaminhamento: tipoEncaminhamento || "Orientação Pedagógica",
    observacoes: observacoes.trim(),
    responsavelAtendimento: responsavelAtendimento || "Equipe Pedagógica",
    encaminhamentoNumero: newTotalEncaminhamentos,
    occurrencesAtendidas: occurrencesAtivas,
    dataHora: Timestamp.now(),
    createdAt: serverTimestamp()
  };

  const encRef = await addDoc(collection(db, "encaminhamentos"), encaminhamentoData);

  const studentRef = doc(db, "students", studentId);
  await updateDoc(studentRef, {
    activeOccurrences: 0,
    totalEncaminhamentos: newTotalEncaminhamentos,
    status: "normal",
    lastEncaminhamentoAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  return { id: encRef.id, ...encaminhamentoData };
}

/**
 * Ouvinte em tempo real da lista de encaminhamentos
 */
export function listenToEncaminhamentos(callback) {
  if (isDemoMode()) {
    ensureDemoState();
    demoListeners.encaminhamentos.add(callback);
    notifyDemoListeners();
    return () => demoListeners.encaminhamentos.delete(callback);
  }

  if (!db) return () => {};

  const q = query(collection(db, "encaminhamentos"), orderBy("dataHora", "desc"), limit(100));
  return onSnapshot(q, (snapshot) => {
    const list = [];
    snapshot.forEach((doc) => {
      list.push({ id: doc.id, ...doc.data() });
    });
    callback(list);
  }, (error) => {
    console.error("Erro ao escutar encaminhamentos:", error);
  });
}

/**
 * Busca encaminhamentos de um estudante específico
 */
export async function getEncaminhamentosByStudent(studentId) {
  if (isDemoMode()) {
    const state = ensureDemoState();
    return state.encaminhamentos
      .filter((e) => e.studentId === studentId)
      .sort((a, b) => (b.dataHora?.seconds || 0) - (a.dataHora?.seconds || 0));
  }

  if (!db) throw new Error("Firestore não inicializado.");

  const q = query(
    collection(db, "encaminhamentos"),
    where("studentId", "==", studentId)
  );

  const snapshot = await getDocs(q);
  const list = [];
  snapshot.forEach((doc) => {
    list.push({ id: doc.id, ...doc.data() });
  });

  return list.sort((a, b) => (b.dataHora?.seconds || 0) - (a.dataHora?.seconds || 0));
}

// ==========================================================================
// HISTÓRICO UNIFICADO (TIMELINE) DO ESTUDANTE
// ==========================================================================

/**
 * Monta a timeline completa (ocorrências + encaminhamentos) em ordem cronológica
 */
export async function getStudentFullTimeline(studentId) {
  const [student, occurrences, encaminhamentos] = await Promise.all([
    getStudentById(studentId),
    getOccurrencesByStudent(studentId),
    getEncaminhamentosByStudent(studentId)
  ]);

  if (!student) return null;

  const events = [];

  occurrences.forEach((occ) => {
    events.push({
      id: occ.id,
      eventType: "ocorrencia",
      title: `Ocorrência: ${occ.tipo}`,
      description: occ.descricao,
      timestamp: occ.dataHora,
      author: occ.criadoPor,
      occurrenceNumber: occ.occurrenceNumber || occ.strikeNumber || 1,
      raw: occ
    });
  });

  encaminhamentos.forEach((enc) => {
    events.push({
      id: enc.id,
      eventType: "encaminhamento",
      title: `Encaminhamento: ${enc.tipoEncaminhamento}`,
      description: enc.observacoes,
      timestamp: enc.dataHora,
      author: enc.responsavelAtendimento || "Equipe Pedagógica",
      encaminhamentoNumero: enc.encaminhamentoNumero || 1,
      raw: enc
    });
  });

  events.sort((a, b) => {
    const timeA = a.timestamp?.seconds || 0;
    const timeB = b.timestamp?.seconds || 0;
    return timeB - timeA;
  });

  return {
    student,
    events,
    occurrences,
    totalOccurrences: occurrences.length,
    totalEncaminhamentos: encaminhamentos.length
  };
}
