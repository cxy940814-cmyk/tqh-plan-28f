(function () {
  var embedded = false;
  try {
    embedded = window.self !== window.top;
  } catch (e) {
    embedded = true;
  }
  if (!embedded && typeof location !== 'undefined' && /(?:[?&])embed=1(?:&|$)/.test(location.search)) {
    embedded = true;
  }
  if (embedded) {
    document.documentElement.classList.add('tqh-embedded');
  }
})();
