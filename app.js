import { auth, db } from "./firebase.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  deleteUser,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  doc, getDoc, setDoc, updateDoc, getDocs, collection, query, where,
  writeBatch, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const PATIENT_DOMAIN = "@paciente.siime.invalid";
const PROFESSIONAL_DOMAIN = "@profissional.siime.invalid";

function digits(value) { return String(value || "").replace(/\D/g, ""); }
function formatCPF(value) {
  return digits(value).slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}
function cpfEmail(cpf) { return `${digits(cpf)}${PATIENT_DOMAIN}`; }
function crmEmail(crm) { return `crm.${digits(crm)}${PROFESSIONAL_DOMAIN}`; }
function validCPF(value) {
  const cpf = digits(value);
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(cpf[i]) * (10 - i);
  let rest = (sum * 10) % 11; if (rest === 10) rest = 0;
  if (rest !== Number(cpf[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(cpf[i]) * (11 - i);
  rest = (sum * 10) % 11; if (rest === 10) rest = 0;
  return rest === Number(cpf[10]);
}
function message(selector, text, type = "error") {
  const el = document.querySelector(selector);
  if (!el) return;
  el.textContent = text;
  el.className = `message ${type}`;
}
function friendlyError(error) {
  const code = error?.code || "";
  const messages = {
    "auth/email-already-in-use": "Este CPF/CRM já possui uma conta.",
    "auth/invalid-credential": "CPF/CRM ou senha incorretos.",
    "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
    "auth/too-many-requests": "Muitas tentativas. Aguarde um pouco e tente novamente.",
    "permission-denied": "Acesso não autorizado. Verifique as permissões do Firebase.",
    "unavailable": "Não foi possível conectar ao Firebase. Verifique sua internet."
  };
  return messages[code] || "Não foi possível concluir. Confira os dados e tente novamente.";
}
function waitForUser() {
  return new Promise(resolve => {
    const unsubscribe = onAuthStateChanged(auth, user => { unsubscribe(); resolve(user); });
  });
}
function randomToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}
function emergencyFields(patient) {
  return {
    ownerUid: patient.uid,
    name: patient.name,
    bloodType: patient.bloodType || "Não informado",
    allergies: patient.allergies || "Não informado",
    medications: patient.medications || "Não informado",
    conditions: patient.conditions || "Não informado",
    emergencyName: patient.emergencyName || "Não informado",
    emergencyPhone: patient.emergencyPhone || "Não informado",
    updatedAt: serverTimestamp()
  };
}
async function publishEmergency(patient) {
  let token = patient.emergencyToken;
  if (!token) {
    token = randomToken();
    await updateDoc(doc(db, "patients", patient.uid), { emergencyToken: token, updatedAt: serverTimestamp() });
    patient.emergencyToken = token;
  }
  await setDoc(doc(db, "emergencyPublic", token), emergencyFields(patient));
  return token;
}

function sidebarTemplate(role) {
  const professional = role === "professional";
  return `<aside class="sidebar">
    <div class="brand"><div class="brand-mark">+</div><div class="brand-name">SIIME</div></div>
    <nav class="side-nav">${professional ? `
      <a href="profissional.html" class="active"><span class="nav-icon">⌕</span>Pesquisar paciente</a>
      <a href="#" data-logout><span class="nav-icon">↗</span>Sair</a>` : `
      <a href="dashboard.html" data-nav="dashboard"><span class="nav-icon">⌂</span>Início</a>
      <a href="ficha.html" data-nav="ficha"><span class="nav-icon">▤</span>Minha ficha</a>
      <a href="qr.html" data-nav="qr"><span class="nav-icon">▦</span>QR Emergência</a>
      <a href="#" data-logout><span class="nav-icon">↗</span>Sair</a>`}</nav>
    <div class="sidebar-footer">${professional ? "Área profissional — demonstração" : "Sistema Integrado de Informações Médicas"}</div>
  </aside>`;
}
function setupLayout(role, active) {
  const mount = document.querySelector("#sidebarMount");
  if (mount) mount.innerHTML = sidebarTemplate(role);
  const menu = document.querySelector("[data-mobile-menu]");
  const sidebar = document.querySelector(".sidebar");
  if (menu && sidebar) {
    menu.addEventListener("click", () => sidebar.classList.toggle("open"));
    document.addEventListener("click", event => {
      if (innerWidth <= 900 && sidebar.classList.contains("open") && !sidebar.contains(event.target) && event.target !== menu) sidebar.classList.remove("open");
    });
  }
  document.querySelectorAll("[data-logout]").forEach(link => link.addEventListener("click", async event => {
    event.preventDefault(); await signOut(auth); location.href = "login.html";
  }));
  if (active) document.querySelector(`[data-nav="${active}"]`)?.classList.add("active");
}
function infoRow(label, value) {
  return `<div class="info-row"><strong>${escapeHTML(label)}</strong><span>${escapeHTML(value || "-")}</span></div>`;
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[c]);
}
function formatDate(value) {
  if (!value) return "-";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}
function inputField(label, name, value, type = "text", required = false) {
  return `<div class="field"><label for="${name}">${escapeHTML(label)}</label><input id="${name}" name="${name}" type="${type}" value="${escapeHTML(value)}" ${required ? "required" : ""}></div>`;
}
function textField(label, name, value) {
  return `<div class="field span-2"><label for="${name}">${escapeHTML(label)}</label><textarea id="${name}" name="${name}">${escapeHTML(value)}</textarea></div>`;
}
async function requirePatient() {
  const user = await waitForUser();
  if (!user) { location.replace("login.html"); return null; }
  const snap = await getDoc(doc(db, "patients", user.uid));
  if (!snap.exists()) { await signOut(auth); location.replace("login.html"); return null; }
  return { uid: user.uid, ...snap.data() };
}
async function requireProfessional() {
  const user = await waitForUser();
  if (!user) { location.replace("profissional-login.html"); return null; }
  const snap = await getDoc(doc(db, "professionals", user.uid));
  if (!snap.exists() || snap.data().role !== "professional") {
    await signOut(auth); location.replace("profissional-login.html"); return null;
  }
  return { uid: user.uid, ...snap.data() };
}

async function initRegister() {
  const form = document.querySelector("#registerForm"); if (!form) return;
  const cpfInput = document.querySelector("#cpf");
  cpfInput.addEventListener("input", () => cpfInput.value = formatCPF(cpfInput.value));
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]'); button.disabled = true;
    const fd = new FormData(form);
    const required = ["name", "cpf", "birthDate", "bloodType", "password", "confirmPassword", "emergencyName", "emergencyPhone"];
    if (required.some(key => !String(fd.get(key) || "").trim())) { message("#registerMessage", "Preencha todos os campos obrigatórios."); button.disabled = false; return; }
    if (!validCPF(fd.get("cpf"))) { message("#registerMessage", "Informe um CPF válido."); button.disabled = false; return; }
    if (String(fd.get("password")).length < 6) { message("#registerMessage", "A senha deve ter pelo menos 6 caracteres."); button.disabled = false; return; }
    if (fd.get("password") !== fd.get("confirmPassword")) { message("#registerMessage", "As senhas não coincidem."); button.disabled = false; return; }
    let credential;
    try {
      const cpf = digits(fd.get("cpf"));
      credential = await createUserWithEmailAndPassword(auth, cpfEmail(cpf), String(fd.get("password")));
      const patient = {
        uid: credential.user.uid,
        name: String(fd.get("name")).trim(), cpf,
        birthDate: String(fd.get("birthDate")),
        bloodType: String(fd.get("bloodType")).trim(),
        allergies: String(fd.get("allergies") || "Não informado").trim(),
        medications: String(fd.get("medications") || "Não informado").trim(),
        conditions: String(fd.get("conditions") || "Não informado").trim(),
        emergencyName: String(fd.get("emergencyName")).trim(),
        emergencyPhone: String(fd.get("emergencyPhone")).trim(),
        createdAt: serverTimestamp(), updatedAt: serverTimestamp()
      };
      const token = randomToken(); patient.emergencyToken = token;
      const batch = writeBatch(db);
      batch.set(doc(db, "patients", credential.user.uid), patient);
      batch.set(doc(db, "emergencyPublic", token), emergencyFields(patient));
      await batch.commit();
      message("#registerMessage", "Cadastro realizado! Redirecionando...", "success");
      setTimeout(() => location.href = "dashboard.html", 700);
    } catch (error) {
      console.error(error);
      // Se a conta foi criada mas a gravação da ficha falhou, tenta remover a conta recém-criada.
      if (credential?.user) {
        try {
          await deleteUser(credential.user);
        } catch (cleanupError) { console.warn("A limpeza automática da conta incompleta falhou:", cleanupError); }
      }
      message("#registerMessage", friendlyError(error));
      button.disabled = false;
    }
  });
}
async function initLogin() {
  const form = document.querySelector("#loginForm"); if (!form) return;
  const cpfInput = document.querySelector("#cpf");
  cpfInput.addEventListener("input", () => cpfInput.value = formatCPF(cpfInput.value));
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]'); button.disabled = true;
    const cpf = digits(cpfInput.value); const password = document.querySelector("#password").value;
    if (cpf.length !== 11 || !password) { message("#loginMessage", "Informe um CPF e uma senha válidos."); button.disabled = false; return; }
    try {
      const credential = await signInWithEmailAndPassword(auth, cpfEmail(cpf), password);
      const patient = await getDoc(doc(db, "patients", credential.user.uid));
      if (!patient.exists()) { await signOut(auth); throw new Error("patient-profile-missing"); }
      message("#loginMessage", "Login realizado com sucesso!", "success");
      setTimeout(() => location.href = "dashboard.html", 400);
    } catch (error) {
      console.error(error);
      message("#loginMessage", error.message === "patient-profile-missing" ? "Conta sem ficha cadastrada. Procure o administrador da demonstração." : friendlyError(error));
      button.disabled = false;
    }
  });
}
async function initProfessionalLogin() {
  const form = document.querySelector("#professionalLoginForm"); if (!form) return;
  const crmInput = document.querySelector("#crm");
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]'); button.disabled = true;
    const crm = digits(crmInput.value); const password = document.querySelector("#professionalPassword").value;
    if (!crm || !password) { message("#professionalLoginMessage", "Informe o CRM e a senha."); button.disabled = false; return; }
    try {
      const credential = await signInWithEmailAndPassword(auth, crmEmail(crm), password);
      const staff = await getDoc(doc(db, "professionals", credential.user.uid));
      if (!staff.exists() || staff.data().role !== "professional" || digits(staff.data().crm) !== crm) {
        await signOut(auth); throw new Error("not-professional");
      }
      message("#professionalLoginMessage", "Acesso autorizado!", "success");
      setTimeout(() => location.href = "profissional.html", 400);
    } catch (error) {
      console.error(error);
      message("#professionalLoginMessage", error.message === "not-professional" ? "Esta conta não está autorizada como profissional." : friendlyError(error));
      button.disabled = false;
    }
  });
}
async function initDashboard() {
  const patient = await requirePatient(); if (!patient) return;
  document.querySelector("#welcomeName").textContent = `Bem-vindo, ${patient.name.split(" ")[0]}!`;
  document.querySelector("#bloodType").textContent = patient.bloodType || "-";
  document.querySelector("#allergies").textContent = patient.allergies || "-";
  document.querySelector("#medications").textContent = patient.medications || "-";
  document.querySelector("#conditions").textContent = patient.conditions || "-";
}
async function initFicha() {
  const patient = await requirePatient(); if (!patient) return;
  const view = document.querySelector("#fichaView"); const edit = document.querySelector("#fichaEdit");
  function renderView() {
    view.innerHTML = `<div class="card profile-grid"><div><h3>Dados pessoais</h3>${infoRow("Nome", patient.name)}${infoRow("CPF", formatCPF(patient.cpf))}${infoRow("Nascimento", formatDate(patient.birthDate))}${infoRow("Tipo sanguíneo", patient.bloodType)}</div><div><h3>Contato de emergência</h3>${infoRow("Nome", patient.emergencyName)}${infoRow("Telefone", patient.emergencyPhone)}</div><div class="wide"><h3>Informações médicas</h3>${infoRow("Alergias", patient.allergies)}${infoRow("Medicamentos", patient.medications)}${infoRow("Condições médicas", patient.conditions)}</div></div><div class="actions"><button class="btn btn-primary" id="editFicha">Editar ficha</button></div>`;
    document.querySelector("#editFicha").addEventListener("click", renderEdit);
  }
  function renderEdit() {
    view.style.display = "none"; edit.style.display = "block";
    edit.innerHTML = `<form id="editForm" class="card"><div class="form-grid">${inputField("Tipo sanguíneo", "bloodType", patient.bloodType, "text", true)}${textField("Alergias", "allergies", patient.allergies)}${textField("Medicamentos utilizados", "medications", patient.medications)}${textField("Condições médicas", "conditions", patient.conditions)}${inputField("Nome do contato", "emergencyName", patient.emergencyName, "text", true)}${inputField("Telefone do contato", "emergencyPhone", patient.emergencyPhone, "tel", true)}</div><div class="actions"><button type="button" class="btn btn-secondary" id="cancelEdit">Cancelar</button><button type="submit" class="btn btn-primary">Salvar alterações</button></div><p id="editMessage" class="message"></p></form>`;
    document.querySelector("#cancelEdit").addEventListener("click", () => { edit.style.display = "none"; view.style.display = "block"; });
    document.querySelector("#editForm").addEventListener("submit", async event => {
      event.preventDefault(); const button = event.currentTarget.querySelector('[type="submit"]'); button.disabled = true;
      const fd = new FormData(event.currentTarget);
      const updated = { bloodType: String(fd.get("bloodType")).trim(), allergies: String(fd.get("allergies")).trim() || "Não informado", medications: String(fd.get("medications")).trim() || "Não informado", conditions: String(fd.get("conditions")).trim() || "Não informado", emergencyName: String(fd.get("emergencyName")).trim(), emergencyPhone: String(fd.get("emergencyPhone")).trim(), updatedAt: serverTimestamp() };
      try {
        await updateDoc(doc(db, "patients", patient.uid), updated);
        Object.assign(patient, updated);
        await publishEmergency(patient);
        edit.style.display = "none"; view.style.display = "block"; renderView();
      } catch (error) { console.error(error); message("#editMessage", friendlyError(error)); button.disabled = false; }
    });
  }
  renderView();
}
async function initQR() {
  const patient = await requirePatient(); if (!patient) return;
  try {
    const token = await publishEmergency(patient);
    const url = new URL("emergencia.html", location.href); url.searchParams.set("id", token);
    document.querySelector("#qrUrl").textContent = url.toString();
    document.querySelector("#patientNameQR").textContent = patient.name;
    document.querySelector("#bloodTypeQR").textContent = patient.bloodType || "Não informado";
    document.querySelector("#allergiesQR").textContent = patient.allergies || "Não informado";
    document.querySelector("#emergencyLink").href = url.toString();
    document.querySelector("#qrcode").innerHTML = "";
    new QRCode(document.querySelector("#qrcode"), { text: url.toString(), width: 264, height: 264, colorDark: "#263746", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M });
    const downloadButton = document.querySelector("#downloadQR");
    const printButton = document.querySelector("#printQR");
    downloadButton.disabled = false;
    printButton.disabled = false;
    downloadButton.addEventListener("click", async () => {
      try {
        const qrCanvas = document.querySelector("#qrcode canvas");
        const qrImage = document.querySelector("#qrcode img");
        if (!qrCanvas && qrImage && !qrImage.complete) {
          await new Promise((resolve, reject) => {
            qrImage.addEventListener("load", resolve, { once: true });
            qrImage.addEventListener("error", () => reject(new Error("qr-image-load-failed")), { once: true });
          });
        }
        const qrSource = qrCanvas || (qrImage?.naturalWidth ? qrImage : null);
        if (!qrSource) throw new Error("qr-image-unavailable");

        const outputCanvas = document.createElement("canvas");
        outputCanvas.width = 360;
        const context = outputCanvas.getContext("2d");
        if (!context) throw new Error("png-canvas-unavailable");

        const textWidth = 300;
        function wrapText(value, font) {
          context.font = font;
          const lines = [];
          for (const paragraph of String(value).split(/\r?\n/)) {
            let line = "";
            for (const word of paragraph.split(/\s+/).filter(Boolean)) {
              if (context.measureText(word).width > textWidth) {
                if (line) { lines.push(line); line = ""; }
                let part = "";
                for (const character of word) {
                  if (part && context.measureText(part + character).width > textWidth) {
                    lines.push(part);
                    part = character;
                  } else part += character;
                }
                line = part;
              } else if (line && context.measureText(`${line} ${word}`).width > textWidth) {
                lines.push(line);
                line = word;
              } else line = line ? `${line} ${word}` : word;
            }
            if (line || !lines.length) lines.push(line);
          }
          return lines;
        }

        const nameLines = wrapText(patient.name || "Paciente", "bold 24px Arial");
        const allergyLines = wrapText(patient.allergies || "Não informado", "18px Arial");
        let y = 28;
        const nameY = y;
        y += nameLines.length * 30 + 16;
        const bloodLabelY = y;
        y += 20;
        const bloodValueY = y;
        y += 24;
        const allergiesLabelY = y;
        y += 20;
        const allergiesY = y;
        y += allergyLines.length * 23 + 18;
        const qrY = y;
        outputCanvas.height = qrY + 264 + 28;

        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, outputCanvas.width, outputCanvas.height);
        context.fillStyle = "#263746";
        context.textAlign = "center";
        context.font = "bold 24px Arial";
        nameLines.forEach((line, index) => context.fillText(line, 180, nameY + 25 + index * 30));
        context.textAlign = "left";
        context.fillStyle = "#6f8190";
        context.font = "bold 16px Arial";
        context.fillText("Tipo sanguíneo", 30, bloodLabelY + 14);
        context.fillText("Alergias", 30, allergiesLabelY + 14);
        context.fillStyle = "#263746";
        context.font = "18px Arial";
        context.fillText(patient.bloodType || "Não informado", 30, bloodValueY + 18);
        allergyLines.forEach((line, index) => context.fillText(line, 30, allergiesY + 18 + index * 23));
        context.drawImage(qrSource, 48, qrY, 264, 264);

        const link = document.createElement("a");
        const patientFileName = patient.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-|-$/g, "");
        link.href = outputCanvas.toDataURL("image/png");
        link.download = `qr-emergencia-${patientFileName || "paciente"}.png`;
        link.click();
      } catch (error) {
        console.error(error);
        document.querySelector("#qrUrl").textContent = "Não foi possível baixar o PNG com os dados médicos. Tente recarregar a página.";
      }
    });
    printButton.addEventListener("click", () => window.print());
  } catch (error) { console.error(error); document.querySelector("#qrUrl").textContent = "Não foi possível gerar o QR Code. Verifique as regras do Firestore."; }
}
async function initEmergency() {
  const token = new URLSearchParams(location.search).get("id");
  if (!token || !/^[a-f0-9]{48}$/.test(token)) { showEmergencyError(); return; }
  try {
    const snap = await getDoc(doc(db, "emergencyPublic", token));
    if (!snap.exists()) { showEmergencyError(); return; }
    const p = snap.data();
    document.querySelector("#emergencyName").textContent = p.name || "Paciente";
    document.querySelector("#emergencyCPF").textContent = "Ficha de emergência SIIME — dados de demonstração";
    document.querySelector("#emergencyContent").innerHTML = `<div class="alert-banner">Ficha de emergência — compartilhe o QR Code somente com autorização do paciente</div><div class="profile-grid"><div class="card">${infoRow("Tipo sanguíneo", p.bloodType)}${infoRow("Alergias", p.allergies)}</div><div class="card">${infoRow("Medicamentos", p.medications)}${infoRow("Condições médicas", p.conditions)}</div><div class="card wide"><h3>Contato de emergência</h3>${infoRow("Nome", p.emergencyName)}${infoRow("Telefone", p.emergencyPhone)}</div></div>`;
  } catch (error) { console.error(error); showEmergencyError("Não foi possível consultar a ficha. Verifique a conexão."); }
}
function showEmergencyError(text = "Ficha não encontrada. Confira se o QR Code está correto ou se a ficha foi desativada.") {
  document.querySelector("#emergencyContent").innerHTML = `<div class="alert-banner">${escapeHTML(text)}</div>`;
}
async function initProfessional() {
  const professional = await requireProfessional(); if (!professional) return;
  setupLayout("professional");
  const input = document.querySelector("#cpfSearch"); const button = document.querySelector("#searchButton"); const result = document.querySelector("#searchResult");
  input.addEventListener("input", () => input.value = formatCPF(input.value));
  async function search() {
    const cpf = digits(input.value);
    if (!cpf) { result.innerHTML = `<div class="card empty-state">Informe um CPF para realizar a pesquisa.</div>`; input.focus(); return; }
    button.disabled = true; result.innerHTML = `<div class="card empty-state">Pesquisando...</div>`;
    try {
      const q = query(collection(db, "patients"), where("cpf", "==", cpf));
      const found = await getDocs(q);
      if (found.empty) { result.innerHTML = `<div class="card empty-state">Nenhum paciente encontrado para este CPF.</div>`; return; }
      const p = { uid: found.docs[0].id, ...found.docs[0].data() };
      result.innerHTML = `<div class="card patient-result"><h2>${escapeHTML(p.name)}</h2>${infoRow("CPF", formatCPF(p.cpf))}${infoRow("Nascimento", formatDate(p.birthDate))}${infoRow("Tipo sanguíneo", p.bloodType)}${infoRow("Alergias", p.allergies)}${infoRow("Medicamentos", p.medications)}${infoRow("Condições médicas", p.conditions)}${infoRow("Contato de emergência", `${p.emergencyName} — ${p.emergencyPhone}`)}</div>`;
    } catch (error) { console.error(error); result.innerHTML = `<div class="card empty-state">${escapeHTML(friendlyError(error))}</div>`; }
    finally { button.disabled = false; }
  }
  button.addEventListener("click", search); input.addEventListener("keydown", event => { if (event.key === "Enter") search(); });
}

async function boot() {
  const page = document.body.dataset.page;
  try {
    if (page === "login") await initLogin();
    if (page === "register") await initRegister();
    if (page === "professional-login") await initProfessionalLogin();
    if (page === "dashboard") { setupLayout("patient", "dashboard"); await initDashboard(); }
    if (page === "ficha") { setupLayout("patient", "ficha"); await initFicha(); }
    if (page === "qr") { setupLayout("patient", "qr"); await initQR(); }
    if (page === "emergency") await initEmergency();
    if (page === "professional") await initProfessional();
  } catch (error) { console.error(error); }
}
boot();
