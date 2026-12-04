(function () {
  'use strict';
  var L = window.DWLines;
  function rowText(r) { return r.item + (r.by ? ' | ' + r.by : '') + (r.licence ? ' | ' + r.licence : ''); }

  function render(ul, rows, outsideOnly) {
    if (!ul) return 0; ul.innerHTML = '';
    if (!outsideOnly) L.credits.lines.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
    (rows || (window.DWCreditsData ? window.DWCreditsData.rows : [])).forEach(function (r) { var li = document.createElement('li'); li.className = 'outside'; li.textContent = rowText(r); ul.appendChild(li); });
    ul.classList.toggle('many', ul.children.length > L.credits.columnsFrom);
    return ul.children.length;
  }
  window.DWCredits = { render: render, rowText: rowText };
})();

