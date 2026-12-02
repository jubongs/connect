const gate = document.getElementById("passwordModal");
const number = document.getElementById("password");
const status = document.getElementById("message");
const submit = document.getElementById("confirmBtn");
document.getElementById("downloadBtn").onclick = () => {
  status.textContent = "";
  gate.showModal();
};
document.getElementById("cancelBtn").onclick = () => gate.close();
gate.addEventListener("close", () => { number.value = ""; });
document.getElementById("downloadForm").onsubmit = async event => {
  event.preventDefault();
  submit.disabled = true;
  status.textContent = "다운로드 인증 중";
  try {
    const config = await fetch("./connection.json", { cache: "no-store", redirect: "error" });
    if (!config.ok) throw new Error("Connection settings are unavailable.");
    const { api } = await config.json();
    if (!api) {
      status.textContent = "다운로드 서버 연결을 준비 중입니다.";
      return;
    }
    const endpoint = new URL(api);
    if (endpoint.protocol !== "https:" || endpoint.origin !== api || endpoint.port) {
      throw new Error("Expected an HTTPS origin.");
    }
    const response = await fetch(new URL("/api/download", endpoint), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ number: number.value }),
      redirect: "error",
    });
    number.value = "";
    if (!response.ok) {
      status.textContent = response.status === 403 ? "번호를 다시 확인해 주세요." : "다운로드 서버를 확인해 주세요.";
      return;
    }
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = "CNCMEDITECH_MIS_Connect-x64.zip";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    gate.close();
  } catch {
    status.textContent = "다운로드 연결에 실패했습니다.";
  } finally {
    submit.disabled = false;
  }
};
