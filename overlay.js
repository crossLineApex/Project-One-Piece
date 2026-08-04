// ui.js

export function openCardOverlay(data, onClose) {
  let card = document.getElementById('island-card');
  
  if (!card) {
    card = document.createElement('div');
    card.id = 'island-card';
    card.style.cssText = `
      position: fixed;
      bottom: 30px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(20, 20, 20, 0.85);
      backdrop-filter: blur(8px);
      color: #fff;
      padding: 20px;
      border-radius: 12px;
      font-family: sans-serif;
      box-shadow: 0 10px 25px rgba(0,0,0,0.3);
      max-width: 320px;
      width: 90%;
      z-index: 9999;
      border: 1px solid rgba(255,255,255,0.1);
      box-sizing: border-box;
    `;
    document.body.appendChild(card);
  }

  card.innerHTML = `
    <!-- Header Row (Title on Left, 'X' on Right) -->
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px;">
      <h2 style="margin: 0; color: #ffaa00; font-size: 20px;">${data.title}</h2>
      <button id="close-card-btn" aria-label="Close" style="
        background: transparent;
        border: none;
        color: #aaa;
        font-size: 22px;
        font-weight: bold;
        cursor: pointer;
        line-height: 1;
        padding: 0;
        transition: color 0.2s;
      ">&times;</button>
    </div>

    <span style="font-size: 12px; text-transform: uppercase; color: #aaa; display: block; margin-bottom: 10px;">${data.sea}</span>
    <p style="margin: 0; font-size: 14px; line-height: 1.4;">${data.description}</p>
  `;

  // Attach click listener & close callback
  const closeBtn = document.getElementById('close-card-btn');
  if (closeBtn) {
    closeBtn.onclick = () => {
      card.remove();
      if (typeof onClose === 'function') onClose(); // Trigger removal of 3D label
    };
    closeBtn.onmouseover = () => closeBtn.style.color = '#fff';
    closeBtn.onmouseout = () => closeBtn.style.color = '#aaa';
  }
}