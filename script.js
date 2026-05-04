const si = require("systeminformation");


let canvas, ctx;

let cpuHistory = [];
let ramHistory = [];
let gpuHistory = [];

//ASCII visual animation

const sphereFrames = [
`
        .     .     .
     .    *  .  *    .
   .   *   . * .   *   .
  .  *   .  O O  .   *  .
 .   *  .  O   O  .  *   .
 .   *  .  O O O  .  *   .
  .  *   .       .   *  .
   .   *   . * .   *   .
     .    *  .  *    .
        .     .     .
`,

`
        .     .     .
     .   * . * . *   .
   .  *  . O   O .  *  .
  .  * . O  O O  O . *  .
 .  * . O O  O  O O . * .
 .  * . O  O O O  O . * .
  .  * . O   O   O . *  .
   .  *  . * . * .  *  .
     .   * . * . *   .
        .     .     .
`,

`
        *     *     *
     *   . * . * .   *
   *  .  O  O O  O  .  *
  * . O  O  O O  O O . *
 * . O O  O  O O  O O . *
 * . O  O O  O O  O  . *
  * . O  O  O O  O  . *
   *  .  O  O O  O  .  *
     *   . * . * .   *
        *     *     *
`
];

let asciiIndex = 0;

//initialization

window.addEventListener("DOMContentLoaded", () => {
  canvas = document.getElementById("perfChart");

  if (!canvas) {
    console.error("Canvas not found");
    return;
  }

  ctx = canvas.getContext("2d");

  const resize = () => {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
  };

  resize();
  window.addEventListener("resize", resize);

  setInterval(updateSystem, 1000);
  updateSystem();
});


// the ASCII animation updating

function updateAscii() {
  const el = document.getElementById("asciiArt");
  if (!el) return;

  el.textContent = sphereFrames[asciiIndex];
  asciiIndex = (asciiIndex + 1) % sphereFrames.length;
}


//graph line
function drawLine(data, color) {
  if (!ctx || data.length === 0) return;

  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;

  for (let i = 0; i < data.length; i++) {
    const x = (i / 60) * canvas.width;
    const y = canvas.height - (data[i] / 100) * canvas.height;

    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }

  ctx.stroke();
}

//graph
function drawGraph() {
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // grid
  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * 40);
    ctx.lineTo(canvas.width, i * 40);
    ctx.stroke();
  }

  drawLine(cpuHistory, "#ff4fd8");
  drawLine(ramHistory, "#8c00ff");
  drawLine(gpuHistory, "#4fd8ff");
}


// top 5 processes
async function updateProcesses() {
  try {
    const data = await si.processes();

    const top = data.list
      .sort((a, b) => b.cpu - a.cpu)
      .slice(0, 5);

    const container = document.getElementById("processList");
    if (!container) return;

    container.innerHTML = "";

    top.forEach(p => {
      const div = document.createElement("div");
      div.className = "process-item";

      div.innerHTML = `
        <span class="proc-name">${p.name}</span>
        <span class="proc-cpu">${p.cpu.toFixed(1)}%</span>
      `;

      container.appendChild(div);
    });

  } catch (err) {
    console.error("PROCESS ERROR:", err);
  }
}


//system update loop
async function updateSystem() {
  try {

    //cpu
    const load = await si.currentLoad();
    const cpu = load.currentLoad;
    document.getElementById("cpu").textContent = cpu.toFixed(1) + "%";

    //ram
    const mem = await si.mem();
    const ram = (mem.used / mem.total) * 100;
    document.getElementById("ram").textContent = ram.toFixed(1) + "%";

    //gpu
    let gpu = 0;

    try {
      const g = await si.graphics();
      const c = g.controllers?.[0];

      if (c) {
        gpu = c.utilizationGpu ?? c.load ?? 0;
      }
    } catch {}

    document.getElementById("gpu").textContent = gpu.toFixed(1) + "%";

    //history
    cpuHistory.push(cpu);
    ramHistory.push(ram);
    gpuHistory.push(gpu);

    if (cpuHistory.length > 60) cpuHistory.shift();
    if (ramHistory.length > 60) ramHistory.shift();
    if (gpuHistory.length > 60) gpuHistory.shift();

    drawGraph();

    //storage
    const disk = await si.fsSize();

    if (disk?.length > 0) {
      const main = disk[0];
      const percent = (main.used / main.size) * 100;

      document.getElementById("storageText").textContent =
        percent.toFixed(1) + "%";

      document.getElementById("storageBar").style.width =
        percent.toFixed(1) + "%";
    }

    //extra modules
    updateProcesses();
    updateAscii();

  } catch (err) {
    console.error("SYSTEM ERROR:", err);
  }
}