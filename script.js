// ==========================================
// CONFIGURAÇÃO DA API AWS
// ==========================================

const API_URL = "https://dznuqn3lt7ecy.cloudfront.net";
const COUNTER_URL = `${API_URL}/contador-de-acesso`;

// ==========================================
// ELEMENTOS DA PÁGINA
// ==========================================

const canvas = document.querySelector(".canvas");
const cosmicLetters = gsap.utils.toArray(".cosmic-container div");

const strawberry = document.querySelector(".strawberry-container p");
const comingSoon = document.querySelector(".coming-soon p");
const streak = document.querySelector(".streak");
const accessCounter = document.querySelector(".access-counter");

// ==========================================
// ANIMAÇÃO PRINCIPAL
// ==========================================

gsap.registerPlugin(SplitText);

const strawberryText = new SplitText(strawberry, {
  type: "chars",
});

// Animação das letras COSMIC

function addCosmic() {
  const timeline = gsap.timeline();

  timeline.from(cosmicLetters, {
    duration: 2,
    opacity: 0,
    left: 0,
    scale: 0,
    ease: "back.out(1.7)",
    stagger: 0.25,
  });

  return timeline;
}

// Animação da palavra STRAWBERRY

function addStrawberry() {
  const timeline = gsap.timeline();

  timeline.from(strawberryText.chars, {
    duration: 1.5,
    opacity: 0,
    top: 25,
    rotationY: 360,
    ease: "elastic.out(1, 0.4)",
    transformOrigin: "0% 10%",
    stagger: 0.1,
  });

  return timeline;
}

// Animação COMING SOON

function addComingSoon() {
  const timeline = gsap.timeline({
    delay: 0,
  });

  timeline.from(comingSoon, {
    duration: 1.5,
    opacity: 0,
    letterSpacing: 15,
    scale: 3,
    ease: "back.out(1.7)",
  });

  return timeline;
}

// Animação da estrela cadente

function shootingStar() {
  const timeline = gsap.timeline();

  const canvasWidth = canvas.clientWidth;
  const canvasHeight = canvas.clientHeight;

  const startX = canvasWidth / 2 + canvasWidth * 0.35;
  const distance = Math.min(canvasWidth, canvasHeight) * 0.9;

  gsap.set(streak, {
    left: startX,
    top: 0,
    scale: 0,
  });

  timeline.fromTo(
    streak,
    {
      left: startX,
      top: -150,
      scale: 1,
      autoAlpha: 1,
    },
    {
      duration: 1,
      left: startX - distance,
      top: distance,
      scale: 0,
      autoAlpha: 0,
      ease: "power1.inOut",
    },
  );

  return timeline;
}

// ==========================================
// CAMPO DE ESTRELAS
// ==========================================

function createStarField() {
  const maxStars = 1000;
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < maxStars; i++) {
    const star = document.createElement("div");

    const size = Math.floor(Math.random() * 4 + 1);

    star.classList.add("star");

    star.style.left = Math.floor(Math.random() * canvas.clientWidth) + "px";

    star.style.top = Math.floor(Math.random() * canvas.clientHeight) + "px";

    star.style.opacity = Math.random();

    star.style.width = size + "px";
    star.style.height = size + "px";

    fragment.appendChild(star);
  }

  canvas.appendChild(fragment);

  const stars = gsap.utils.toArray(".star").slice(1, maxStars / 10);

  gsap.to(stars, {
    duration: 0.5,
    autoAlpha: 0,
    scale: 0,
    repeat: -1,
    yoyo: true,
    repeatDelay: 1,
    ease: "bounce.out",
    stagger: 0.15,
  });
}

// ==========================================
// CONTADOR DE ACESSOS
// ==========================================

// Identificador persistente do navegador

function getVisitorId() {
  const cookieName = "cosmic_visitor_id";

  const existingCookie = document.cookie
    .split("; ")
    .find((row) => row.startsWith(cookieName + "="));

  if (existingCookie) {
    return existingCookie.split("=")[1];
  }

  const visitorId = crypto.randomUUID();

  document.cookie =
    `${cookieName}=${visitorId}; Max-Age=31536000; Path=/; SameSite=Lax` +
    (location.protocol === "https:" ? "; Secure" : "");

  return visitorId;
}

// Consulta cidade, estado e país do visitante

async function getLocationData() {
  try {
    const res = await fetch("https://ipapi.co/json/", { cache: "no-store" });
    if (!res.ok) {
      return { city: "Unknown", region: "Unknown", country: "Unknown" };
    }
    const geo = await res.json();
    return {
      city: geo.city || "Unknown",
      region: geo.region || "Unknown",
      country: geo.country_name || "Unknown",
    };
  } catch {
    return { city: "Unknown", region: "Unknown", country: "Unknown" };
  }
}

// Formata os números

function formatNumber(value) {
  return Number(value).toLocaleString("pt-BR");
}

// Registra o acesso e consulta as estatísticas

async function loadAccessCounter() {
  try {
    const visitorId = getVisitorId();
    const locationData = await getLocationData();

    // 1. Registrar o acesso
    const postResponse = await fetch(COUNTER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        visitorId: visitorId,
        city: locationData.city,
        region: locationData.region,
        country: locationData.country,
      }),
      cache: "no-store",
    });

    if (!postResponse.ok) {
      throw new Error("Erro ao registrar acesso.");
    }

    // 2. Consultar as estatísticas
    const getResponse = await fetch(COUNTER_URL, {
      method: "GET",
      cache: "no-store",
    });

    if (!getResponse.ok) {
      throw new Error("Erro ao consultar contador.");
    }

    const data = await getResponse.json();

    // 3. Atualizar os indicadores na página

    document.getElementById("total-visits").textContent = formatNumber(
      data.totalVisits,
    );

    document.getElementById("unique-visitors").textContent = formatNumber(
      data.uniqueVisitors,
    );

    document.getElementById("returning-visits").textContent = formatNumber(
      data.returningVisits,
    );
  } catch (error) {
    console.error("Erro ao carregar estatísticas:", error);
  }
}

// ==========================================
// INICIALIZAÇÃO
// ==========================================

createStarField();

const mainTimeline = gsap.timeline({
  repeat: -1,
  yoyo: true,
  repeatDelay: 5,
});

mainTimeline
  .add(addCosmic(), "start")
  .add(addStrawberry(), "start+=0.75")
  .add(shootingStar(), "start+=0.75")
  .add(addComingSoon());

mainTimeline.to(
  ".stats-section",
  {
    duration: 5,
    opacity: 1,
  },
  ">",
);

loadAccessCounter();
