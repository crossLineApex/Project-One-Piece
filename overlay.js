// ui.js
import worldGovIcon from './assets/icons/world-gov-icon.svg';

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
      background: rgba(100, 100, 100, 0.9);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: #fff;
      padding: 20px;
      border-radius: 12px;
      font-family: sans-serif;
      box-shadow: 0 10px 25px rgba(0,0,0,0.3);
      max-width: 320px;
      width: 90%;
      max-height: 210px;
      overflow-y: auto;
      z-index: 9999;
      border: 1px solid rgba(255,255,255,0.1);
      box-sizing: border-box;
      scrollbar-width: thin;
      scrollbar-color: rgba(255, 170, 0, 0.5) transparent;
    `;
    document.body.appendChild(card);
  }

  // Helper function for extra detail rows
  const renderMetaSection = (label, value) => {
    if (!value) return '';

    // Check if this is the Affiliation section and contains "World Government"
    const isWorldGov = label === 'Affiliation' && value.includes('World Government');
    
    const iconTag = isWorldGov 
      ? `<img src="${worldGovIcon}" alt="World Government" style="width: 64px; height: 64px; object-fit: contain;" />` 
      : '';

    return `
      <div style="margin-top: 10px; padding-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.1);">
        <span style="font-size: 11px; font-weight: bold; text-transform: uppercase; color: #ffaa00; display: flex; align-items: center; gap: 6px; margin-bottom: 2px;">
          ${label}
        </span>
        <p style="margin: 0; font-size: 13px; line-height: 1.4; color: #ccc;">
          ${value}
        </p>
        ${iconTag}
      </div>
    `;
  };

  card.innerHTML = `
    <!-- Header Row (Title on Left, 'X' on Right) -->
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px;">
      <h2 style="margin: 0; color: #ffaa00; font-size: 20px;">
        ${data.name || data.title || 'Unknown Location'}
      </h2>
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

    ${data.sea ? `<span style="font-size: 12px; text-transform: uppercase; color: #aaa; display: block; margin-bottom: 10px;">${data.sea}</span>` : ''}

    <!-- Description -->
    ${data.description ? `<p style="margin: 0; font-size: 14px; line-height: 1.4;">${data.description}</p>` : ''}

    <!-- Extra Information -->
    ${renderMetaSection('Geography', data.geography)}
    ${renderMetaSection('Climate', data.climate)}
    ${renderMetaSection('Affiliation', data.affiliation)}
  `;

  // Reset scroll position to top
  card.scrollTop = 0;

  // Attach click listener & close callback
  const closeBtn = document.getElementById('close-card-btn');
  if (closeBtn) {
    closeBtn.onclick = () => {
      card.remove();
      if (typeof onClose === 'function') onClose();
    };
    closeBtn.onmouseover = () => closeBtn.style.color = '#fff';
    closeBtn.onmouseout = () => closeBtn.style.color = '#aaa';
  }
}