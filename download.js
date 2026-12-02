const gate = document.getElementById("passwordModal");
const number = document.getElementById("password");
const code = document.getElementById("accessCode");
const status = document.getElementById("message");
const submit = document.getElementById("confirmBtn");
const connectionError = "인증 서버에 연결할 수 없습니다.";
const downloadError = "프로그램 다운로드에 실패했습니다.";

document.getElementById("downloadBtn").onclick = () => {
  status.textContent = "";
  gate.showModal();
};
document.getElementById("cancelBtn").onclick = () => gate.close();
gate.addEventListener("close", () => {
  number.value = "";
  code.value = "";
});

document.getElementById("downloadForm").onsubmit = async event => {
  event.preventDefault();
  const enteredNumber = number.value;
  const invitation = code.value;
  number.value = "";
  code.value = "";
  submit.disabled = true;
  status.textContent = "다운로드 인증 중";
  let failureMessage = connectionError;

  try {
    const config = await fetch("./connection.json", { cache: "no-store", redirect: "error" });
    if (!config.ok) throw new Error("Connection settings are unavailable.");
    const { api } = await config.json();
    if (!/^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.trycloudflare\.com$/.test(api)) {
      throw new Error("Invalid Quick Tunnel origin.");
    }
    const response = await fetch(new URL("/api/download", api), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ number: enteredNumber, invitation }),
      redirect: "error",
    });
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      if (response.status === 403 && error?.detail === "Download denied") {
        status.textContent = "사업자등록번호를 확인해 주세요.";
      } else if (response.status === 403 && error?.detail === "Invitation denied") {
        status.textContent = "비공개 접속코드가 올바르지 않거나 만료되었습니다.";
      } else if (error?.detail === "Release unavailable" || response.status === 429) {
        status.textContent = downloadError;
      } else {
        status.textContent = connectionError;
      }
      return;
    }

    failureMessage = downloadError;
    if (!/^application\/zip(?:;|$)/i.test(response.headers.get("Content-Type") || "")) {
      throw new Error("Expected the Windows ZIP.");
    }
    const archive = await response.blob();
    if (!archive.size) throw new Error("Empty download.");
    const url = URL.createObjectURL(archive);
    const link = document.createElement("a");
    link.href = url;
    link.download = "CNCMEDITECH_MIS_Connect-x64.zip";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    gate.close();
  } catch {
    status.textContent = failureMessage;
  } finally {
    submit.disabled = false;
  }
};
