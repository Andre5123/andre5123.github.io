// visitor counter (only counts visits from this browser; swap for a real one later)
const counter = document.getElementById("counter");
if (counter) {
  const n = Number(localStorage.getItem("visits") || 1336) + 1;
  localStorage.setItem("visits", n);
  counter.textContent = String(n).padStart(6, "0");
}

// sparkle cursor trail
const sparkles = ["✦", "★", "✧", "•"];
let last = 0;
document.addEventListener("mousemove", (e) => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const now = Date.now();
  if (now - last < 40) return;
  last = now;
  const s = document.createElement("span");
  s.className = "trail";
  s.textContent = sparkles[Math.floor(Math.random() * sparkles.length)];
  s.style.left = e.clientX + "px";
  s.style.top = e.clientY + "px";
  s.style.color = `hsl(${Math.random() * 360}, 100%, 60%)`;
  document.body.appendChild(s);
  setTimeout(() => s.remove(), 800);
});

// click Posty and it beeps (sound only on click, never autoplay)
const posty = document.querySelector(".posty");
if (posty) {
  posty.style.cursor = "pointer";
  posty.addEventListener("click", () => {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    o.type = "square";
    o.frequency.setValueAtTime(880, ctx.currentTime);
    o.frequency.setValueAtTime(660, ctx.currentTime + 0.1);
    o.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.2);
  });
}
