(function () {
  const KEYS = {
    patients: "siime.patients.v2",
    session: "siime.session.v2"
  };

  const seedPatients = [
    {
      id: "demo-ana",
      name: "Ana Silva",
      cpf: "12345678901",
      birthDate: "1996-08-15",
      bloodType: "O+",
      allergies: "Penicilina",
      medications: "Nenhum",
      conditions: "Asma leve",
      emergencyName: "Maria Silva",
      emergencyPhone: "(84) 99999-1001",
      password: "siime123"
    },
    {
      id: "demo-carlos",
      name: "Carlos Oliveira",
      cpf: "98765432100",
      birthDate: "1988-03-22",
      bloodType: "A-",
      allergies: "Nenhuma conhecida",
      medications: "Losartana 50 mg",
      conditions: "Hipertensão",
      emergencyName: "Paula Oliveira",
      emergencyPhone: "(84) 98888-2002",
      password: "siime123"
    },
    {
      id: "demo-livia",
      name: "Lívia Santos",
      cpf: "11122233344",
      birthDate: "2001-12-09",
      bloodType: "B+",
      allergies: "Pólen",
      medications: "Cetirizina sob orientação",
      conditions: "Rinite alérgica",
      emergencyName: "Rita Santos",
      emergencyPhone: "(84) 97777-3003",
      password: "siime123"
    }
  ];

  function getPatients() {
    const raw = localStorage.getItem(KEYS.patients);
    if (!raw) {
      localStorage.setItem(KEYS.patients, JSON.stringify(seedPatients));
      return [...seedPatients];
    }
    try { return JSON.parse(raw); } catch (_) { return [...seedPatients]; }
  }

  function savePatients(patients) {
    localStorage.setItem(KEYS.patients, JSON.stringify(patients));
  }

  function onlyDigits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function formatCPF(value) {
    const digits = onlyDigits(value).slice(0, 11);
    return digits.replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }

  function validCPF(value) {
    const cpf = onlyDigits(value);
    if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += Number(cpf[i]) * (10 - i);
    let rest = (sum * 10) % 11;
    if (rest === 10) rest = 0;
    if (rest !== Number(cpf[9])) return false;
    sum = 0;
    for (let i = 0; i < 10; i++) sum += Number(cpf[i]) * (11 - i);
    rest = (sum * 10) % 11;
    if (rest === 10) rest = 0;
    return rest === Number(cpf[10]);
  }

  function findPatientByCPF(cpf) {
    const clean = onlyDigits(cpf);
    return getPatients().find(p => onlyDigits(p.cpf) === clean);
  }

  function getSession() {
    try { return JSON.parse(localStorage.getItem(KEYS.session) || "null"); } catch (_) { return null; }
  }

  function setSession(patientId) {
    localStorage.setItem(KEYS.session, JSON.stringify({ patientId }));
  }

  function clearSession() {
    localStorage.removeItem(KEYS.session);
  }

  function requirePatient() {
    const session = getSession();
    const patient = session && getPatients().find(p => p.id === session.patientId);
    if (!patient) {
      window.location.replace("login.html");
      return null;
    }
    return patient;
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
    })[char]);
  }

  function formatDate(value) {
    if (!value) return "-";
    const [year, month, day] = value.split("-");
    return `${day}/${month}/${year}`;
  }

  function setupMobileMenu() {
    const menu = document.querySelector("[data-mobile-menu]");
    const sidebar = document.querySelector(".sidebar");
    if (menu && sidebar) {
      menu.addEventListener("click", () => sidebar.classList.toggle("open"));
      document.addEventListener("click", event => {
        if (window.innerWidth <= 900 && sidebar.classList.contains("open") &&
            !sidebar.contains(event.target) && event.target !== menu) {
          sidebar.classList.remove("open");
        }
      });
    }
  }

  function setupLogout() {
    document.querySelectorAll("[data-logout]").forEach(link => {
      link.addEventListener("click", event => {
        event.preventDefault();
        clearSession();
        window.location.href = "login.html";
      });
    });
  }

  function initLogin() {
    const form = document.querySelector("#loginForm");
    if (!form) return;
    const cpfInput = document.querySelector("#cpf");
    cpfInput.addEventListener("input", () => cpfInput.value = formatCPF(cpfInput.value));
    form.addEventListener("submit", event => {
      event.preventDefault();
      const cpf = onlyDigits(cpfInput.value);
      const password = document.querySelector("#password").value;
      const message = document.querySelector("#loginMessage");
      const patient = findPatientByCPF(cpf);
      if (!patient || patient.password !== password) {
        message.textContent = "CPF ou senha incorretos.";
        message.className = "message error";
        return;
      }
      setSession(patient.id);
      message.textContent = "Login realizado com sucesso!";
      message.className = "message success";
      setTimeout(() => window.location.href = "dashboard.html", 350);
    });
  }

  function initRegister() {
    const form = document.querySelector("#registerForm");
    if (!form) return;
    const cpfInput = document.querySelector("#cpf");
    cpfInput.addEventListener("input", () => cpfInput.value = formatCPF(cpfInput.value));
    form.addEventListener("submit", event => {
      event.preventDefault();
      const fd = new FormData(form);
      const required = ["name","cpf","birthDate","bloodType","password","confirmPassword","emergencyName","emergencyPhone"];
      const missing = required.some(name => !String(fd.get(name) || "").trim());
      const message = document.querySelector("#registerMessage");
      if (missing) {
        message.textContent = "Preencha todos os campos obrigatórios.";
        message.className = "message error";
        return;
      }
      if (!validCPF(fd.get("cpf"))) {
        message.textContent = "Informe um CPF válido.";
        message.className = "message error";
        return;
      }
      if (findPatientByCPF(fd.get("cpf"))) {
        message.textContent = "Já existe um cadastro com este CPF.";
        message.className = "message error";
        return;
      }
      if (fd.get("password").length < 6) {
        message.textContent = "A senha deve ter pelo menos 6 caracteres.";
        message.className = "message error";
        return;
      }
      if (fd.get("password") !== fd.get("confirmPassword")) {
        message.textContent = "As senhas não coincidem.";
        message.className = "message error";
        return;
      }
      const patient = {
        id: `patient-${Date.now()}`,
        name: String(fd.get("name")).trim(),
        cpf: onlyDigits(fd.get("cpf")),
        birthDate: String(fd.get("birthDate")),
        bloodType: String(fd.get("bloodType")).trim(),
        allergies: String(fd.get("allergies") || "Nenhuma informada").trim(),
        medications: String(fd.get("medications") || "Nenhum informado").trim(),
        conditions: String(fd.get("conditions") || "Nenhuma informada").trim(),
        emergencyName: String(fd.get("emergencyName")).trim(),
        emergencyPhone: String(fd.get("emergencyPhone")).trim(),
        password: String(fd.get("password"))
      };
      const patients = getPatients();
      patients.push(patient);
      savePatients(patients);
      setSession(patient.id);
      message.textContent = "Cadastro realizado com sucesso!";
      message.className = "message success";
      setTimeout(() => window.location.href = "dashboard.html", 500);
    });
  }

  function sidebarTemplate(role) {
    const professional = role === "professional";
    return `
      <aside class="sidebar">
        <div class="brand"><div class="brand-mark">+</div><div class="brand-name">SIIME</div></div>
        <nav class="side-nav">
          ${professional ? `
            <a href="profissional.html" class="active"><span class="nav-icon">⌕</span>Pesquisar paciente</a>
            <a href="login.html"><span class="nav-icon">↗</span>Sair</a>
          ` : `
            <a href="dashboard.html" data-nav="dashboard"><span class="nav-icon">⌂</span>Início</a>
            <a href="ficha.html" data-nav="ficha"><span class="nav-icon">▤</span>Minha ficha</a>
            <a href="qr.html" data-nav="qr"><span class="nav-icon">▦</span>QR Emergência</a>
            <a href="#" data-logout><span class="nav-icon">↗</span>Sair</a>
          `}
        </nav>
        <div class="sidebar-footer">${professional ? "Área profissional — demonstração" : "Sistema Integrado de Informações Médicas"}</div>
      </aside>`;
  }

  function initDashboard() {
    const patient = requirePatient();
    if (!patient) return;
    document.querySelector("#welcomeName").textContent = `Bem-vindo, ${patient.name.split(" ")[0]}!`;
    document.querySelector("#bloodType").textContent = patient.bloodType;
    document.querySelector("#allergies").textContent = patient.allergies || "Nenhuma informada";
    document.querySelector("#medications").textContent = patient.medications || "Nenhum informado";
    document.querySelector("#conditions").textContent = patient.conditions || "Nenhuma informada";
  }

  function initFicha() {
    const patient = requirePatient();
    if (!patient) return;
    const view = document.querySelector("#fichaView");
    const edit = document.querySelector("#fichaEdit");
    function renderView() {
      view.innerHTML = `
        <div class="card profile-grid">
          <div><h3>Dados pessoais</h3>
            ${infoRow("Nome", patient.name)}
            ${infoRow("CPF", formatCPF(patient.cpf))}
            ${infoRow("Nascimento", formatDate(patient.birthDate))}
            ${infoRow("Tipo sanguíneo", patient.bloodType)}
          </div>
          <div><h3>Contato de emergência</h3>
            ${infoRow("Nome", patient.emergencyName)}
            ${infoRow("Telefone", patient.emergencyPhone)}
          </div>
          <div class="wide"><h3>Informações médicas</h3>
            ${infoRow("Alergias", patient.allergies)}
            ${infoRow("Medicamentos", patient.medications)}
            ${infoRow("Condições médicas", patient.conditions)}
          </div>
        </div>
        <div class="actions"><button class="btn btn-primary" id="editFicha">Editar ficha</button></div>`;
      document.querySelector("#editFicha").addEventListener("click", renderEdit);
    }
    function renderEdit() {
      view.style.display = "none";
      edit.style.display = "block";
      edit.innerHTML = `
        <form id="editForm" class="card">
          <div class="form-grid">
            ${inputField("Tipo sanguíneo", "bloodType", patient.bloodType, "text", true)}
            ${textField("Alergias", "allergies", patient.allergies)}
            ${textField("Medicamentos utilizados", "medications", patient.medications)}
            ${textField("Condições médicas", "conditions", patient.conditions)}
            ${inputField("Nome do contato", "emergencyName", patient.emergencyName, "text", true)}
            ${inputField("Telefone do contato", "emergencyPhone", patient.emergencyPhone, "tel", true)}
          </div>
          <div class="actions">
            <button type="button" class="btn btn-secondary" id="cancelEdit">Cancelar</button>
            <button type="submit" class="btn btn-primary">Salvar alterações</button>
          </div>
          <p id="editMessage" class="message"></p>
        </form>`;
      document.querySelector("#cancelEdit").addEventListener("click", () => {
        edit.style.display = "none";
        view.style.display = "block";
      });
      document.querySelector("#editForm").addEventListener("submit", event => {
        event.preventDefault();
        const fd = new FormData(event.currentTarget);
        const updated = {
          ...patient,
          bloodType: String(fd.get("bloodType")).trim(),
          allergies: String(fd.get("allergies")).trim(),
          medications: String(fd.get("medications")).trim(),
          conditions: String(fd.get("conditions")).trim(),
          emergencyName: String(fd.get("emergencyName")).trim(),
          emergencyPhone: String(fd.get("emergencyPhone")).trim()
        };
        const patients = getPatients().map(p => p.id === patient.id ? updated : p);
        savePatients(patients);
        Object.assign(patient, updated);
        edit.style.display = "none";
        view.style.display = "block";
        renderView();
      });
    }
    renderView();
  }

  function infoRow(label, value) {
    return `<div class="info-row"><strong>${escapeHTML(label)}</strong><span>${escapeHTML(value || "-")}</span></div>`;
  }

  function inputField(label, name, value, type = "text", required = false) {
    return `<div class="field"><label for="${name}">${escapeHTML(label)}</label><input id="${name}" name="${name}" type="${type}" value="${escapeHTML(value)}" ${required ? "required" : ""}></div>`;
  }

  function textField(label, name, value) {
    return `<div class="field span-2"><label for="${name}">${escapeHTML(label)}</label><textarea id="${name}" name="${name}">${escapeHTML(value)}</textarea></div>`;
  }

  function initQR() {
    const patient = requirePatient();
    if (!patient) return;
    const url = new URL("emergencia.html", window.location.href);
    url.searchParams.set("id", patient.id);
    document.querySelector("#qrUrl").textContent = url.toString();
    document.querySelector("#patientNameQR").textContent = patient.name;
    document.querySelector("#emergencyLink").href = url.toString();
    new QRCode(document.querySelector("#qrcode"), {
      text: url.toString(),
      width: 264,
      height: 264,
      colorDark: "#263746",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.M
    });
  }

  function initEmergency() {
    const id = new URLSearchParams(window.location.search).get("id");
    const patient = getPatients().find(p => p.id === id);
    if (!patient) {
      document.querySelector("#emergencyContent").innerHTML =
        `<div class="alert-banner">Ficha não encontrada. Confira se o QR Code corresponde a esta demonstração.</div>`;
      return;
    }
    document.querySelector("#emergencyName").textContent = patient.name;
    document.querySelector("#emergencyCPF").textContent = `CPF: ${formatCPF(patient.cpf)}`;
    document.querySelector("#emergencyContent").innerHTML = `
      <div class="alert-banner">⚕ Ficha médica de emergência — dados fictícios para demonstração</div>
      <div class="profile-grid">
        <div class="card">${infoRow("Tipo sanguíneo", patient.bloodType)}${infoRow("Alergias", patient.allergies)}</div>
        <div class="card">${infoRow("Medicamentos", patient.medications)}${infoRow("Condições médicas", patient.conditions)}</div>
        <div class="card wide"><h3>Contato de emergência</h3>${infoRow("Nome", patient.emergencyName)}${infoRow("Telefone", patient.emergencyPhone)}</div>
      </div>`;
  }

  function initProfessional() {
    const input = document.querySelector("#cpfSearch");
    const searchButton = document.querySelector("#searchButton");
    const result = document.querySelector("#searchResult");
    input.addEventListener("input", () => input.value = formatCPF(input.value));
    function search() {
      const patient = findPatientByCPF(input.value);
      if (!patient) {
        result.innerHTML = `<div class="card empty-state">Nenhum paciente encontrado para este CPF.</div>`;
        return;
      }
      result.innerHTML = `
        <div class="card patient-result" id="patientCard">
          <h2>${escapeHTML(patient.name)}</h2>
          ${infoRow("CPF", formatCPF(patient.cpf))}
          ${infoRow("Tipo sanguíneo", patient.bloodType)}
          ${infoRow("Alergias", patient.allergies)}
          ${infoRow("Medicamentos", patient.medications)}
          ${infoRow("Condições médicas", patient.conditions)}
          ${infoRow("Contato de emergência", `${patient.emergencyName} — ${patient.emergencyPhone}`)}
        </div>`;
      document.querySelector("#patientCard").addEventListener("click", () => {
        const url = new URL("emergencia.html", window.location.href);
        url.searchParams.set("id", patient.id);
        window.open(url.toString(), "_blank");
      });
    }
    searchButton.addEventListener("click", search);
    input.addEventListener("keydown", event => { if (event.key === "Enter") search(); });
  }

  window.SIIME = {
    sidebarTemplate,
    setupMobileMenu,
    setupLogout,
    initLogin,
    initRegister,
    initDashboard,
    initFicha,
    initQR,
    initEmergency,
    initProfessional
  };
})();
