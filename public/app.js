const socket = new WebSocket("ws://localhost:4000");
const tbody = document.getElementById("scan-results");

socket.onmessage = (event) => {
    const { file, hex, status } = JSON.parse(event.data);
    const row = document.createElement("tr");
    row.innerHTML = `
    <td>${file}</td>
    <td>${hex}</td>
    <td style="color: ${status === 'Suspicious' ? 'red' : 'green'}">${status}</td>
  `;
    tbody.prepend(row);
};

document.getElementById("uploadForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
const res = await fetch("http://localhost:4000/upload", {
        method: "POST",
        body: formData
    });

    const msg = await res.text();
    alert(msg);
});
