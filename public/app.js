// Matter.js Module aliases
const { Engine, World, Bodies, Mouse, MouseConstraint, Runner, Composite, Body } = Matter;

// State management
let isRealityBroken = false;
let isInterpolating = false;
let bagCount = 0;

// Matter.js core variables
let engine = null;
let runner = null;
let worldBodies = [];
let boundaryWalls = [];
let physicsLoopId = null;

// Store initial layout metrics
let elementRecords = [];

// DOM References
const realityBtn = document.getElementById('reality-toggle-btn');
const toggleLabel = document.getElementById('toggle-status-label');
const chatPanel = document.getElementById('chat-panel');
const chatToggleBtn = document.getElementById('chat-toggle-btn');
const chatTrigger = document.getElementById('chat-trigger');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const chatMessages = document.getElementById('chat-messages');

/* ==========================================
   1. UX/UI STORE DECORATIONS & CART LOGIC
   ========================================== */

function addToBag(productName) {
  bagCount++;
  document.querySelector('.cart-status').innerText = `BAG [${bagCount}]`;
  
  // Show a premium toast alert
  const toast = document.createElement('div');
  toast.className = 'bag-toast';
  toast.innerText = `${productName.toUpperCase()} SECURED TO BAG`;
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}

// Side Chat toggle routines
chatTrigger.addEventListener('click', () => {
  chatPanel.classList.add('active');
  chatTrigger.style.display = 'none';
});

chatToggleBtn.addEventListener('click', () => {
  chatPanel.classList.remove('active');
  setTimeout(() => {
    chatTrigger.style.display = 'flex';
  }, 300);
});

/* ==========================================
   2. ORBIT CHATBOT CLIENT AGENT
   ========================================== */

chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const query = chatInput.value.trim();
  if (!query) return;

  // Append user message
  appendMessage(query, 'user');
  chatInput.value = '';

  // Show bot typing loader
  const loader = document.createElement('div');
  loader.className = 'message message-bot typing-loader';
  loader.innerHTML = `<span class="message-sender">[ORBIT]</span><p>Analyzing style...</p>`;
  chatMessages.appendChild(loader);
  chatMessages.scrollTop = chatMessages.scrollHeight;

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: query,
        isRealityBroken: isRealityBroken
      })
    });

    const data = await response.json();
    loader.remove();
    
    if (data.reply) {
      appendMessage(data.reply, 'bot');
    } else {
      appendMessage("Matrix connection error. Silhouettes offline.", 'bot');
    }
  } catch (err) {
    loader.remove();
    console.error("Orbit chat service connection failed:", err);
    appendMessage("Styling engine timeout. Please reconnect.", 'bot');
  }
});

function appendMessage(text, sender) {
  const msg = document.createElement('div');
  msg.className = `message message-${sender}`;
  const senderTag = sender === 'bot' ? '[ORBIT]' : '[USER]';
  msg.innerHTML = `<span class="message-sender">${senderTag}</span><p>${text}</p>`;
  chatMessages.appendChild(msg);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

/* ==========================================
   3. MATTER.JS PHYSICS ENGINE SANDBOX
   ========================================== */

function initPhysicsWorld() {
  engine = Engine.create({
    gravity: { x: 0, y: 0.04 } // Weak gravity to cause slow downward drift (zero-g like)
  });
  
  runner = Runner.create();
  Runner.run(runner, engine);

  // Setup viewport bounding borders
  const w = window.innerWidth;
  const h = window.innerHeight;
  const thickness = 100;

  const ground = Bodies.rectangle(w / 2, h + thickness / 2, w * 2, thickness, { isStatic: true });
  const ceiling = Bodies.rectangle(w / 2, -thickness / 2, w * 2, thickness, { isStatic: true });
  const leftWall = Bodies.rectangle(-thickness / 2, h / 2, thickness, h * 2, { isStatic: true });
  const rightWall = Bodies.rectangle(w + thickness / 2, h / 2, thickness, h * 2, { isStatic: true });

  boundaryWalls = [ground, ceiling, leftWall, rightWall];
  World.add(engine.world, boundaryWalls);

  // Setup cursor interaction
  const mouse = Mouse.create(document.body);
  const mouseConstraint = MouseConstraint.create(engine, {
    mouse: mouse,
    constraint: {
      stiffness: 0.1,
      render: { visible: false }
    }
  });

  World.add(engine.world, mouseConstraint);
  
  // Enable mouse constraint events on mobile touch
  mouseConstraint.mouse.element.removeEventListener("mousewheel", mouseConstraint.mouse.mousewheel);
  mouseConstraint.mouse.element.removeEventListener("DOMMouseScroll", mouseConstraint.mouse.mousewheel);
}

function breakReality() {
  if (isRealityBroken || isInterpolating) return;
  isRealityBroken = true;
  
  // Toggle btn view status
  realityBtn.classList.add('active');
  toggleLabel.innerText = '[ON]';
  
  initPhysicsWorld();

  const elements = document.querySelectorAll('.physics-element');
  elementRecords = [];
  worldBodies = [];

  elements.forEach((el, index) => {
    const rect = el.getBoundingClientRect();
    
    // Store positions prior to floating
    elementRecords.push({
      el: el,
      originalRect: rect,
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height
    });

    // Match physical shapes precisely
    const body = Bodies.rectangle(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      rect.width,
      rect.height,
      {
        restitution: 0.6,
        frictionAir: 0.015,
        friction: 0.1,
        // Give slightly varied initial impulse to float upwards
        velocity: { x: (Math.random() - 0.5) * 1.5, y: -Math.random() * 2 }
      }
    );

    // Apply random slight torque rotation to look broken
    Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.02);

    body.elementIndex = index;
    worldBodies.push({ body, el, rect });
    World.add(engine.world, body);
  });

  // Alter style states to fixed layouts
  elementRecords.forEach((record) => {
    const el = record.el;
    el.style.width = `${record.width}px`;
    el.style.height = `${record.height}px`;
    el.style.left = `${record.left}px`;
    el.style.top = `${record.top}px`;
    el.classList.add('floating');
  });

  // Run updates
  physicsLoop();
}

function physicsLoop() {
  if (!isRealityBroken) return;

  worldBodies.forEach(({ body, el, rect }) => {
    const tx = body.position.x - (rect.left + rect.width / 2);
    const ty = body.position.y - (rect.top + rect.height / 2);
    const angle = body.angle;

    // Apply transform coordinates
    el.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${angle}rad)`;
  });

  physicsLoopId = requestAnimationFrame(physicsLoop);
}

/* ==========================================
   4. RESTORE REALITY & SMOOTH LERP INTERPOLATOR
   ========================================== */

function stabilizeReality() {
  if (!isRealityBroken) return;
  isRealityBroken = false;

  realityBtn.classList.remove('active');
  toggleLabel.innerText = '[OFF]';

  // Stop physics cycle
  cancelAnimationFrame(physicsLoopId);
  physicsLoopId = null;

  if (runner) {
    Runner.stop(runner);
    runner = null;
  }

  isInterpolating = true;

  // Add transition styles and clear transforms
  elementRecords.forEach((record) => {
    const el = record.el;
    el.classList.remove('floating');
    el.classList.add('returning');
    
    // Clear transforms, triggering CSS transition back to source grid coordinate bounds
    el.style.transform = 'translate3d(0, 0, 0) rotate(0rad)';
  });

  // Clear physics worlds components
  if (engine) {
    World.clear(engine.world);
    Engine.clear(engine);
    engine = null;
  }

  // Once CSS transition completes, clean inline attributes
  setTimeout(() => {
    elementRecords.forEach((record) => {
      const el = record.el;
      el.classList.remove('returning');
      
      // Remove inline absolute positioning styles
      el.style.width = '';
      el.style.height = '';
      el.style.left = '';
      el.style.top = '';
      el.style.transform = '';
    });
    
    elementRecords = [];
    isInterpolating = false;
  }, 920); // Syncs with 0.9s animation timing
}

// Window resize safety handler
window.addEventListener('resize', () => {
  if (isRealityBroken) {
    stabilizeReality();
  }
});

// reality toggle controller listener
realityBtn.addEventListener('click', () => {
  if (isInterpolating) return;
  if (!isRealityBroken) {
    breakReality();
  } else {
    stabilizeReality();
  }
});
