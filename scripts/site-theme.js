(function () {
  'use strict';
  var key = 'hellor-theme';
  var themes = {
    warm: '#d5c6af',
    linen: '#e3d9c7',
    dark: '#39332d',
    blue: '#cbd5de'
  };
  var current = 'blue';

  function valid(value) {
    return typeof value === 'string' && Object.prototype.hasOwnProperty.call(themes, value);
  }
  function stored() {
    try {
      var value = window.localStorage.getItem(key);
      return valid(value) ? value : 'blue';
    } catch (e) {
      return 'blue';
    }
  }
  function apply(value) {
    current = valid(value) ? value : 'blue';
    document.documentElement.setAttribute('data-theme', current);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', themes[current]);
    var select = document.getElementById('theme-select');
    if (select) select.value = current;
    var inputs = document.querySelectorAll('input[name="hellor-theme"]');
    for (var i = 0; i < inputs.length; i++) inputs[i].checked = inputs[i].value === current;
  }

  // 在首屏绘制前应用，避免刷新时闪回默认配色。
  apply(stored());

  document.addEventListener('DOMContentLoaded', function () {
    var picker = document.querySelector('.theme-picker');
    apply(current);
    var mobilePicker = document.querySelector('.theme-mobile');
    if (!picker || !mobilePicker) return;
    picker.hidden = false;
    mobilePicker.hidden = false;
    function choose(event) {
      var value = event.target.value;
      if (!valid(value)) return;
      apply(value);
      try { window.localStorage.setItem(key, value); } catch (e) { /* 当前页面仍可切换 */ }
    }
    picker.addEventListener('change', choose);
    mobilePicker.addEventListener('change', choose);
  });

  window.addEventListener('storage', function (event) {
    if (event.key === key || event.key === null) apply(stored());
  });
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) apply(stored());
  });
})();
