LS.colorPicker = {
  html(current) { return `<input type="color" id="pColor" value="${current}" aria-label="Colour"><div class="swatches">${LS.shapes.palette.map(c => `<button data-c="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')}</div>`; }
};
